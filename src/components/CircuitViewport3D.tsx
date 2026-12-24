import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Crosshair, RotateCcw, Tag } from 'lucide-react';
import { COMPONENT_MAP, snapToGrid } from '../lib/circuitLogic';
import type { CircuitComponent, CircuitState } from '../types';
import {
  buildComponent3D,
  buildJumperWire3D,
  createSharedMaterials,
  disposeObjectSubtree,
  getSharedMaterialSet,
  type SharedMaterials,
} from './three/componentModels';
import { createContactShadowTexture, createEsdMatTexture } from './three/workbenchTextures';
import {
  getComponentWorldCenter,
  getPinWorldPosition,
  worldToCanvasXY,
  WORLD_SCALE,
} from './three/worldCoords';

export type CameraPreset = 'iso' | 'top' | 'front';

interface PresetPose {
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<CameraPreset, PresetPose> = {
  iso: { pos: [0.6, 12.6, 14.4], target: [0, 0.2, 0.25] },
  top: { pos: [0, 18.4, 0.35], target: [0, 0.2, 0] },
  front: { pos: [0, 4.8, 16.4], target: [0, 0.55, 0.15] },
};

function computePresetPoseForAspect(preset: CameraPreset, aspect: number): {
  pos: THREE.Vector3;
  target: THREE.Vector3;
} {
  const base = CAMERA_PRESETS[preset];
  const target = new THREE.Vector3(...base.target);
  const basePos = new THREE.Vector3(...base.pos);
  // Pull back smoothly in narrow Split / mobile viewports so boards never crop at the edges
  const scale = aspect < 1.25 ? Math.min(1.82, 1.22 / Math.max(aspect, 0.52)) : 1.0;
  const offset = basePos.sub(target).multiplyScalar(scale);
  return { pos: target.clone().add(offset), target };
}

export interface PendingWire3D {
  componentId: string;
  pinId: string;
  label: string;
}

interface CircuitViewport3DProps {
  circuit: CircuitState;
  snapEnabled: boolean;
  tool: 'select' | 'wire';
  wireColor: string;
  wireStart: PendingWire3D | null;
  selectedComponentId: string | null;
  selectedWireId: string | null;
  onSelectComponent: (id: string | null) => void;
  onSelectWire: (id: string | null) => void;
  onPinClick: (comp: CircuitComponent, pinId: string) => void;
  onMoveComponent: (compId: string, x: number, y: number) => void;
  onClearSelection: () => void;
  simLedLit?: boolean;
  livePreview?: boolean;
}

interface HoverInfo {
  text: string;
  subtext?: string;
  x: number;
  y: number;
}

interface ProjectedLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  selected: boolean;
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr)) {
        return true;
      }
    }
    const baseStr = String(gl.getParameter(gl.RENDERER) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(baseStr);
  } catch {
    return false;
  }
}

function createPinMarkerColor(role?: string): number {
  switch (role) {
    case 'power':
      return 0xf87171;
    case 'ground':
      return 0x94a3b8;
    case 'analog':
      return 0xfbbf24;
    default:
      return 0x22d3ee;
  }
}

