import * as THREE from 'three';
import { COMPONENT_MAP } from '../../lib/circuitLogic';
import type { CircuitComponent, ComponentKind } from '../../types';
import {
  createArduinoNanoTexture,
  createArduinoUnoTexture,
  createBattery9vTexture,
  createBreadboardTexture,
  createCapacitorTexture,
  createDht22GrilleTexture,
  createEsp32Texture,
  createFullBreadboardTexture,
  createIc555Texture,
  createKeypad4x4Texture,
  createLcd16x2Texture,
  createLdrTexture,
  createLm358Texture,
  createMiniBreadboardTexture,
  createMpu6050Texture,
  createOledDisplayTexture,
  createPicoTexture,
  createRaspberryPi5Texture,
  createRelayTexture,
  createResistorBandTexture,
  createRfShieldTexture,
  createSevenSegmentTexture,
} from './workbenchTextures';
import { WORLD_SCALE } from './worldCoords';

export interface SharedMaterials {
  silverMetal: THREE.MeshStandardMaterial;
  brushedAluminum: THREE.MeshStandardMaterial;
  goldPin: THREE.MeshStandardMaterial;
  blackPlastic: THREE.MeshStandardMaterial;
  icEpoxy: THREE.MeshStandardMaterial;
  whitePlastic: THREE.MeshStandardMaterial;
  rubberFoot: THREE.MeshStandardMaterial;
  copperLead: THREE.MeshStandardMaterial;
}

export function createSharedMaterials(): SharedMaterials {
  return {
    silverMetal: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.22 }),
    brushedAluminum: new THREE.MeshStandardMaterial({ color: 0xd9e1e8, metalness: 0.95, roughness: 0.28 }),
    goldPin: new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.94, roughness: 0.2 }),
    blackPlastic: new THREE.MeshStandardMaterial({ color: 0x16191f, metalness: 0.05, roughness: 0.62 }),
    icEpoxy: new THREE.MeshStandardMaterial({ color: 0x13161b, metalness: 0.08, roughness: 0.45 }),
    whitePlastic: new THREE.MeshStandardMaterial({ color: 0xe8e8e4, metalness: 0.02, roughness: 0.52 }),
    rubberFoot: new THREE.MeshStandardMaterial({ color: 0x1f242b, metalness: 0.0, roughness: 0.92 }),
    copperLead: new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.18 }),
  };
}

let cachedLedHaloTex: THREE.CanvasTexture | null = null;

function getLedHaloTexture(): THREE.CanvasTexture {
  if (cachedLedHaloTex) return cachedLedHaloTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1.0)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.68)');
    grad.addColorStop(0.62, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.userData.shared = true;
  cachedLedHaloTex = tex;
  return tex;
}

/** Helper to mount a female header row or male pin strip cleanly. */
function addHeaderStrip(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  lengthZ: number,
  count: number,
  mats: SharedMaterials,
  withPins = true
) {
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.24, lengthZ),
    mats.blackPlastic
  );
  strip.position.set(x, y + 0.12, z);
  strip.castShadow = true;
  strip.receiveShadow = true;
  parent.add(strip);

  if (withPins) {
    const pinGeo = new THREE.BoxGeometry(0.05, 0.18, 0.05);
    const inst = new THREE.InstancedMesh(pinGeo, mats.goldPin, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : i / (count - 1) - 0.5;
      dummy.position.set(x, y + 0.24, z + t * (lengthZ - 0.2));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.computeBoundingSphere();
    parent.add(inst);
  }
}