/** Creates subtle aluminum frame + dark oak/anodized workbench slab + ESD snap stud. */
function buildWorkbenchEnvironment(maxAniso: number, mats: SharedMaterials): {
  group: THREE.Group;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
} {
  const group = new THREE.Group();
  group.name = 'esd-workbench';
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  // Dark slate studio bench tabletop framing the ESD mat cleanly
  const deskGeo = new THREE.BoxGeometry(22.4, 0.72, 16.6);
  const deskMat = new THREE.MeshStandardMaterial({
    color: 0x16202c,
    roughness: 0.72,
    metalness: 0.18,
  });
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.position.y = -0.64;
  desk.receiveShadow = true;
  group.add(desk);
  geometries.push(deskGeo);
  materials.push(deskMat);

  // Subtle dark gunmetal anodized perimeter bezel around the tabletop (replaces bright white rail)
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x263445,
    roughness: 0.42,
    metalness: 0.78,
  });
  const railLongGeo = new THREE.BoxGeometry(22.55, 0.14, 0.18);
  const railShortGeo = new THREE.BoxGeometry(0.18, 0.14, 16.6);
  [-8.3, 8.3].forEach((rz) => {
    const rail = new THREE.Mesh(railLongGeo, trimMat);
    rail.position.set(0, -0.32, rz);
    rail.receiveShadow = true;
    group.add(rail);
  });
  [-11.2, 11.2].forEach((rx) => {
    const rail = new THREE.Mesh(railShortGeo, trimMat);
    rail.position.set(rx, -0.32, 0);
    rail.receiveShadow = true;
    group.add(rail);
  });
  geometries.push(railLongGeo, railShortGeo);
  materials.push(trimMat);

  // Silicone ESD anti-static soldering mat — top face sits flush at y = 0.0
  const matTex = createEsdMatTexture(maxAniso);
  textures.push(matTex);
  const matSide = new THREE.MeshStandardMaterial({
    color: 0x0f1f2a,
    roughness: 0.9,
    metalness: 0.02,
  });
  const matTop = new THREE.MeshStandardMaterial({
    map: matTex,
    roughness: 0.84,
    metalness: 0.04,
  });
  const matGeo = new THREE.BoxGeometry(19.2, 0.28, 13.8);
  const esdMat = new THREE.Mesh(matGeo, [matSide, matSide, matTop, matSide, matSide, matSide]);
  esdMat.name = 'esd-mat-surface';
  esdMat.position.y = -0.14;
  esdMat.receiveShadow = true;
  group.add(esdMat);
  geometries.push(matGeo);
  materials.push(matSide, matTop);

  // Raised silicone perimeter rim along top mat edges (authentic soldering mat lip)
  const lipLongGeo = new THREE.BoxGeometry(19.2, 0.08, 0.24);
  const lipShortGeo = new THREE.BoxGeometry(0.24, 0.08, 13.8);
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x162b3a, roughness: 0.88, metalness: 0.03 });
  const topLip = new THREE.Mesh(lipLongGeo, lipMat);
  topLip.position.set(0, 0.04, -6.78);
  const botLip = new THREE.Mesh(lipLongGeo, lipMat);
  botLip.position.set(0, 0.04, 6.78);
  const leftLip = new THREE.Mesh(lipShortGeo, lipMat);
  leftLip.position.set(-9.48, 0.04, 0);
  const rightLip = new THREE.Mesh(lipShortGeo, lipMat);
  rightLip.position.set(9.48, 0.04, 0);
  group.add(topLip, botLip, leftLip, rightLip);
  geometries.push(lipLongGeo, lipShortGeo);
  materials.push(lipMat);

  // Grounding snap stud + dark braided ESD strap cord stub on top-right corner
  const studBaseGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.07, 20);
  const studCapGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.11, 18);
  const studBase = new THREE.Mesh(studBaseGeo, mats.brushedAluminum);
  studBase.position.set(8.65, 0.035, -5.95);
  const studCap = new THREE.Mesh(studCapGeo, mats.blackPlastic);
  studCap.position.set(8.65, 0.08, -5.95);
  group.add(studBase, studCap);
  geometries.push(studBaseGeo, studCapGeo);

  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(8.65, 0.09, -5.95),
    new THREE.Vector3(9.35, 0.12, -6.6),
    new THREE.Vector3(10.0, -0.08, -7.8),
    new THREE.Vector3(10.35, -0.32, -9.6),
  ]);
  const cordGeo = new THREE.TubeGeometry(cordCurve, 18, 0.055, 8, false);
  const cordMesh = new THREE.Mesh(cordGeo, mats.rubberFoot);
  group.add(cordMesh);
  geometries.push(cordGeo);

  // Soft studio floor seamlessly matching fog color so no harsh horizon line appears
  const floorGeo = new THREE.PlaneGeometry(120, 120);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0f1722,
    roughness: 0.98,
    metalness: 0.0,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.0;
  group.add(floor);
  geometries.push(floorGeo);
  materials.push(floorMat);

  return { group, disposables: { geometries, materials, textures } };
}