/** Builds a rich composite 3D THREE.Group for any RoboVolt component, grounded flush at y = 0. */
export function buildComponent3D(
  comp: CircuitComponent,
  mats: SharedMaterials,
  anisotropy: number,
  isSoftwareGl: boolean
): THREE.Group {
  const def = COMPONENT_MAP[comp.kind];
  const group = new THREE.Group();
  group.name = `component-${comp.id}`;
  group.userData = { componentId: comp.id, kind: comp.kind };

  const w = def.width * WORLD_SCALE;
  const d = def.height * WORLD_SCALE;

  const markSelectable = (root: THREE.Object3D) => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.componentId = comp.id;
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  };

  switch (comp.kind) {
    case 'arduino-uno': {
      // Corner rubber standoffs
      const footGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12);
      [
        [-w / 2 + 0.22, -d / 2 + 0.22],
        [w / 2 - 0.22, -d / 2 + 0.22],
        [-w / 2 + 0.22, d / 2 - 0.22],
        [w / 2 - 0.22, d / 2 - 0.22],
      ].forEach(([fx, fz]) => {
        const foot = new THREE.Mesh(footGeo, mats.goldPin);
        foot.position.set(fx, 0.06, fz);
        group.add(foot);
      });

      // Teal FR4 PCB slab with silkscreen top
      const pcbTex = createArduinoUnoTexture(anisotropy, comp.label);
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x0c4a5a, roughness: 0.55, metalness: 0.1 });
      const topMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42, metalness: 0.12 });
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.14, d),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      pcb.position.y = 0.19;
      group.add(pcb);

      // Metallic USB-B port housing
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.68), mats.brushedAluminum);
      usb.position.set(-0.25, 0.52, -d / 2 + 0.18);
      group.add(usb);
      const usbSlot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.26, 0.1), mats.blackPlastic);
      usbSlot.position.set(-0.25, 0.52, -d / 2 - 0.12);
      group.add(usbSlot);

      // DC Barrel Jack
      const jack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.72), mats.blackPlastic);
      jack.position.set(-w / 2 + 0.65, 0.5, -d / 2 + 0.22);
      group.add(jack);

      // ATmega328P DIP-28 chip + socket
      const dipSocket = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.62), mats.blackPlastic);
      dipSocket.position.set(0.05, 0.33, 0.08);
      group.add(dipSocket);
      const dipChip = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 0.48), mats.icEpoxy);
      dipChip.position.set(0.05, 0.44, 0.08);
      group.add(dipChip);

      // Metallic 16MHz crystal can
      const crystal = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.22), mats.silverMetal);
      crystal.position.set(-0.55, 0.33, 0.68);
      group.add(crystal);

      // Reset tactile switch
      const resetBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.32), mats.silverMetal);
      resetBase.position.set(-1.38, 0.31, -0.35);
      group.add(resetBase);
      const resetBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 16), mats.whitePlastic);
      resetBtn.position.set(-1.38, 0.4, -0.35);
      group.add(resetBtn);

      // Dual female header rows
      addHeaderStrip(group, -w / 2 + 0.2, 0.26, 0, d - 0.8, 5, mats, false);
      addHeaderStrip(group, w / 2 - 0.2, 0.26, 0, d - 0.8, 5, mats, false);

      // Tiny power indicator green LED
      const pwrLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.08, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.4, roughness: 0.25 })
      );
      pwrLed.position.set(0.95, 0.3, -0.58);
      group.add(pwrLed);
      break;
    }

    case 'esp32': {
      const pcbTex = createEsp32Texture(anisotropy, comp.label);
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x11161d, roughness: 0.58, metalness: 0.12 });
      const topMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.46, metalness: 0.1 });
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.12, d),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      pcb.position.y = 0.22;
      group.add(pcb);

      // Brushed metal ESP-WROOM-32 RF shield
      const shieldTex = createRfShieldTexture(anisotropy);
      const shieldSide = mats.brushedAluminum;
      const shieldTop = new THREE.MeshStandardMaterial({ map: shieldTex, metalness: 0.9, roughness: 0.26 });
      const shield = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.26, 1.65),
        [shieldSide, shieldSide, shieldTop, shieldSide, shieldSide, shieldSide]
      );
      shield.position.set(0, 0.41, -0.35);
      group.add(shield);

      // Micro-USB port at front edge
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.48), mats.silverMetal);
      usb.position.set(0, 0.36, d / 2 - 0.12);
      group.add(usb);

      // Dual EN / BOOT tactile switches
      [-0.78, 0.78].forEach((bx) => {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.18), mats.silverMetal);
        sw.position.set(bx, 0.32, d / 2 - 0.24);
        group.add(sw);
      });

      // Voltage regulator & USB bridge chip
      const reg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.35), mats.icEpoxy);
      reg.position.set(-0.62, 0.34, 1.0);
      group.add(reg);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.38), mats.icEpoxy);
      bridge.position.set(0.32, 0.32, 0.98);
      group.add(bridge);

      // Gold pin header rows
      addHeaderStrip(group, -w / 2 + 0.16, 0.08, 0.15, d - 0.9, 6, mats, true);
      addHeaderStrip(group, w / 2 - 0.16, 0.08, 0.15, d - 0.9, 6, mats, true);

      // Blue status LED
      const blueLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.08, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.3, roughness: 0.2 })
      );
      blueLed.position.set(-0.22, 0.32, 1.28);
      group.add(blueLed);
      break;
    }

    case 'rpi-pico': {
      const pcbTex = createPicoTexture(anisotropy, comp.label);
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x0d4f35, roughness: 0.52, metalness: 0.1 });
      const topMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42, metalness: 0.12 });
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.11, d),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      pcb.position.y = 0.2;
      group.add(pcb);

      // RP2040 ARM Cortex-M0+ chip in center
      const rp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.11, 0.85), mats.icEpoxy);
      rp.position.set(0, 0.31, 0.15);
      group.add(rp);

      // Micro-USB connector
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.42), mats.silverMetal);
      usb.position.set(0, 0.34, -d / 2 + 0.16);
      group.add(usb);

      // White BOOTSEL button
      const bootsel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.26), mats.whitePlastic);
      bootsel.position.set(-0.35, 0.31, -0.78);
      group.add(bootsel);

      // Metallic crystal
      const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.18), mats.silverMetal);
      xtal.position.set(0.75, 0.29, 0.5);
      group.add(xtal);

      // Dual gold pin header strips
      addHeaderStrip(group, -w / 2 + 0.16, 0.08, 0.05, d - 0.7, 7, mats, true);
      addHeaderStrip(group, w / 2 - 0.16, 0.08, 0.05, d - 0.7, 7, mats, true);
      break;
    }

    case 'raspberry-pi-5': {
      // Corner brass/gold standoffs
      const footGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12);
      [
        [-w / 2 + 0.28, -d / 2 + 0.28],
        [w / 2 - 1.5, -d / 2 + 0.28],
        [-w / 2 + 0.28, d / 2 - 0.28],
        [w / 2 - 1.5, d / 2 - 0.28],
      ].forEach(([fx, fz]) => {
        const foot = new THREE.Mesh(footGeo, mats.goldPin);
        foot.position.set(fx, 0.06, fz);
        group.add(foot);
      });

      const pcbTex = createRaspberryPi5Texture(anisotropy, comp.label);
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x0b5e2a, roughness: 0.48, metalness: 0.12 });
      const topMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.38, metalness: 0.12 });
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.14, d),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      pcb.position.y = 0.19;
      group.add(pcb);

      // Broadcom BCM2712 silver SoC heat spreader + RP1 I/O chip + LPDDR4X RAM
      const soc = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.92), mats.brushedAluminum);
      soc.position.set(-0.72, 0.35, -0.34);
      group.add(soc);
      const ram = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 0.56), mats.icEpoxy);
      ram.position.set(0.42, 0.31, -0.44);
      group.add(ram);
      const rp1 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.58), mats.icEpoxy);
      rp1.position.set(0.42, 0.31, 0.38);
      group.add(rp1);

      // Iconic 40-pin dual-row GPIO header along the top edge
      const hdrBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.4), mats.blackPlastic);
      hdrBase.position.set(-0.55, 0.35, -d / 2 + 0.3);
      group.add(hdrBase);
      const pinGeo = new THREE.BoxGeometry(0.05, 0.22, 0.05);
      const pinInst = new THREE.InstancedMesh(pinGeo, mats.goldPin, 40);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 40; i++) {
        const col = Math.floor(i / 2);
        const row = i % 2;
        dummy.position.set(-2.02 + col * 0.155, 0.48, -d / 2 + (row === 0 ? 0.22 : 0.38));
        dummy.updateMatrix();
        pinInst.setMatrixAt(i, dummy.matrix);
      }
      pinInst.computeBoundingSphere();
      group.add(pinInst);

      // Dual USB 3.0 (blue inside) + Dual USB 2.0 + Gigabit Ethernet silver port cages on right edge
      const eth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.92), mats.brushedAluminum);
      eth.position.set(w / 2 - 0.5, 0.62, 1.02);
      group.add(eth);
      const usb3 = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.74, 0.86), mats.brushedAluminum);
      usb3.position.set(w / 2 - 0.46, 0.63, -0.02);
      group.add(usb3);
      const usb3Blue = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.42, 0.68),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
      );
      usb3Blue.position.set(w / 2 + 0.07, 0.62, -0.02);
      group.add(usb3Blue);
      const usb2 = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.74, 0.86), mats.brushedAluminum);
      usb2.position.set(w / 2 - 0.46, 0.63, -1.04);
      group.add(usb2);

      // USB-C power & Dual micro-HDMI ports along bottom edge
      [-1.78, -0.95, -0.18].forEach((px, idx) => {
        const port = new THREE.Mesh(
          new THREE.BoxGeometry(idx === 0 ? 0.52 : 0.42, 0.22, 0.46),
          mats.silverMetal
        );
        port.position.set(px, 0.37, d / 2 - 0.16);
        group.add(port);
      });

      // Tiny green power LED & white power switch
      const pwrLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.08, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.6 })
      );
      pwrLed.position.set(-2.3, 0.3, 1.38);
      group.add(pwrLed);
      const pwrBtn = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), mats.whitePlastic);
      pwrBtn.position.set(-2.45, 0.34, 1.05);
      group.add(pwrBtn);
      break;
    }

    case 'breadboard': {
      const bbTex = createBreadboardTexture(anisotropy);
      const whiteAbs = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.44, metalness: 0.02 });
      const topMat = new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.46, metalness: 0.01 });
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.32, d),
        [whiteAbs, whiteAbs, topMat, whiteAbs, whiteAbs, whiteAbs]
      );
      body.position.y = 0.16;
      group.add(body);
      break;
    }

    case 'breadboard-mini': {
      const miniTex = createMiniBreadboardTexture(anisotropy);
      const whiteAbs = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.44, metalness: 0.02 });
      const topMat = new THREE.MeshStandardMaterial({ map: miniTex, roughness: 0.46, metalness: 0.01 });
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.32, d),
        [whiteAbs, whiteAbs, topMat, whiteAbs, whiteAbs, whiteAbs]
      );
      body.position.y = 0.16;
      group.add(body);
      break;
    }

    case 'resistor': {
      // Hourglass axial ceramic resistor via LatheGeometry
      const pts = [
        new THREE.Vector2(0.01, -0.62),
        new THREE.Vector2(0.18, -0.58),
        new THREE.Vector2(0.24, -0.45),
        new THREE.Vector2(0.21, -0.2),
        new THREE.Vector2(0.21, 0.2),
        new THREE.Vector2(0.24, 0.45),
        new THREE.Vector2(0.18, 0.58),
        new THREE.Vector2(0.01, 0.62),
      ];
      const latheGeo = new THREE.LatheGeometry(pts, 24);
      latheGeo.rotateZ(Math.PI / 2);
      const bandTex = createResistorBandTexture(anisotropy);
      const ceramicMat = new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.36, metalness: 0.04 });
      const body = new THREE.Mesh(latheGeo, ceramicMat);
      body.position.y = 0.32;
      group.add(body);

      // Bent tinned-copper axial leads
      [-1, 1].forEach((dir) => {
        const horiz = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 10), mats.copperLead);
        horiz.rotation.z = Math.PI / 2;
        horiz.position.set(dir * 0.94, 0.32, 0);
        group.add(horiz);

        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 10), mats.copperLead);
        leg.position.set(dir * 1.28, 0.16, 0);
        group.add(leg);

        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 14), mats.goldPin);
        pad.position.set(dir * 1.28, 0.02, 0);
        group.add(pad);
      });
      break;
    }

    case 'led-red':
    case 'led-cyan':
    case 'led-green':
    case 'led-yellow': {
      const hex =
        comp.kind === 'led-red'
          ? 0xef4444
          : comp.kind === 'led-cyan'
            ? 0x22d3ee
            : comp.kind === 'led-yellow'
              ? 0xfacc15
              : 0x22c55e;
      const emis =
        comp.kind === 'led-red'
          ? 0xdc2626
          : comp.kind === 'led-cyan'
            ? 0x06b6d4
            : comp.kind === 'led-yellow'
              ? 0xd97706
              : 0x16a34a;

      // Dark small breakout holder disc so LED sits firmly grounded
      const base = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.12, d * 0.7), mats.blackPlastic);
      base.position.y = 0.06;
      group.add(base);

      // Translucent polycarbonate dome via LatheGeometry
      const domePts = [
        new THREE.Vector2(0.46, 0),
        new THREE.Vector2(0.46, 0.1),
        new THREE.Vector2(0.39, 0.1),
        new THREE.Vector2(0.39, 0.65),
        new THREE.Vector2(0.35, 0.85),
        new THREE.Vector2(0.24, 0.99),
        new THREE.Vector2(0.1, 1.06),
        new THREE.Vector2(0.005, 1.08),
      ];
      const domeGeo = new THREE.LatheGeometry(domePts, 28);
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: hex,
        emissive: emis,
        emissiveIntensity: 0.55,
        roughness: 0.12,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transmission: isSoftwareGl ? 0 : 0.62,
        transparent: true,
        opacity: isSoftwareGl ? 0.72 : 0.95,
        ior: 1.5,
        thickness: 0.6,
        depthWrite: false,
      });
      const dome = new THREE.Mesh(domeGeo, lensMat);
      dome.name = 'sim-led-dome';
      dome.userData.simLedHex = hex;
      dome.userData.simLedEmis = emis;
      dome.position.y = 0.28;
      dome.renderOrder = 2;
      group.add(dome);

      // Inner metallic reflector cup / cathode die
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.35, 10), mats.silverMetal);
      cup.position.set(0.08, 0.52, 0);
      group.add(cup);
      const die = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: hex, emissiveIntensity: 2.8, roughness: 0.1 })
      );
      die.name = 'sim-led-die';
      die.userData.simLedHex = hex;
      die.position.set(0, 0.66, 0);
      group.add(die);

      // Soft additive radial halo sprite for crisp ON glow across both GPU and software WebGL
      const haloMat = new THREE.SpriteMaterial({
        map: getLedHaloTexture(),
        color: hex,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.name = 'sim-led-halo';
      halo.position.set(0, 0.76, 0);
      halo.scale.set(2.35, 2.35, 1);
      halo.renderOrder = 4;
      group.add(halo);

      // Dynamic colored light cast onto surrounding breadboard/resistor on hardware GPUs
      if (!isSoftwareGl) {
        const ledLight = new THREE.PointLight(hex, 2.4, 4.2, 2);
        ledLight.name = 'sim-led-light';
        ledLight.position.set(0, 1.05, 0);
        group.add(ledLight);
      }

      // Anode (+) & Cathode (-) metallic pins
      [-0.22, 0.22].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 10), mats.silverMetal);
        leg.position.set(lx, 0.2, 0);
        group.add(leg);
      });
      // Pin connection terminal posts at edges matching 2D coordinates
      [-w / 2, w / 2].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 12), mats.goldPin);
        post.position.set(px, 0.11, 0);
        group.add(post);
      });
      break;
    }

    case 'push-button': {
      // PCB carrier base
      const carrier = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.1, d * 0.8), mats.blackPlastic);
      carrier.position.y = 0.05;
      group.add(carrier);

      // Switch housing
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 1.1), mats.blackPlastic);
      housing.position.y = 0.24;
      group.add(housing);

      // Stamped brushed aluminum top plate
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 1.12), mats.brushedAluminum);
      plate.position.y = 0.4;
      group.add(plate);

      // 4 corner brass rivets
      [
        [-0.4, -0.4],
        [0.4, -0.4],
        [-0.4, 0.4],
        [0.4, 0.4],
      ].forEach(([rx, rz]) => {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10), mats.goldPin);
        rivet.position.set(rx, 0.42, rz);
        group.add(rivet);
      });

      // Cyan tactile plunger cap
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.34, 0.28, 24),
        new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.35, metalness: 0.08 })
      );
      cap.position.y = 0.56;
      group.add(cap);

      // Side gold terminal posts
      [-w / 2, w / 2].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 12), mats.goldPin);
        post.position.set(px, 0.12, 0);
        group.add(post);
      });
      break;
    }

    case 'potentiometer': {
      // Blue trimmer body
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.48, 1.4),
        new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.48, metalness: 0.05 })
      );
      body.position.set(0, 0.24, -0.15);
      group.add(body);

      // Aluminum bushing & shaft
      const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.24, 24), mats.brushedAluminum);
      bushing.position.set(0, 0.58, -0.15);
      group.add(bushing);

      // Fluted dark rotary dial knob
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.52, 24), mats.blackPlastic);
      knob.position.set(0, 0.88, -0.15);
      group.add(knob);

      // Amber indicator stripe
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.06, 0.36),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, emissive: 0x92400e, emissiveIntensity: 0.35 })
      );
      marker.position.set(0.14, 1.15, -0.26);
      marker.rotation.y = -0.45;
      group.add(marker);

      // 3 bottom gold terminal pins
      [-0.85, 0, 0.85].forEach((px) => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 10), mats.goldPin);
        pin.position.set(px, 0.13, d / 2 - 0.1);
        group.add(pin);
      });
      break;
    }

    case 'dht22': {
      const grilleTex = createDht22GrilleTexture(anisotropy);
      const topMat = new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.52, metalness: 0.04 });
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.82, 0.68, d * 0.78),
        [mats.whitePlastic, mats.whitePlastic, topMat, mats.whitePlastic, mats.whitePlastic, mats.whitePlastic]
      );
      body.position.set(0, 0.34, -0.08);
      group.add(body);

      // Mounting tab with hole
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), mats.whitePlastic);
      tab.position.set(0, 0.07, -d * 0.45);
      group.add(tab);

      // 3 bottom metallic pins
      [-0.75, 0, 0.75].forEach((px) => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 10), mats.silverMetal);
        pin.position.set(px, 0.13, d / 2 - 0.08);
        group.add(pin);
      });
      break;
    }

    case 'hc-sr04': {
      // Royal blue PCB carrier
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.96, 0.14, d * 0.82),
        new THREE.MeshStandardMaterial({ color: 0x1e4d92, roughness: 0.42, metalness: 0.15 })
      );
      pcb.position.set(0, 0.18, -0.08);
      group.add(pcb);

      // Dual cylindrical brushed aluminum ultrasonic transducers
      [-0.86, 0.86].forEach((tx) => {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.62, 28), mats.brushedAluminum);
        can.position.set(tx, 0.56, -0.08);
        group.add(can);

        const meshFace = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.46, 0.04, 24),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.3 })
        );
        meshFace.position.set(tx, 0.87, -0.08);
        group.add(meshFace);
      });

      // Center metal crystal can
      const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.18), mats.silverMetal);
      xtal.position.set(0, 0.32, -0.08);
      group.add(xtal);

      // 4 gold header pins along front edge
      [-1.15, -0.4, 0.4, 1.15].forEach((px) => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10), mats.goldPin);
        pin.position.set(px, 0.12, d / 2 - 0.06);
        group.add(pin);
      });
      break;
    }

    case 'ldr': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.1, d * 0.72), mats.blackPlastic);
      base.position.y = 0.05;
      group.add(base);

      const ldrTex = createLdrTexture(anisotropy);
      const discTop = new THREE.MeshStandardMaterial({ map: ldrTex, roughness: 0.28, metalness: 0.1 });
      const discSide = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.4, metalness: 0.05 });
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.54, 0.22, 24),
        [discSide, discTop, discSide]
      );
      disc.position.y = 0.34;
      group.add(disc);

      [-w / 2, w / 2].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 10), mats.goldPin);
        post.position.set(px, 0.12, 0);
        group.add(post);
      });
      break;
    }

    case 'capacitor': {
      const capTex = createCapacitorTexture(anisotropy);
      const sleeveMat = new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.36, metalness: 0.2 });
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.38, 28), [
        sleeveMat,
        mats.brushedAluminum,
        mats.rubberFoot,
      ]);
      can.position.set(0, 0.88, -0.08);
      group.add(can);
      [-0.3, 0.3].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 10), mats.silverMetal);
        leg.position.set(lx, 0.15, d / 2 - 0.18);
        group.add(leg);
      });
      break;
    }

    case 'diode': {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 1.08, 20),
        mats.icEpoxy
      );
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.32;
      group.add(body);
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.248, 0.248, 0.16, 20),
        mats.silverMetal
      );
      band.rotation.z = Math.PI / 2;
      band.position.set(0.32, 0.32, 0);
      group.add(band);
      [-1, 1].forEach((dir) => {
        const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.85, 10), mats.copperLead);
        lead.rotation.z = Math.PI / 2;
        lead.position.set(dir * 0.9, 0.32, 0);
        group.add(lead);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.32, 10), mats.copperLead);
        leg.position.set(dir * 1.32, 0.16, 0);
        group.add(leg);
      });
      break;
    }

    case 'battery-9v': {
      const tex = createBattery9vTexture(anisotropy);
      const sideMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.35 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.9, d * 0.85), [
        sideMat,
        sideMat,
        mats.brushedAluminum,
        mats.blackPlastic,
        sideMat,
        sideMat,
      ]);
      body.position.y = 0.45;
      group.add(body);
      const posTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 6), mats.goldPin);
      posTerm.position.set(-0.42, 0.98, -d * 0.34);
      const negTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.18, 12), mats.brushedAluminum);
      negTerm.position.set(0.42, 0.98, -d * 0.34);
      group.add(posTerm, negTerm);
      break;
    }

    case 'npn-transistor': {
      const to92 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.68, 16, 1, false, 0, Math.PI * 1.2),
        mats.icEpoxy
      );
      to92.rotation.y = Math.PI * 0.4;
      to92.position.set(0, 0.56, -0.08);
      group.add(to92);
      const flatBack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.68, 0.28), mats.icEpoxy);
      flatBack.position.set(0, 0.56, 0.08);
      group.add(flatBack);
      [-0.68, 0, 0.68].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.38, 10), mats.silverMetal);
        leg.position.set(lx, 0.19, d / 2 - 0.16);
        group.add(leg);
      });
      break;
    }

    case 'ic-555': {
      const icTex = createIc555Texture(anisotropy);
      const topMat = new THREE.MeshStandardMaterial({ map: icTex, roughness: 0.42, metalness: 0.1 });
      const chip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 0.32, d * 0.84), [
        mats.icEpoxy,
        mats.icEpoxy,
        topMat,
        mats.icEpoxy,
        mats.icEpoxy,
        mats.icEpoxy,
      ]);
      chip.position.y = 0.28;
      group.add(chip);
      [-0.64, -0.22, 0.22, 0.64].forEach((lz) => {
        [-1, 1].forEach((side) => {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.1), mats.silverMetal);
          pin.position.set(side * (w * 0.36 + 0.1), 0.18, lz);
          group.add(pin);
        });
      });
      break;
    }

    case 'buzzer': {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.86, 28), mats.blackPlastic);
      cyl.position.set(0, 0.43, -0.06);
      group.add(cyl);
      const hole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16),
        mats.goldPin
      );
      hole.position.set(0, 0.87, -0.06);
      group.add(hole);
      [-0.48, 0.48].forEach((px) => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10), mats.goldPin);
        pin.position.set(px, 0.12, d / 2 - 0.1);
        group.add(pin);
      });
      break;
    }

    case 'servo': {
      const blueMat = new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        roughness: 0.3,
        metalness: 0.08,
        transparent: true,
        opacity: 0.92,
      });
      const housing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 1.0), blueMat);
      housing.position.set(0, 0.48, -0.1);
      group.add(housing);
      const ears = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.12, 1.0), blueMat);
      ears.position.set(0, 0.74, -0.1);
      group.add(ears);
      const gearHub = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 20), blueMat);
      gearHub.position.set(-0.52, 1.04, -0.1);
      group.add(gearHub);
      const hornPivot = new THREE.Group();
      hornPivot.name = 'sim-servo-horn';
      hornPivot.position.set(-0.52, 1.2, -0.1);
      hornPivot.rotation.y = 0.35;
      const hornA = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.22), mats.whitePlastic);
      hornPivot.add(hornA);
      const hornB = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.92), mats.whitePlastic);
      hornPivot.add(hornB);
      group.add(hornPivot);
      break;
    }

    case 'oled-display': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.96, 0.14, d * 0.92),
        new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.42, metalness: 0.14 })
      );
      pcb.position.y = 0.16;
      group.add(pcb);
      const screenTex = createOledDisplayTexture(anisotropy);
      const screenMat = new THREE.MeshStandardMaterial({
        map: screenTex,
        emissiveMap: screenTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.75,
        roughness: 0.14,
        metalness: 0.1,
      });
      const screen = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.08, d * 0.62), [
        mats.blackPlastic,
        mats.blackPlastic,
        screenMat,
        mats.blackPlastic,
        mats.blackPlastic,
        mats.blackPlastic,
      ]);
      screen.position.set(0, 0.27, 0.18);
      group.add(screen);
      // 4-pin I2C header strip along top edge matching circuitLogic pin coordinates
      const hdrStrip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.26), mats.blackPlastic);
      hdrStrip.position.set(0, 0.28, -d / 2 + 0.18);
      group.add(hdrStrip);
      [-1.08, -0.38, 0.36, 1.08].forEach((px) => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 10), mats.goldPin);
        pin.position.set(px, 0.38, -d / 2 + 0.18);
        group.add(pin);
      });
      break;
    }

    case 'lcd-16x2': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.98, 0.14, d * 0.9),
        new THREE.MeshStandardMaterial({ color: 0x0f5c3e, roughness: 0.46, metalness: 0.12 })
      );
      pcb.position.y = 0.16;
      group.add(pcb);
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.26, d * 0.7), mats.blackPlastic);
      bezel.position.set(0, 0.34, -0.06);
      group.add(bezel);
      const lcdTex = createLcd16x2Texture(anisotropy);
      const lcdMat = new THREE.MeshStandardMaterial({
        map: lcdTex,
        emissiveMap: lcdTex,
        emissive: 0x9bd12f,
        emissiveIntensity: 0.42,
        roughness: 0.22,
      });
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.82, d * 0.56), lcdMat);
      glass.rotation.x = -Math.PI / 2;
      glass.position.set(0, 0.48, -0.06);
      group.add(glass);
      break;
    }

    case 'toggle-switch': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.34, 0.82), mats.brushedAluminum);
      frame.position.set(0, 0.22, -0.08);
      group.add(frame);
      const slider = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.48), mats.blackPlastic);
      slider.position.set(-0.32, 0.52, -0.08);
      group.add(slider);
      [-0.7, 0, 0.7].forEach((px) => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10), mats.silverMetal);
        pin.position.set(px, 0.12, d / 2 - 0.08);
        group.add(pin);
      });
      break;
    }

    case 'pir-sensor': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.92, 0.12, d * 0.86),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.48, metalness: 0.1 })
      );
      pcb.position.y = 0.16;
      group.add(pcb);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          roughness: 0.36,
          metalness: 0.02,
          flatShading: true,
        })
      );
      dome.position.set(0, 0.22, -0.08);
      group.add(dome);
      [-0.85, 0, 0.85].forEach((px) => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10), mats.goldPin);
        pin.position.set(px, 0.12, d / 2 - 0.08);
        group.add(pin);
      });
      break;
    }

    case 'arduino-nano': {
      const nanoTex = createArduinoNanoTexture(anisotropy, comp.label);
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x0b4c5c, roughness: 0.45, metalness: 0.12 });
      const topMat = new THREE.MeshStandardMaterial({ map: nanoTex, roughness: 0.4, metalness: 0.1 });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), [
        sideMat,
        sideMat,
        topMat,
        sideMat,
        sideMat,
        sideMat,
      ]);
      pcb.position.y = 0.24;
      group.add(pcb);
      // Mini-USB metallic port on left edge
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.62), mats.brushedAluminum);
      usb.position.set(-w / 2 + 0.12, 0.36, 0);
      group.add(usb);
      // Rotated ATmega328P TQFP chip
      const mcu = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.46), mats.icEpoxy);
      mcu.position.set(0.18, 0.35, 0);
      mcu.rotation.y = Math.PI / 4;
      group.add(mcu);
      // Dual 15-pin breadboard header rows
      [-d / 2 + 0.12, d / 2 - 0.12].forEach((pz) => {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.12, 0.16), mats.blackPlastic);
        strip.position.set(0.12, 0.12, pz);
        group.add(strip);
      });
      const resetBtn = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.18), mats.whitePlastic);
      resetBtn.position.set(0.95, 0.36, 0);
      group.add(resetBtn);
      break;
    }

    case 'breadboard-full': {
      const fullTex = createFullBreadboardTexture(anisotropy);
      const whiteAbs = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.44, metalness: 0.02 });
      const topMat = new THREE.MeshStandardMaterial({ map: fullTex, roughness: 0.46, metalness: 0.01 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, d), [
        whiteAbs,
        whiteAbs,
        topMat,
        whiteAbs,
        whiteAbs,
        whiteAbs,
      ]);
      body.position.y = 0.16;
      group.add(body);
      break;
    }

    case 'ceramic-capacitor': {
      // Classic amber-orange disc capacitor body
      const discMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.05 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.24, 24), discMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.y = 0.48;
      group.add(disc);
      [-0.45, 0.45].forEach((dir) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.46, 10), mats.silverMetal);
        leg.position.set(dir, 0.22, 0);
        group.add(leg);
      });
      break;
    }

    case 'inductor': {
      // Teal axial choke coil body
      const chokeMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.42, metalness: 0.08 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.38, 20), chokeMat);
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.34;
      group.add(body);
      [-0.42, 0, 0.42].forEach((bx, idx) => {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.29, 0.29, 0.12, 20),
          new THREE.MeshStandardMaterial({ color: idx === 1 ? 0x1e293b : 0x78350f, roughness: 0.35 })
        );
        band.rotation.z = Math.PI / 2;
        band.position.set(bx, 0.34, 0);
        group.add(band);
      });
      [-1.02, 1.02].forEach((lx) => {
        const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.72, 10), mats.copperLead);
        lead.rotation.z = Math.PI / 2;
        lead.position.set(lx, 0.34, 0);
        group.add(lead);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.34, 10), mats.copperLead);
        leg.position.set(lx > 0 ? 1.34 : -1.34, 0.17, 0);
        group.add(leg);
      });
      break;
    }

    case 'relay-module': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.94, 0.12, d * 0.92),
        new THREE.MeshStandardMaterial({ color: 0x0f5c3e, roughness: 0.45, metalness: 0.1 })
      );
      pcb.position.y = 0.12;
      group.add(pcb);
      // Iconic blue Songle relay cube
      const relayTex = createRelayTexture(anisotropy);
      const blueSide = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.36 });
      const topRelay = new THREE.MeshStandardMaterial({ map: relayTex, roughness: 0.36 });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.88, 1.24), [
        blueSide,
        blueSide,
        topRelay,
        blueSide,
        blueSide,
        blueSide,
      ]);
      cube.position.set(-0.24, 0.62, 0);
      group.add(cube);
      // Green 3-way screw terminal block on right edge
      const termBlock = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.62, 1.48),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.48 })
      );
      termBlock.position.set(w / 2 - 0.56, 0.48, 0);
      group.add(termBlock);
      [-0.48, 0, 0.48].forEach((tz) => {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), mats.silverMetal);
        screw.position.set(w / 2 - 0.56, 0.81, tz);
        group.add(screw);
      });
      // Power LED
      const rLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.08, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4 })
      );
      rLed.position.set(-1.12, 0.22, 0.72);
      group.add(rLed);
      break;
    }

    case 'coin-cell': {
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.22, 32), mats.blackPlastic);
      holder.position.y = 0.11;
      group.add(holder);
      const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.2, 32), mats.brushedAluminum);
      cell.position.y = 0.26;
      group.add(cell);
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 1.72), mats.silverMetal);
      clip.position.set(0, 0.39, 0);
      group.add(clip);
      break;
    }

    case 'buck-converter': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.96, 0.14, d * 0.92),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.12 })
      );
      pcb.position.y = 0.14;
      group.add(pcb);
      // Blue multi-turn trimmer pot with brass screw
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.58, 0.38),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.36 })
      );
      trim.position.set(0, 0.48, -0.45);
      group.add(trim);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12), mats.goldPin);
      screw.position.set(0.16, 0.81, -0.45);
      group.add(screw);
      // Shielded SMD power inductor
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.84), mats.icEpoxy);
      ind.position.set(0.92, 0.42, 0.18);
      group.add(ind);
      // Two silver electrolytic caps
      [-1.12, 0.08].forEach((cx) => {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.58, 20), mats.brushedAluminum);
        cap.position.set(cx, 0.49, 0.25);
        group.add(cap);
      });
      break;
    }

    case 'mosfet':
    case 'voltage-regulator': {
      // TO-220 package with brushed aluminum heatsink tab
      const tab = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.38, 0.12), mats.brushedAluminum);
      tab.position.set(0, 0.88, -0.22);
      group.add(tab);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.86, 0.36), mats.icEpoxy);
      body.position.set(0, 0.62, 0);
      group.add(body);
      [-0.68, 0, 0.68].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.06), mats.silverMetal);
        leg.position.set(lx, 0.21, d / 2 - 0.12);
        group.add(leg);
      });
      break;
    }

    case 'op-amp': {
      const lmTex = createLm358Texture(anisotropy);
      const topMat = new THREE.MeshStandardMaterial({ map: lmTex, roughness: 0.42, metalness: 0.1 });
      const chip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 0.32, d * 0.84), [
        mats.icEpoxy,
        mats.icEpoxy,
        topMat,
        mats.icEpoxy,
        mats.icEpoxy,
        mats.icEpoxy,
      ]);
      chip.position.y = 0.28;
      group.add(chip);
      [-0.64, -0.22, 0.22, 0.64].forEach((lz) => {
        [-1, 1].forEach((side) => {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.1), mats.silverMetal);
          pin.position.set(side * (w * 0.36 + 0.1), 0.18, lz);
          group.add(pin);
        });
      });
      break;
    }

    case 'rgb-led': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.12, d * 0.72), mats.blackPlastic);
      base.position.y = 0.06;
      group.add(base);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          emissive: 0xa855f7,
          emissiveIntensity: 0.35,
          roughness: 0.28,
          transparent: true,
          opacity: 0.88,
        })
      );
      dome.name = 'sim-rgb-dome';
      dome.position.y = 0.56;
      group.add(dome);
      const rgbHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: getLedHaloTexture(),
          color: 0xa855f7,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      rgbHalo.name = 'sim-led-halo';
      rgbHalo.position.set(0, 0.72, 0);
      rgbHalo.scale.set(2.2, 2.2, 1);
      rgbHalo.renderOrder = 4;
      group.add(rgbHalo);
      [-0.82, -0.26, 0.28, 0.82].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 10), mats.silverMetal);
        leg.position.set(lx, 0.21, d / 2 - 0.14);
        group.add(leg);
      });
      break;
    }

    case 'dc-motor': {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.85, 24), mats.brushedAluminum);
      can.rotation.z = Math.PI / 2;
      can.position.set(-0.08, 0.68, 0);
      group.add(can);
      const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.22, 24), mats.blackPlastic);
      endCap.rotation.z = Math.PI / 2;
      endCap.position.set(-0.98, 0.68, 0);
      group.add(endCap);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 14), mats.silverMetal);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(1.12, 0.68, 0);
      group.add(shaft);
      const hub = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.86, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.32 })
      );
      hub.name = 'sim-motor-hub';
      hub.position.set(1.42, 0.68, 0);
      hub.rotation.x = 0.6;
      group.add(hub);
      break;
    }

    case 'stepper-motor': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.72, 28), mats.brushedAluminum);
      body.position.set(0, 0.36, -0.14);
      group.add(body);
      const tab = new THREE.Mesh(
        new THREE.BoxGeometry(1.16, 0.56, 0.62),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42 })
      );
      tab.position.set(0, 0.32, 0.76);
      group.add(tab);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 16), mats.goldPin);
      shaft.position.set(0, 0.88, -0.45);
      group.add(shaft);
      break;
    }

    case 'seven-segment': {
      const faceTex = createSevenSegmentTexture(anisotropy);
      const sideMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.48 });
      const topMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        emissiveMap: faceTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.65,
        roughness: 0.24,
      });
      const block = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.52, d * 0.88), [
        sideMat,
        sideMat,
        topMat,
        sideMat,
        sideMat,
        sideMat,
      ]);
      block.position.y = 0.28;
      group.add(block);
      break;
    }

    case 'joystick': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.94, 0.14, d * 0.88),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48 })
      );
      pcb.position.y = 0.14;
      group.add(pcb);
      const gimbal = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 1.36), mats.brushedAluminum);
      gimbal.position.set(0, 0.46, -0.14);
      group.add(gimbal);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.54, 16), mats.blackPlastic);
      stalk.position.set(0, 0.86, -0.14);
      group.add(stalk);
      const thumbCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.62, 0.24, 24),
        mats.rubberFoot
      );
      thumbCap.position.set(0, 1.2, -0.14);
      group.add(thumbCap);
      break;
    }

    case 'keypad-4x4': {
      const kpTex = createKeypad4x4Texture(anisotropy);
      const sideMat = mats.blackPlastic;
      const topMat = new THREE.MeshStandardMaterial({ map: kpTex, roughness: 0.36, metalness: 0.04 });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.22, d * 0.92), [
        sideMat,
        sideMat,
        topMat,
        sideMat,
        sideMat,
        sideMat,
      ]);
      pad.position.y = 0.12;
      group.add(pad);
      break;
    }

    case 'soil-sensor': {
      const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45 });
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.72), pcbMat);
      head.position.set(0, 0.14, -d / 2 + 0.52);
      group.add(head);
      [-0.42, 0.42].forEach((fx) => {
        const prong = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.98), mats.goldPin);
        prong.position.set(fx, 0.12, 0.38);
        group.add(prong);
      });
      break;
    }

    case 'mpu6050': {
      const imuTex = createMpu6050Texture(anisotropy);
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.42 });
      const topMat = new THREE.MeshStandardMaterial({ map: imuTex, roughness: 0.38, metalness: 0.08 });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.12, d * 0.9), [
        sideMat,
        sideMat,
        topMat,
        sideMat,
        sideMat,
        sideMat,
      ]);
      pcb.position.y = 0.14;
      group.add(pcb);
      const qfn = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), mats.icEpoxy);
      qfn.position.set(0.08, 0.24, 0.12);
      group.add(qfn);
      break;
    }
  }

  markSelectable(group);
  return group;
}

/**
 * Builds an arched, flexible 3D Dupont jumper wire connecting two exact world points
 * with realistic matte black plastic crimp housings at both ends.
 */
export function buildJumperWire3D(
  id: string,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  colorHex: string,
  isSelected: boolean,
  mats: SharedMaterials
): THREE.Group {
  const group = new THREE.Group();
  group.name = `wire-${id}`;
  group.userData = { wireId: id };

  const start = new THREE.Vector3(from.x, from.y, from.z);
  const end = new THREE.Vector3(to.x, to.y, to.z);
  const dist = start.distanceTo(end);
  const archHeight = Math.min(2.1, Math.max(0.75, dist * 0.28));

  const p1 = new THREE.Vector3(start.x, start.y + 0.35, start.z);
  const mid = new THREE.Vector3(
    (start.x + end.x) / 2,
    Math.max(start.y, end.y) + archHeight,
    (start.z + end.z) / 2
  );
  const p3 = new THREE.Vector3(end.x, end.y + 0.35, end.z);

  const curve = new THREE.CatmullRomCurve3([start, p1, mid, p3, end]);
  const tubeGeo = new THREE.TubeGeometry(curve, 28, isSelected ? 0.085 : 0.062, 10, false);
  const wireMat = new THREE.MeshStandardMaterial({
    color: isSelected ? 0xffffff : new THREE.Color(colorHex),
    emissive: isSelected ? 0x22d3ee : 0x000000,
    emissiveIntensity: isSelected ? 0.55 : 0,
    roughness: 0.42,
    metalness: 0.05,
  });

  const wireMesh = new THREE.Mesh(tubeGeo, wireMat);
  wireMesh.castShadow = true;
  wireMesh.receiveShadow = true;
  wireMesh.userData.wireId = id;
  group.add(wireMesh);

  // Dupont black crimp housings seated over both pins
  [start, end].forEach((pt) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.16), mats.blackPlastic);
    housing.position.set(pt.x, pt.y + 0.08, pt.z);
    housing.castShadow = true;
    housing.userData.wireId = id;
    group.add(housing);
  });

  return group;
}

/** Disposes geometries & non-shared textures/materials inside a rebuilt group. */
export function disposeObjectSubtree(obj: THREE.Object3D, sharedMats: Set<THREE.Material>) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const matList = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const mat of matList) {
      if (!sharedMats.has(mat)) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map && !std.map.userData?.shared) std.map.dispose();
        mat.dispose();
      }
    }
  });
}

export function getSharedMaterialSet(mats: SharedMaterials): Set<THREE.Material> {
  return new Set(Object.values(mats));
}

export type { ComponentKind };