export function CircuitViewport3D({
  circuit,
  snapEnabled,
  tool,
  wireColor,
  wireStart,
  selectedComponentId,
  selectedWireId,
  onSelectComponent,
  onSelectWire,
  onPinClick,
  onMoveComponent,
  onClearSelection,
  simLedLit = true,
  livePreview = true,
}: CircuitViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [rendererReady, setRendererReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [showPinDots, setShowPinDots] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedLabel[]>([]);

  // Mirror latest React props into refs so Three.js event listeners never hold stale closures
  const stateRef = useRef({
    circuit,
    snapEnabled,
    tool,
    wireColor,
    wireStart,
    selectedComponentId,
    selectedWireId,
    showPinDots,
    showLabels,
    simLedLit,
    livePreview,
    onSelectComponent,
    onSelectWire,
    onPinClick,
    onMoveComponent,
    onClearSelection,
  });
  stateRef.current = {
    circuit,
    snapEnabled,
    tool,
    wireColor,
    wireStart,
    selectedComponentId,
    selectedWireId,
    showPinDots,
    showLabels,
    simLedLit,
    livePreview,
    onSelectComponent,
    onSelectWire,
    onPinClick,
    onMoveComponent,
    onClearSelection,
  };

  // Cached references to live-animatable 3D simulation nodes (mutated directly without rebuilding geometry)
  const simNodesRef = useRef<{
    ledDomes: THREE.Mesh[];
    ledDies: THREE.Mesh[];
    ledHalos: THREE.Sprite[];
    ledLights: THREE.PointLight[];
    rgbDomes: THREE.Mesh[];
    servoHorns: THREE.Object3D[];
    motorHubs: THREE.Object3D[];
    tickCount: number;
  }>({
    ledDomes: [],
    ledDies: [],
    ledHalos: [],
    ledLights: [],
    rgbDomes: [],
    servoHorns: [],
    motorHubs: [],
    tickCount: 0,
  });

  // Internal imperative Three.js handles shared between mount effect and sync effects
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    componentsGroup: THREE.Group;
    wiresGroup: THREE.Group;
    pinsGroup: THREE.Group;
    shadowsGroup: THREE.Group;
    selectionFrame: THREE.Group;
    previewWire: THREE.Mesh;
    contactShadowMat: THREE.MeshBasicMaterial;
    mats: SharedMaterials;
    sharedMatSet: Set<THREE.Material>;
    maxAniso: number;
    isSoftwareGl: boolean;
    pinMeshes: THREE.Mesh[];
    requestRender: () => void;
    animateToPreset: (preset: CameraPreset) => void;
    rebuildPreviewWire: (targetWorld: THREE.Vector3 | null) => void;
    updateProjectedLabels: () => void;
  } | null>(null);

  const applySimVisuals = (lit: boolean, advanceActuators = false) => {
    const engine = engineRef.current;
    const nodes = simNodesRef.current;
    const isSw = engine?.isSoftwareGl ?? false;
    const tmpColor = new THREE.Color();

    for (const dome of nodes.ledDomes) {
      const mat = dome.material as THREE.MeshPhysicalMaterial;
      const baseHex = (dome.userData.simLedHex as number | undefined) ?? 0xef4444;
      tmpColor.setHex(baseHex);
      if (lit) {
        mat.color.copy(tmpColor);
        mat.emissive.copy(tmpColor);
        mat.emissiveIntensity = isSw ? 1.55 : 1.75;
        mat.opacity = isSw ? 0.94 : 0.96;
      } else {
        // Dim dark tinted polycarbonate dome when LED output is LOW
        mat.color.copy(tmpColor).multiplyScalar(0.24);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0.02;
        mat.opacity = isSw ? 0.56 : 0.78;
      }
      mat.needsUpdate = false;
    }

    for (const die of nodes.ledDies) {
      const mat = die.material as THREE.MeshStandardMaterial;
      const baseHex = (die.userData.simLedHex as number | undefined) ?? 0xef4444;
      if (lit) {
        mat.color.setHex(0xffffff);
        mat.emissive.setHex(baseHex);
        mat.emissiveIntensity = 3.2;
      } else {
        mat.color.setHex(0x3a3f47);
        mat.emissive.setHex(baseHex);
        mat.emissiveIntensity = 0.04;
      }
    }

    for (const halo of nodes.ledHalos) {
      halo.visible = lit;
      const mat = halo.material as THREE.SpriteMaterial;
      mat.opacity = lit ? 0.82 : 0.0;
    }

    for (const light of nodes.ledLights) {
      light.intensity = lit ? 2.6 : 0;
    }

    for (const rgb of nodes.rgbDomes) {
      const mat = rgb.material as THREE.MeshPhysicalMaterial;
      if (lit) {
        mat.color.setHex(0xf3e8ff);
        mat.emissive.setHex(0xa855f7);
        mat.emissiveIntensity = 1.45;
      } else {
        mat.color.setHex(0x2e2938);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0.02;
      }
    }

    if (advanceActuators) {
      nodes.tickCount += 1;
      for (const horn of nodes.servoHorns) {
        horn.rotation.y = Math.sin(nodes.tickCount * 0.7) * 1.1;
      }
      for (const hub of nodes.motorHubs) {
        hub.rotation.x += 0.85;
      }
    }
  };

  // Sync camera preset button clicks
  const handleSelectPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    engineRef.current?.animateToPreset(preset);
  };

  // Main renderer / scene lifecycle — initialized strictly once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!probeGl) {
        setWebglError('WebGL is unavailable in this browser. Switch to 2D view to keep editing.');
        return;
      }
      const isSw = detectSoftwareGl(probeGl);
      renderer = new THREE.WebGLRenderer({
        antialias: !isSw,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.96;
      renderer.shadowMap.enabled = !isSw;
      if (!isSw) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }

      const initW = Math.max(container.clientWidth, 320);
      const initH = Math.max(container.clientHeight, 240);
      renderer.setSize(initW, initH);
      renderer.domElement.className = 'block h-full w-full outline-none';
      renderer.domElement.setAttribute('aria-label', 'Interactive 3D electronics workbench');
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const isSoftwareGl = isSw;
      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      // Scene & atmospheric studio background
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0f1722);
      scene.fog = new THREE.FogExp2(0x0f1722, 0.015);

      // RoomEnvironment IBL reflections on ALL devices (software GL included)
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.56;
      roomEnv.dispose();

      // Camera with responsive aspect-aware framing
      const initAspect = initW / initH;
      const initPose = computePresetPoseForAspect('iso', initAspect);
      const camera = new THREE.PerspectiveCamera(36, initAspect, 0.1, 120);
      camera.position.copy(initPose.pos);

      // Controls
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.target.copy(initPose.target);
      controls.minDistance = 4.2;
      controls.maxDistance = 44;
      controls.maxPolarAngle = Math.PI / 2 - 0.06;
      controls.update();

      // Balanced studio 3-point + soft fill lighting rig (tuned so whites stay textured & unclipped)
      const hemiLight = new THREE.HemisphereLight(0xb8d4f8, 0x192432, 0.72);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.98);
      keyLight.position.set(10.5, 19, 12.5);
      keyLight.castShadow = !isSoftwareGl;
      if (!isSoftwareGl) {
        keyLight.shadow.mapSize.set(2048, 2048);
        keyLight.shadow.camera.near = 4;
        keyLight.shadow.camera.far = 48;
        keyLight.shadow.camera.left = -12;
        keyLight.shadow.camera.right = 12;
        keyLight.shadow.camera.top = 10;
        keyLight.shadow.camera.bottom = -10;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.025;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x67e8f9, 0.78);
      rimLight.position.set(-12, 8.5, -10);
      scene.add(rimLight);

      const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.34);
      fillLight.position.set(-9, 11, 13);
      scene.add(fillLight);

      // Shared PBR materials
      const mats = createSharedMaterials();
      const sharedMatSet = getSharedMaterialSet(mats);

      // Workbench mat & tabletop
      const bench = buildWorkbenchEnvironment(maxAniso, mats);
      scene.add(bench.group);

      // Dynamic groups
      const shadowsGroup = new THREE.Group();
      shadowsGroup.name = 'contact-shadows-layer';
      const componentsGroup = new THREE.Group();
      componentsGroup.name = 'components-layer';
      const wiresGroup = new THREE.Group();
      wiresGroup.name = 'wires-layer';
      const pinsGroup = new THREE.Group();
      pinsGroup.name = 'pins-layer';
      scene.add(shadowsGroup, componentsGroup, wiresGroup, pinsGroup);

      // Shared soft contact-shadow material (grounds components on both GPU & software WebGL)
      const contactShadowTex = createContactShadowTexture();
      const contactShadowMat = new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
      });

      // Crisp 4-bar solid cyan selection frame flush on the ESD mat
      const selectionFrame = new THREE.Group();
      selectionFrame.name = 'selection-frame';
      const selFrameMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
      });
      const selBarGeo = new THREE.BoxGeometry(1, 0.04, 0.08);
      for (let i = 0; i < 4; i++) {
        const bar = new THREE.Mesh(selBarGeo, selFrameMat);
        selectionFrame.add(bar);
      }
      selectionFrame.visible = false;
      scene.add(selectionFrame);

      // Active live arched preview jumper wire
      const previewGeo = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(0, 0.1, 0)),
        2,
        0.04,
        6,
        false
      );
      const previewMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.72,
        roughness: 0.35,
      });
      const previewWire = new THREE.Mesh(previewGeo, previewMat);
      previewWire.visible = false;
      scene.add(previewWire);

      // Camera transition state
      let transitionTarget: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;

      // Coalesced on-demand render scheduler with afterDraw fence for software GL
      let disposed = false;
      let dirty = false;
      let rafId = 0;
      let fenceTimer = 0;
      let inFlight = false;
      let markedReady = false;

      const gl = renderer.getContext() as WebGL2RenderingContext;
      const canFence = isSoftwareGl && typeof gl.fenceSync === 'function';

      const projectLabels = () => {
        if (!stateRef.current.showLabels) {
          setProjectedLabels((prev) => (prev.length === 0 ? prev : []));
          return;
        }
        const rect = renderer.domElement.getBoundingClientRect();
        const nextLabels: ProjectedLabel[] = [];
        const tmp = new THREE.Vector3();
        for (const comp of stateRef.current.circuit.components) {
          const center = getComponentWorldCenter(comp);
          tmp.set(center.x, 1.48, center.z).project(camera);
          if (tmp.z > 1 || tmp.z < -1) continue;
          const sx = (tmp.x * 0.5 + 0.5) * rect.width;
          const sy = (-tmp.y * 0.5 + 0.5) * rect.height;
          if (sx < -20 || sx > rect.width + 20 || sy < -20 || sy > rect.height + 20) continue;
          nextLabels.push({
            id: comp.id,
            text: comp.label,
            x: sx,
            y: sy,
            selected: comp.id === stateRef.current.selectedComponentId,
          });
        }
        setProjectedLabels(nextLabels);
      };

      const finishDraw = () => {
        inFlight = false;
        if (!markedReady && !disposed) {
          markedReady = true;
          setRendererReady(true);
        }
        if (disposed) return;
        if (dirty) {
          scheduleFrame();
        }
      };

      const drawOnce = () => {
        rafId = 0;
        if (disposed) return;
        dirty = false;

        let keepAnimating = false;
        if (transitionTarget) {
          const lambda = isSoftwareGl ? 1.0 : 0.16;
          camera.position.lerp(transitionTarget.pos, lambda);
          controls.target.lerp(transitionTarget.target, lambda);
          if (
            camera.position.distanceTo(transitionTarget.pos) < 0.04 &&
            controls.target.distanceTo(transitionTarget.target) < 0.04
          ) {
            camera.position.copy(transitionTarget.pos);
            controls.target.copy(transitionTarget.target);
            transitionTarget = null;
          } else {
            keepAnimating = true;
          }
        }

        const changed = controls.update();
        if (changed && !isSoftwareGl) {
          keepAnimating = true;
        }

        renderer.render(scene, camera);
        projectLabels();

        if (keepAnimating) {
          dirty = true;
        }

        if (canFence) {
          inFlight = true;
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync ? gl.clientWaitSync(sync, 0, 0) : gl.ALREADY_SIGNALED;
            if (status === gl.TIMEOUT_EXPIRED) {
              fenceTimer = window.setTimeout(poll, 16);
            } else {
              if (sync) gl.deleteSync(sync);
              finishDraw();
            }
          };
          fenceTimer = window.setTimeout(poll, 8);
        } else {
          finishDraw();
        }
      };

      const scheduleFrame = () => {
        if (disposed || inFlight || rafId) return;
        rafId = window.requestAnimationFrame(drawOnce);
      };

      const requestRender = () => {
        dirty = true;
        scheduleFrame();
      };

      controls.addEventListener('change', requestRender);
      controls.addEventListener('start', () => {
        transitionTarget = null;
      });

      const animateToPreset = (preset: CameraPreset) => {
        transitionTarget = computePresetPoseForAspect(preset, camera.aspect);
        requestRender();
      };

      const rebuildPreviewWire = (targetWorld: THREE.Vector3 | null) => {
        const ws = stateRef.current.wireStart;
        if (!ws || !targetWorld) {
          previewWire.visible = false;
          requestRender();
          return;
        }
        const fromComp = stateRef.current.circuit.components.find((c) => c.id === ws.componentId);
        if (!fromComp) {
          previewWire.visible = false;
          return;
        }
        const pStart = getPinWorldPosition(fromComp, ws.pinId);
        if (!pStart) {
          previewWire.visible = false;
          return;
        }
        const s = new THREE.Vector3(pStart.x, pStart.y, pStart.z);
        const e = targetWorld.clone();
        const dist = s.distanceTo(e);
        if (dist < 0.05) {
          previewWire.visible = false;
          return;
        }
        const mid = new THREE.Vector3(
          (s.x + e.x) / 2,
          Math.max(s.y, e.y) + Math.min(2.0, Math.max(0.7, dist * 0.25)),
          (s.z + e.z) / 2
        );
        const curve = new THREE.CatmullRomCurve3([s, mid, e]);
        previewWire.geometry.dispose();
        previewWire.geometry = new THREE.TubeGeometry(curve, 20, 0.045, 8, false);
        const pMat = previewWire.material as THREE.MeshStandardMaterial;
        pMat.color.set(stateRef.current.wireColor);
        pMat.emissive.set(stateRef.current.wireColor);
        previewWire.visible = true;
        requestRender();
      };

      const engine = {
        scene,
        camera,
        renderer,
        controls,
        componentsGroup,
        wiresGroup,
        pinsGroup,
        shadowsGroup,
        selectionFrame,
        previewWire,
        contactShadowMat,
        mats,
        sharedMatSet,
        maxAniso,
        isSoftwareGl,
        pinMeshes: [] as THREE.Mesh[],
        requestRender,
        animateToPreset,
        rebuildPreviewWire,
        updateProjectedLabels: projectLabels,
      };
      engineRef.current = engine;

      // Raycasting interaction state
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hitPoint = new THREE.Vector3();

      let downPos: { x: number; y: number } | null = null;
      let dragState: { compId: string; offsetX: number; offsetZ: number; moved: boolean } | null = null;

      const setNdc = (e: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
        return rect;
      };

      const onPointerDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        downPos = { x: e.clientX, y: e.clientY };
        setNdc(e);
        raycaster.setFromCamera(pointerNdc, camera);

        // If hovering a pin directly, skip drag so click cleanly triggers pin connection
        if (stateRef.current.showPinDots) {
          const pinHits = raycaster.intersectObjects(engine.pinMeshes, false);
          if (pinHits.length > 0) {
            return;
          }
        }

        // Start dragging a component in Move/Select mode
        if (stateRef.current.tool === 'select' && !stateRef.current.wireStart) {
          const compHits = raycaster.intersectObjects(componentsGroup.children, true);
          if (compHits.length > 0) {
            const compId = compHits[0].object.userData.componentId as string | undefined;
            const comp = compId
              ? stateRef.current.circuit.components.find((c) => c.id === compId)
              : undefined;
            if (comp && raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
              const center = getComponentWorldCenter(comp);
              dragState = {
                compId: comp.id,
                offsetX: hitPoint.x - center.x,
                offsetZ: hitPoint.z - center.z,
                moved: false,
              };
              controls.enabled = false;
              renderer.domElement.setPointerCapture?.(e.pointerId);
            }
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const rect = setNdc(e);
        raycaster.setFromCamera(pointerNdc, camera);

        // Live component dragging on the ESD mat
        if (dragState) {
          if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
            const comp = stateRef.current.circuit.components.find((c) => c.id === dragState!.compId);
            if (comp) {
              const def = COMPONENT_MAP[comp.kind];
              const nextCenterX = hitPoint.x - dragState.offsetX;
              const nextCenterZ = hitPoint.z - dragState.offsetZ;
              const pt2d = worldToCanvasXY(nextCenterX, nextCenterZ);
              const clampedX = Math.max(
                10,
                Math.min(680 - def.width - 10, snapToGrid(pt2d.x - def.width / 2, stateRef.current.snapEnabled))
              );
              const clampedY = Math.max(
                10,
                Math.min(480 - def.height - 10, snapToGrid(pt2d.y - def.height / 2, stateRef.current.snapEnabled))
              );
              dragState.moved = true;
              stateRef.current.onMoveComponent(comp.id, clampedX, clampedY);
            }
          }
          setHoverInfo(null);
          return;
        }

        // Active wire preview tracking
        if (stateRef.current.wireStart) {
          if (stateRef.current.showPinDots) {
            const pinHits = raycaster.intersectObjects(engine.pinMeshes, false);
            if (pinHits.length > 0) {
              const pPos = new THREE.Vector3();
              pinHits[0].object.getWorldPosition(pPos);
              rebuildPreviewWire(pPos);
            } else if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
              rebuildPreviewWire(new THREE.Vector3(hitPoint.x, 0.35, hitPoint.z));
            }
          }
        }

        // Lightweight hover tooltip for pins & components
        if (stateRef.current.showPinDots) {
          const pinHits = raycaster.intersectObjects(engine.pinMeshes, false);
          if (pinHits.length > 0) {
            const data = pinHits[0].object.userData as {
              componentLabel?: string;
              pinLabel?: string;
              pinRole?: string;
            };
            renderer.domElement.style.cursor = 'crosshair';
            setHoverInfo({
              text: `${data.componentLabel ?? ''}.${data.pinLabel ?? ''}`,
              subtext: data.pinRole ? `${data.pinRole} pin · click to wire` : 'click to wire',
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            });
            return;
          }
        }

        const compHits = raycaster.intersectObjects(componentsGroup.children, true);
        if (compHits.length > 0) {
          const compId = compHits[0].object.userData.componentId as string | undefined;
          const comp = compId
            ? stateRef.current.circuit.components.find((c) => c.id === compId)
            : undefined;
          if (comp) {
            const def = COMPONENT_MAP[comp.kind];
            renderer.domElement.style.cursor = stateRef.current.tool === 'select' ? 'grab' : 'pointer';
            setHoverInfo({
              text: `${comp.label} · ${def.name}`,
              subtext: stateRef.current.tool === 'select' ? 'drag to move · click pin to wire' : 'click a pin dot to wire',
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            });
            return;
          }
        }

        renderer.domElement.style.cursor = stateRef.current.wireStart ? 'crosshair' : 'default';
        setHoverInfo(null);
      };

      const onPointerUp = (e: PointerEvent) => {
        if (dragState) {
          controls.enabled = true;
          const wasMoved = dragState.moved;
          const draggedId = dragState.compId;
          dragState = null;
          if (wasMoved) {
            stateRef.current.onSelectComponent(draggedId);
            downPos = null;
            return;
          }
        }

        if (!downPos) return;
        const dx = e.clientX - downPos.x;
        const dy = e.clientY - downPos.y;
        downPos = null;
        if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drags

        setNdc(e);
        raycaster.setFromCamera(pointerNdc, camera);

        // Priority 1: Pin click for wiring
        if (stateRef.current.showPinDots) {
          const pinHits = raycaster.intersectObjects(engine.pinMeshes, false);
          if (pinHits.length > 0) {
            const { componentId, pinId } = pinHits[0].object.userData as {
              componentId?: string;
              pinId?: string;
            };
            const comp = stateRef.current.circuit.components.find((c) => c.id === componentId);
            if (comp && pinId) {
              stateRef.current.onPinClick(comp, pinId);
              return;
            }
          }
        }

        // Priority 2: Wire click
        const wireHits = raycaster.intersectObjects(wiresGroup.children, true);
        if (wireHits.length > 0) {
          const wireId = wireHits[0].object.userData.wireId as string | undefined;
          if (wireId) {
            stateRef.current.onSelectWire(wireId);
            return;
          }
        }

        // Priority 3: Component click
        const compHits = raycaster.intersectObjects(componentsGroup.children, true);
        if (compHits.length > 0) {
          const compId = compHits[0].object.userData.componentId as string | undefined;
          if (compId) {
            stateRef.current.onSelectComponent(compId);
            return;
          }
        }

        // Priority 4: Empty workbench mat clears selection
        stateRef.current.onClearSelection();
      };

      const onPointerLeave = () => {
        setHoverInfo(null);
      };

      const onContextLost = (evt: Event) => {
        evt.preventDefault();
        setContextLost(true);
      };
      const onContextRestored = () => {
        setContextLost(false);
        requestRender();
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('pointermove', onPointerMove);
      dom.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('pointerleave', onPointerLeave);
      dom.addEventListener('webglcontextlost', onContextLost);
      dom.addEventListener('webglcontextrestored', onContextRestored);

      // ResizeObserver keeps viewport crisp & reframes cleanly when toggling Split/Circuit panes
      let lastAspect = initAspect;
      const resizeObserver = new ResizeObserver((entries) => {
        if (disposed) return;
        for (const entry of entries) {
          const w = Math.max(entry.contentRect.width, 160);
          const h = Math.max(entry.contentRect.height, 160);
          const nextAspect = w / h;
          camera.aspect = nextAspect;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          if (Math.abs(nextAspect - lastAspect) > 0.25) {
            const pose = computePresetPoseForAspect('iso', nextAspect);
            camera.position.copy(pose.pos);
            controls.target.copy(pose.target);
            controls.update();
          }
          lastAspect = nextAspect;
          renderer.render(scene, camera);
          projectLabels();
          requestRender();
        }
      });
      resizeObserver.observe(container);

      // Initial render trigger (rebuild effect immediately populates components & wires)
      requestRender();

      return () => {
        disposed = true;
        engineRef.current = null;
        if (rafId) window.cancelAnimationFrame(rafId);
        if (fenceTimer) window.clearTimeout(fenceTimer);
        resizeObserver.disconnect();
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointermove', onPointerMove);
        dom.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('pointerleave', onPointerLeave);
        dom.removeEventListener('webglcontextlost', onContextLost);
        dom.removeEventListener('webglcontextrestored', onContextRestored);
        controls.dispose();
        disposeObjectSubtree(shadowsGroup, new Set([contactShadowMat]));
        disposeObjectSubtree(componentsGroup, sharedMatSet);
        disposeObjectSubtree(wiresGroup, sharedMatSet);
        disposeObjectSubtree(pinsGroup, sharedMatSet);
        contactShadowTex.dispose();
        contactShadowMat.dispose();
        selBarGeo.dispose();
        selFrameMat.dispose();
        previewWire.geometry.dispose();
        previewMat.dispose();
        bench.disposables.geometries.forEach((g) => g.dispose());
        bench.disposables.materials.forEach((m) => m.dispose());
        bench.disposables.textures.forEach((t) => t.dispose());
        Object.values(mats).forEach((m) => m.dispose());
        envRT.dispose();
        pmrem.dispose();
        renderer.dispose();
      };
    } catch (err) {
      setWebglError(
        err instanceof Error
          ? `3D view failed to start: ${err.message}`
          : '3D view failed to initialize. Switch to 2D view to continue.'
      );
    }
  }, []);

  // Rebuild 3D components, pins, wires, and selection ring whenever circuit/selection changes
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const {
      shadowsGroup,
      componentsGroup,
      wiresGroup,
      pinsGroup,
      selectionFrame,
      contactShadowMat,
      mats,
      sharedMatSet,
      maxAniso,
      isSoftwareGl,
    } = engine;

    // Clear previous subtrees cleanly
    disposeObjectSubtree(shadowsGroup, new Set([contactShadowMat]));
    shadowsGroup.clear();
    disposeObjectSubtree(componentsGroup, sharedMatSet);
    componentsGroup.clear();
    disposeObjectSubtree(wiresGroup, sharedMatSet);
    wiresGroup.clear();
    disposeObjectSubtree(pinsGroup, sharedMatSet);
    pinsGroup.clear();
    engine.pinMeshes = [];

    const compMap = new Map(circuit.components.map((c) => [c.id, c]));

    // Build all 3D physical components + soft ambient contact shadow decals
    let selectedBounds: { x: number; z: number; hw: number; hd: number } | null = null;
    for (const comp of circuit.components) {
      const def = COMPONENT_MAP[comp.kind];
      if (!def) continue;
      const model = buildComponent3D(comp, mats, maxAniso, isSoftwareGl);
      const center = getComponentWorldCenter(comp);
      model.position.set(center.x, 0, center.z);
      componentsGroup.add(model);

      // Soft contact shadow decal seated flush at y = 0.008 on the ESD mat
      const shGeo = new THREE.PlaneGeometry(
        def.width * WORLD_SCALE + 0.95,
        def.height * WORLD_SCALE + 0.95
      );
      const shMesh = new THREE.Mesh(shGeo, contactShadowMat);
      shMesh.rotation.x = -Math.PI / 2;
      shMesh.position.set(center.x + 0.08, 0.008, center.z + 0.08);
      shadowsGroup.add(shMesh);

      if (comp.id === selectedComponentId) {
        selectedBounds = {
          x: center.x,
          z: center.z,
          hw: (def.width * WORLD_SCALE) / 2 + 0.28,
          hd: (def.height * WORLD_SCALE) / 2 + 0.28,
        };
      }

      // Interactive glowing pin socket markers seated exactly on PCB/breadboard pin anchors
      if (showPinDots) {
        for (const pin of def.pins) {
          const anchor = getPinWorldPosition(comp, pin.id);
          if (!anchor) continue;
          const isPending =
            wireStart?.componentId === comp.id && wireStart?.pinId === pin.id;
          const pinGeo = new THREE.SphereGeometry(isPending ? 0.145 : 0.095, 12, 10);
          const colorHex = isPending ? 0xffffff : createPinMarkerColor(pin.role);
          const pinMat = new THREE.MeshStandardMaterial({
            color: colorHex,
            emissive: colorHex,
            emissiveIntensity: isPending ? 1.6 : 0.65,
            roughness: 0.25,
            metalness: 0.2,
          });
          const pinMesh = new THREE.Mesh(pinGeo, pinMat);
          pinMesh.position.set(anchor.x, anchor.y + 0.05, anchor.z);
          pinMesh.userData = {
            componentId: comp.id,
            componentLabel: comp.label,
            pinId: pin.id,
            pinLabel: pin.label,
            pinRole: pin.role,
          };
          pinsGroup.add(pinMesh);
          engine.pinMeshes.push(pinMesh);
        }
      }
    }

    // Build arched 3D Dupont jumper wires
    for (const wire of circuit.wires) {
      const fromComp = compMap.get(wire.fromComponentId);
      const toComp = compMap.get(wire.toComponentId);
      if (!fromComp || !toComp) continue;
      const p1 = getPinWorldPosition(fromComp, wire.fromPinId);
      const p2 = getPinWorldPosition(toComp, wire.toPinId);
      if (!p1 || !p2) continue;
      const wireGroup = buildJumperWire3D(
        wire.id,
        p1,
        p2,
        wire.color,
        wire.id === selectedWireId,
        mats
      );
      wiresGroup.add(wireGroup);
    }

    // Position crisp 4-bar solid cyan selection frame flush on the ESD mat
    if (selectedBounds) {
      const { x, z, hw, hd } = selectedBounds;
      const [top, bot, left, right] = selectionFrame.children as THREE.Mesh[];
      top.position.set(x, 0.03, z - hd);
      top.rotation.y = 0;
      top.scale.set(hw * 2 + 0.08, 1, 1);

      bot.position.set(x, 0.03, z + hd);
      bot.rotation.y = 0;
      bot.scale.set(hw * 2 + 0.08, 1, 1);

      left.position.set(x - hw, 0.03, z);
      left.rotation.y = Math.PI / 2;
      left.scale.set(hd * 2, 1, 1);

      right.position.set(x + hw, 0.03, z);
      right.rotation.y = Math.PI / 2;
      right.scale.set(hd * 2, 1, 1);

      selectionFrame.visible = true;
    } else {
      selectionFrame.visible = false;
    }

    if (!wireStart) {
      engine.previewWire.visible = false;
    }

    // Collect live simulation handles across all freshly built 3D components
    const nodes = simNodesRef.current;
    nodes.ledDomes = [];
    nodes.ledDies = [];
    nodes.ledHalos = [];
    nodes.ledLights = [];
    nodes.rgbDomes = [];
    nodes.servoHorns = [];
    nodes.motorHubs = [];
    componentsGroup.traverse((obj) => {
      if (obj.name === 'sim-led-dome') nodes.ledDomes.push(obj as THREE.Mesh);
      else if (obj.name === 'sim-led-die') nodes.ledDies.push(obj as THREE.Mesh);
      else if (obj.name === 'sim-led-halo') nodes.ledHalos.push(obj as THREE.Sprite);
      else if (obj.name === 'sim-led-light') nodes.ledLights.push(obj as THREE.PointLight);
      else if (obj.name === 'sim-rgb-dome') nodes.rgbDomes.push(obj as THREE.Mesh);
      else if (obj.name === 'sim-servo-horn') nodes.servoHorns.push(obj);
      else if (obj.name === 'sim-motor-hub') nodes.motorHubs.push(obj);
    });
    applySimVisuals(stateRef.current.simLedLit, false);

    engine.requestRender();
  }, [circuit, selectedComponentId, selectedWireId, wireStart, showPinDots]);

  // Apply live LED blink/dim state immediately with zero scene rebuilds
  useEffect(() => {
    applySimVisuals(simLedLit, livePreview);
    engineRef.current?.requestRender();
  }, [simLedLit, livePreview]);

  // Update projected labels whenever toggle flips
  useEffect(() => {
    engineRef.current?.updateProjectedLabels();
    engineRef.current?.requestRender();
  }, [showLabels]);

  if (webglError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#0c131a] p-6 text-center">
        <p className="text-sm font-medium text-[#e6edf3]">3D Workbench unavailable</p>
        <p className="max-w-sm text-xs text-[#8b9cb3]">{webglError}</p>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#0c131a]"
      data-testid="circuit-canvas-3d"
      data-component-count={circuit.components.length}
      data-wire-count={circuit.wires.length}
      data-renderer-ready={rendererReady ? '1' : '0'}
      data-camera-preset={cameraPreset}
      data-sim-led-state={simLedLit ? 'on' : 'off'}
    >
      {/* Isolated empty WebGL canvas mount point */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Optional projected part badges (default OFF for unobstructed 3D bench) */}
      {showLabels &&
        projectedLabels.map((lbl) => (
          <div
            key={lbl.id}
            style={{ transform: `translate(${lbl.x}px, ${lbl.y}px) translate(-50%, -100%)` }}
            className={`pointer-events-none absolute left-0 top-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${
              lbl.selected
                ? 'border-cyan-300 bg-[#0d1924] text-cyan-100'
                : 'border-[#2c3b4d] bg-[#0c131a]/92 text-[#d8e3ee]'
            }`}
          >
            {lbl.text}
          </div>
        ))}

      {/* Lightweight pointer hover tooltip (solid fill, zero backdrop-blur over WebGL) */}
      {hoverInfo && (
        <div
          style={{
            transform: `translate(${hoverInfo.x + 14}px, ${Math.max(8, hoverInfo.y - 38)}px)`,
          }}
          className="pointer-events-none absolute left-0 top-0 z-10 rounded border border-[#2d4054] bg-[#0c131a]/95 px-2 py-1 text-[11px] shadow-lg"
        >
          <div className="font-mono font-medium text-[#e6edf3]">{hoverInfo.text}</div>
          {hoverInfo.subtext && (
            <div className="text-[10px] text-[#7f93aa]">{hoverInfo.subtext}</div>
          )}
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0c131a]/90 text-xs text-[#cbd5e1]">
          WebGL context lost — waiting to restore 3D workbench...
        </div>
      )}

      {/* Collapsible bottom-center 3D control dock (solid/translucent fill, no backdrop-blur) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
        <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-[#2b3a4c] bg-[#0d141d]/92 px-1.5 py-1 shadow-xl">
          {dockOpen && (
            <>
              <div className="flex items-center rounded border border-[#1f2d3d] bg-[#090f16] p-0.5">
                {(['iso', 'top', 'front'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`camera-preset-${preset}`}
                    onClick={() => handleSelectPreset(preset)}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium capitalize transition-colors ${
                      cameraPreset === preset
                        ? 'bg-cyan-400/20 text-cyan-200'
                        : 'text-[#8ea0b5] hover:text-white'
                    }`}
                    aria-pressed={cameraPreset === preset}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowPinDots((v) => !v)}
                title="Toggle clickable pin sockets"
                aria-pressed={showPinDots}
                className={`inline-flex h-6 items-center gap-1 rounded border px-2 text-[11px] transition-colors ${
                  showPinDots
                    ? 'border-cyan-400/45 bg-cyan-400/12 text-cyan-200'
                    : 'border-[#1f2d3d] bg-[#0f1722] text-[#8ea0b5] hover:text-white'
                }`}
              >
                <Crosshair className="h-3 w-3" aria-hidden="true" />
                <span>Pins</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                title="Toggle component labels"
                aria-pressed={showLabels}
                className={`inline-flex h-6 items-center gap-1 rounded border px-2 text-[11px] transition-colors ${
                  showLabels
                    ? 'border-cyan-400/45 bg-cyan-400/12 text-cyan-200'
                    : 'border-[#1f2d3d] bg-[#0f1722] text-[#8ea0b5] hover:text-white'
                }`}
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Labels</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPreset('iso')}
                title="Reset 3D camera view"
                aria-label="Reset 3D camera view"
                className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#1f2d3d] bg-[#0f1722] text-[#8ea0b5] transition-colors hover:border-cyan-400/45 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            title={dockOpen ? 'Collapse 3D controls' : 'Expand 3D controls'}
            aria-label={dockOpen ? 'Collapse 3D controls' : 'Expand 3D controls'}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-[#8ea0b5] transition-colors hover:bg-[#1a2533] hover:text-white"
          >
            {dockOpen ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
