import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Cable, Layers, MousePointer2, Pause, Play, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import {
  COMPONENT_MAP,
  WIRE_COLORS,
  canAddWire,
  computeWirePath,
  filterComponentLibrary,
  generateComponentLabel,
  getAbsolutePinPosition,
  removeComponentAndWires,
  snapToGrid,
} from '../lib/circuitLogic';
import { parseCodeSimulationHints } from '../lib/circuitSimulator';
import { createStarterCircuit } from '../lib/projectSchema';
import type { BoardId, CircuitComponent, CircuitState, ComponentKind, WireConnection } from '../types';
import { CircuitComponentArtwork } from './CircuitComponentArtwork';
import { CircuitViewport3D } from './CircuitViewport3D';

const CATEGORIES = [
  'All',
  'Boards',
  'Prototyping',
  'Passives',
  'Power',
  'Semiconductors',
  'Outputs',
  'Displays',
  'Inputs',
  'Sensors',
] as const;

interface PendingWireStart {
  componentId: string;
  pinId: string;
  x: number;
  y: number;
  label: string;
}

interface CircuitWorkspaceProps {
  boardId: BoardId;
  circuit: CircuitState;
  code?: string;
  snapEnabled: boolean;
  onChangeCircuit: (next: CircuitState) => void;
  onNotify: (message: string, level?: 'info' | 'warning' | 'action') => void;
}

export function CircuitWorkspace({
  boardId,
  circuit,
  code = '',
  snapEnabled,
  onChangeCircuit,
  onNotify,
}: CircuitWorkspaceProps) {
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [livePreview, setLivePreview] = useState(true);
  const [simLedLit, setSimLedLit] = useState(true);
  const [libraryQuery, setLibraryQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showLibrary, setShowLibrary] = useState(false);
  const [tool, setTool] = useState<'select' | 'wire'>('select');
  const [wireColor, setWireColor] = useState<string>(WIRE_COLORS[0].hex);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [wireStart, setWireStart] = useState<PendingWireStart | null>(null);
  const [cursorSvg, setCursorSvg] = useState<{ x: number; y: number } | null>(null);

  const codeHints = useMemo(() => parseCodeSimulationHints(code, boardId), [code, boardId]);

  useEffect(() => {
    if (!livePreview) {
      setSimLedLit(false);
      return;
    }
    setSimLedLit(true);
    const intervalMs = Math.max(180, Math.min(2500, codeHints.blinkIntervalMs));
    const timer = window.setInterval(() => {
      setSimLedLit((prev) => !prev);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [livePreview, codeHints.blinkIntervalMs, boardId]);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    componentId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const filteredComponents = filterComponentLibrary(libraryQuery, selectedCategory);

  const toSvgCoords = (clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const transformed = pt.matrixTransform(ctm.inverse());
      return { x: transformed.x, y: transformed.y };
    }
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) * 680) / Math.max(rect.width, 1),
      y: ((clientY - rect.top) * 480) / Math.max(rect.height, 1),
    };
  };

  const handleAddComponent = (kind: ComponentKind) => {
    const def = COMPONENT_MAP[kind];
    // Pick the first open grid slot that avoids overlapping existing components
    let chosenX = 80;
    let chosenY = 20;
    const candidates: Array<{ x: number; y: number }> = [
      { x: 480, y: 260 },
      { x: 40, y: 300 },
      { x: 300, y: 20 },
      { x: 480, y: 20 },
      { x: 40, y: 20 },
      { x: 480, y: 360 },
      { x: 240, y: 210 },
      { x: 260, y: 340 },
      { x: 140, y: 340 },
      { x: 520, y: 140 },
      { x: 20, y: 160 },
    ];
    const overlaps = (x: number, y: number) =>
      circuit.components.some((c) => {
        const otherDef = COMPONENT_MAP[c.kind];
        return (
          x < c.x + otherDef.width + 12 &&
          x + def.width + 12 > c.x &&
          y < c.y + otherDef.height + 12 &&
          y + def.height + 12 > c.y
        );
      });
    let openSlot = candidates.find(
      (pt) => pt.x + def.width <= 670 && pt.y + def.height <= 470 && !overlaps(pt.x, pt.y)
    );
    if (!openSlot) {
      for (let gy = 20; gy <= Math.max(20, 470 - def.height) && !openSlot; gy += 40) {
        for (let gx = 20; gx <= Math.max(20, 670 - def.width); gx += 40) {
          if (!overlaps(gx, gy)) {
            openSlot = { x: gx, y: gy };
            break;
          }
        }
      }
    }
    if (openSlot) {
      chosenX = openSlot.x;
      chosenY = openSlot.y;
    } else {
      const count = circuit.components.length;
      chosenX = Math.max(10, Math.min(670 - def.width, 40 + (count % 4) * 120));
      chosenY = Math.max(10, Math.min(470 - def.height, 20 + Math.floor(count / 4) * 90));
    }
    const newComp: CircuitComponent = {
      id: `comp-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind,
      label: generateComponentLabel(kind, circuit.components),
      x: snapToGrid(chosenX, snapEnabled),
      y: snapToGrid(chosenY, snapEnabled),
    };
    onChangeCircuit({
      ...circuit,
      components: [...circuit.components, newComp],
    });
    setSelectedComponentId(newComp.id);
    setSelectedWireId(null);
    setTool('select');
    onNotify(`Added ${def.name} (${newComp.label}) to the canvas.`, 'action');
  };

  const handleDeleteSelected = () => {
    if (selectedWireId) {
      onChangeCircuit({
        ...circuit,
        wires: circuit.wires.filter((w) => w.id !== selectedWireId),
      });
      setSelectedWireId(null);
      onNotify('Removed selected wire.', 'action');
      return;
    }
    if (selectedComponentId) {
      const target = circuit.components.find((c) => c.id === selectedComponentId);
      const next = removeComponentAndWires(circuit.components, circuit.wires, selectedComponentId);
      onChangeCircuit(next);
      setSelectedComponentId(null);
      onNotify(`Removed ${target?.label ?? 'component'} and any connected wires.`, 'action');
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      if (e.key === 'Escape') {
        setWireStart(null);
        setSelectedComponentId(null);
        setSelectedWireId(null);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedComponentId || selectedWireId)) {
        handleDeleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (wireStart) {
      setCursorSvg(pt);
    }
    if (dragRef.current) {
      const { componentId, offsetX, offsetY } = dragRef.current;
      const nextX = Math.max(10, Math.min(540, snapToGrid(pt.x - offsetX, snapEnabled)));
      const nextY = Math.max(10, Math.min(360, snapToGrid(pt.y - offsetY, snapEnabled)));
      onChangeCircuit({
        ...circuit,
        components: circuit.components.map((comp) =>
          comp.id === componentId ? { ...comp, x: nextX, y: nextY } : comp
        ),
      });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleComponentPointerDown = (e: React.PointerEvent<SVGGElement>, comp: CircuitComponent) => {
    e.stopPropagation();
    if (tool === 'wire') return;
    setSelectedComponentId(comp.id);
    setSelectedWireId(null);
    const pt = toSvgCoords(e.clientX, e.clientY);
    dragRef.current = {
      componentId: comp.id,
      offsetX: pt.x - comp.x,
      offsetY: pt.y - comp.y,
    };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  };

  const triggerPinConnection = (comp: CircuitComponent, pinId: string) => {
    const pos = getAbsolutePinPosition(comp, pinId);
    if (!pos) return;

    // Clicking a pin automatically initiates/completes wiring even in Select mode for intuitive UX
    if (!wireStart) {
      setWireStart({
        componentId: comp.id,
        pinId,
        x: pos.x,
        y: pos.y,
        label: `${comp.label}.${pos.label}`,
      });
      setCursorSvg({ x: pos.x, y: pos.y });
      setTool('wire');
      return;
    }

    const check = canAddWire(circuit.wires, wireStart.componentId, wireStart.pinId, comp.id, pinId);
    if (!check.ok) {
      onNotify(check.reason ?? 'Cannot connect those pins.', 'warning');
      setWireStart(null);
      return;
    }

    const newWire: WireConnection = {
      id: `wire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fromComponentId: wireStart.componentId,
      fromPinId: wireStart.pinId,
      toComponentId: comp.id,
      toPinId: pinId,
      color: wireColor,
    };
    onChangeCircuit({
      ...circuit,
      wires: [...circuit.wires, newWire],
    });
    setSelectedWireId(newWire.id);
    setSelectedComponentId(null);
    onNotify(`Connected ${wireStart.label} to ${comp.label}.${pos.label}.`, 'action');
    setWireStart(null);
  };

  const handlePinClick = (e: React.MouseEvent, comp: CircuitComponent, pinId: string) => {
    e.stopPropagation();
    triggerPinConnection(comp, pinId);
  };

  const handleMoveComponent = (compId: string, x: number, y: number) => {
    onChangeCircuit({
      ...circuit,
      components: circuit.components.map((comp) =>
        comp.id === compId ? { ...comp, x, y } : comp
      ),
    });
  };

  const handleClearCanvas = () => {
    onChangeCircuit({ components: [], wires: [] });
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setWireStart(null);
    onNotify('Cleared circuit canvas.', 'warning');
  };

  const handleResetStarter = () => {
    onChangeCircuit(createStarterCircuit(boardId, 'led-blink'));
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setWireStart(null);
    onNotify('Reset canvas to default starter layout.', 'info');
  };

  const compMap = new Map(circuit.components.map((c) => [c.id, c]));

  return (
    <section
      className="flex h-full min-h-0 flex-col bg-[#0b0f15]"
      aria-label="Visual circuit wiring workspace"
    >
      {/* Toolbar */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-[#273242] bg-[#131922] px-3">
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            className="flex items-center rounded border border-[#273242] bg-[#0d1117] p-0.5"
            role="group"
            aria-label="Circuit view mode"
          >
            <button
              type="button"
              data-testid="view-mode-3d"
              onClick={() => setViewMode('3d')}
              className={`inline-flex h-6 items-center gap-1 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === '3d' ? 'bg-cyan-400/20 text-cyan-200' : 'text-[#93a1b5] hover:text-white'
              }`}
              aria-pressed={viewMode === '3d'}
            >
              <Box className="h-3 w-3" aria-hidden="true" />
              <span>3D</span>
            </button>
            <button
              type="button"
              data-testid="view-mode-2d"
              onClick={() => setViewMode('2d')}
              className={`inline-flex h-6 items-center gap-1 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === '2d' ? 'bg-[#1f2937] text-white' : 'text-[#93a1b5] hover:text-white'
              }`}
              aria-pressed={viewMode === '2d'}
            >
              <Layers className="h-3 w-3" aria-hidden="true" />
              <span>2D</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLibrary((prev) => !prev)}
            className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showLibrary
                ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                : 'border-[#273242] bg-[#18202c] text-[#cbd5e1] hover:text-white'
            }`}
            aria-expanded={showLibrary}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Parts</span>
          </button>

          <div className="flex items-center rounded border border-[#273242] bg-[#0d1117] p-0.5">
            <button
              type="button"
              onClick={() => {
                setTool('select');
                setWireStart(null);
              }}
              className={`inline-flex h-6 items-center gap-1 rounded px-2 text-xs transition-colors whitespace-nowrap shrink-0 ${
                tool === 'select' ? 'bg-[#1f2937] text-white' : 'text-[#93a1b5] hover:text-white'
              }`}
              aria-pressed={tool === 'select'}
            >
              <MousePointer2 className="h-3 w-3" aria-hidden="true" />
              <span>Move</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('wire')}
              className={`inline-flex h-6 items-center gap-1 rounded px-2 text-xs transition-colors whitespace-nowrap shrink-0 ${
                tool === 'wire' ? 'bg-cyan-400/20 text-cyan-200' : 'text-[#93a1b5] hover:text-white'
              }`}
              aria-pressed={tool === 'wire'}
            >
              <Cable className="h-3 w-3" aria-hidden="true" />
              <span>Wire</span>
            </button>
          </div>

          <label htmlFor="wire-color-select" className="sr-only">
            Wire color
          </label>
          <select
            id="wire-color-select"
            value={wireColor}
            onChange={(e) => setWireColor(e.target.value)}
            className="h-7 max-w-[96px] rounded border border-[#273242] bg-[#0d1117] px-1.5 text-xs text-[#cbd5e1] focus:border-cyan-400 focus:outline-none sm:max-w-[120px] sm:px-2"
          >
            {WIRE_COLORS.map((c) => (
              <option key={c.id} value={c.hex}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            data-testid="circuit-live-toggle"
            onClick={() => setLivePreview((prev) => !prev)}
            className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              livePreview
                ? 'border-emerald-400/50 bg-emerald-400/12 text-emerald-200 hover:border-emerald-300'
                : 'border-[#273242] bg-[#18202c] text-[#93a1b5] hover:text-white'
            }`}
            title={
              livePreview
                ? `Pause live LED output (${codeHints.blinkIntervalMs}ms blink)`
                : 'Run live LED output preview'
            }
            aria-pressed={livePreview}
          >
            {livePreview ? (
              <Pause className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Play className="h-3 w-3" aria-hidden="true" />
            )}
            <span
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                livePreview && simLedLit ? 'bg-emerald-300' : 'bg-[#475569]'
              }`}
              aria-hidden="true"
            />
            <span>{livePreview ? 'Live' : 'Paused'}</span>
          </button>

          {(selectedComponentId || selectedWireId) && (
            <button
              type="button"
              onClick={handleDeleteSelected}
              className="inline-flex h-7 items-center gap-1 rounded border border-red-500/40 bg-red-950/30 px-2 text-xs text-red-200 transition-colors hover:border-red-400 whitespace-nowrap shrink-0"
              aria-label="Remove selected item"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={handleResetStarter}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#273242] bg-[#18202c] text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white shrink-0"
            title="Reset to starter layout"
            aria-label="Reset circuit layout"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleClearCanvas}
            className="inline-flex h-7 items-center rounded border border-[#273242] bg-[#18202c] px-2 text-xs text-[#93a1b5] transition-colors hover:border-red-400/60 hover:text-red-200 whitespace-nowrap shrink-0"
          >
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Main canvas area with floating Parts library drawer */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {showLibrary && (
          <div className="absolute bottom-3 left-3 top-3 z-20 flex w-60 flex-col overflow-hidden rounded-lg border border-[#2d3b4f] bg-[#111720]/96 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#1e2734] px-2.5 py-2">
              <span className="text-xs font-semibold text-white">Component Library</span>
              <button
                type="button"
                onClick={() => setShowLibrary(false)}
                className="rounded p-1 text-[#93a1b5] hover:bg-[#1f2937] hover:text-white"
                aria-label="Close component library"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="border-b border-[#1e2734] p-2 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-[#68778c]" aria-hidden="true" />
                <input
                  type="search"
                  value={libraryQuery}
                  onChange={(e) => setLibraryQuery(e.target.value)}
                  placeholder="Search parts..."
                  aria-label="Search component library"
                  className="w-full rounded border border-[#273242] bg-[#0d1117] py-1 pl-7 pr-2 text-xs text-[#e6edf3] placeholder-[#58677a] focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded px-1.5 py-0.5 text-[11px] transition-colors ${
                      selectedCategory === cat
                        ? 'bg-cyan-400/18 text-cyan-200'
                        : 'text-[#93a1b5] hover:bg-[#1a2330] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
              {filteredComponents.length === 0 ? (
                <p className="p-2 text-xs text-[#68778c]">No matching components.</p>
              ) : (
                <ul className="space-y-1">
                  {filteredComponents.map((def) => (
                    <li key={def.kind}>
                      <button
                        type="button"
                        onClick={() => handleAddComponent(def.kind)}
                        className="flex w-full items-start justify-between gap-2 rounded border border-transparent px-2 py-1.5 text-left transition-colors hover:border-[#273242] hover:bg-[#18202c]"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-[#e6edf3]">{def.name}</div>
                          <div className="text-[10px] text-[#7f90a6]">{def.category} · {def.pins.length} pins</div>
                        </div>
                        <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Interactive SVG Canvas */}
        <div className="circuit-grid-bg relative min-h-[260px] flex-1 overflow-hidden">
          {wireStart && (
            <div className="absolute right-3 top-3 z-10 flex items-center gap-2 rounded border border-cyan-400/50 bg-[#0f1722]/95 px-2.5 py-1 text-xs text-cyan-200">
              <span>From {wireStart.label} — click target pin</span>
              <button
                type="button"
                onClick={() => setWireStart(null)}
                aria-label="Cancel wiring"
                className="text-[#93a1b5] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {circuit.components.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
              <p className="text-sm font-medium text-[#cbd5e1]">Circuit canvas is empty</p>
              <p className="max-w-sm text-xs text-[#7f90a6]">
                Click Parts to add components, drag to arrange, and click pin dots to draw wires.
              </p>
              <button
                type="button"
                onClick={handleResetStarter}
                className="mt-1 rounded border border-cyan-400/60 bg-cyan-400/12 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20"
              >
                Load Starter Layout
              </button>
            </div>
          ) : viewMode === '3d' ? (
            <CircuitViewport3D
              circuit={circuit}
              snapEnabled={snapEnabled}
              tool={tool}
              wireColor={wireColor}
              wireStart={wireStart}
              selectedComponentId={selectedComponentId}
              selectedWireId={selectedWireId}
              onSelectComponent={(id) => {
                setSelectedComponentId(id);
                setSelectedWireId(null);
              }}
              onSelectWire={(id) => {
                setSelectedWireId(id);
                setSelectedComponentId(null);
              }}
              onPinClick={triggerPinConnection}
              onMoveComponent={handleMoveComponent}
              onClearSelection={() => {
                setSelectedComponentId(null);
                setSelectedWireId(null);
                if (wireStart) setWireStart(null);
              }}
              simLedLit={simLedLit}
              livePreview={livePreview}
            />
          ) : (
            <svg
              ref={svgRef}
              data-testid="circuit-canvas"
              data-component-count={circuit.components.length}
              data-wire-count={circuit.wires.length}
              viewBox="0 0 680 480"
              preserveAspectRatio="xMidYMid meet"
              className={`h-full w-full select-none ${tool === 'wire' ? 'cursor-crosshair' : 'cursor-default'}`}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onClick={() => {
                setSelectedComponentId(null);
                setSelectedWireId(null);
                if (wireStart) setWireStart(null);
              }}
            >
              {/* Wires */}
              <g>
                {circuit.wires.map((wire) => {
                  const fromComp = compMap.get(wire.fromComponentId);
                  const toComp = compMap.get(wire.toComponentId);
                  if (!fromComp || !toComp) return null;
                  const p1 = getAbsolutePinPosition(fromComp, wire.fromPinId);
                  const p2 = getAbsolutePinPosition(toComp, wire.toPinId);
                  if (!p1 || !p2) return null;
                  const d = computeWirePath(p1.x, p1.y, p2.x, p2.y);
                  const isSelected = wire.id === selectedWireId;
                  return (
                    <g key={wire.id}>
                      {/* Wider invisible hit target */}
                      <path
                        d={d}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={14}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedWireId(wire.id);
                          setSelectedComponentId(null);
                        }}
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke={isSelected ? '#ffffff' : wire.color}
                        strokeWidth={isSelected ? 3.5 : 2.5}
                        strokeLinecap="round"
                        pointerEvents="none"
                        opacity={0.95}
                      />
                    </g>
                  );
                })}

                {/* Active wire preview */}
                {wireStart && cursorSvg && (
                  <path
                    d={computeWirePath(wireStart.x, wireStart.y, cursorSvg.x, cursorSvg.y)}
                    fill="none"
                    stroke={wireColor}
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    pointerEvents="none"
                  />
                )}
              </g>

              {/* Components */}
              <g>
                {circuit.components.map((comp) => {
                  const def = COMPONENT_MAP[comp.kind];
                  if (!def) return null;
                  const isSelected = comp.id === selectedComponentId;
                  return (
                    <g
                      key={comp.id}
                      transform={`translate(${comp.x}, ${comp.y})`}
                      onPointerDown={(e) => handleComponentPointerDown(e, comp)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedComponentId(comp.id);
                        setSelectedWireId(null);
                      }}
                      className={tool === 'select' ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
                    >
                      {isSelected && (
                        <rect
                          x={-5}
                          y={-5}
                          width={def.width + 10}
                          height={def.height + 10}
                          rx={10}
                          fill="none"
                          stroke="#22d3ee"
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                        />
                      )}

                      <CircuitComponentArtwork
                        kind={comp.kind}
                        width={def.width}
                        height={def.height}
                        label={comp.label}
                        ledLit={simLedLit}
                      />

                      {/* Interactive Pins */}
                      {def.pins.map((pin) => {
                        const isPending =
                          wireStart?.componentId === comp.id && wireStart?.pinId === pin.id;
                        const labelAnchor =
                          pin.side === 'left'
                            ? { x: pin.x + 10, y: pin.y + 3.5, anchor: 'start' as const }
                            : pin.side === 'right'
                              ? { x: pin.x - 10, y: pin.y + 3.5, anchor: 'end' as const }
                              : pin.side === 'top'
                                ? { x: pin.x, y: pin.y + 15, anchor: 'middle' as const }
                                : { x: pin.x, y: pin.y - 10, anchor: 'middle' as const };

                        const pinColor =
                          pin.role === 'power'
                            ? '#f87171'
                            : pin.role === 'ground'
                              ? '#94a3b8'
                              : pin.role === 'analog'
                                ? '#fbbf24'
                                : '#22d3ee';

                        return (
                          <g
                            key={pin.id}
                            className="cursor-crosshair"
                            onClick={(e) => handlePinClick(e, comp, pin.id)}
                            onPointerDown={(e) => e.stopPropagation()}
                          >
                            <circle cx={pin.x} cy={pin.y} r={10} fill="transparent" />
                            <circle
                              cx={pin.x}
                              cy={pin.y}
                              r={isPending ? 6.5 : 4.5}
                              fill={isPending ? '#ffffff' : '#0d1117'}
                              stroke={pinColor}
                              strokeWidth={2}
                            />
                            <text
                              x={labelAnchor.x}
                              y={labelAnchor.y}
                              textAnchor={labelAnchor.anchor}
                              fill="#cbd5e1"
                              fontSize="8.5"
                              fontFamily="JetBrains Mono, monospace"
                              pointerEvents="none"
                            >
                              {pin.label}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </g>
            </svg>
          )}
        </div>
      </div>

      {/* Honest footer note */}
      <div className="flex h-7 shrink-0 items-center justify-between gap-2 border-t border-[#1e2734] bg-[#0f141c] px-3 text-[11px] text-[#7f90a6]">
        <span className="truncate">
          {livePreview
            ? `Live logic preview (${codeHints.blinkIntervalMs}ms blink · ${simLedLit ? 'LED ON' : 'LED DIM'}) — not SPICE.`
            : 'Live output paused — visual wiring workbench (not SPICE).'}
        </span>
        <span className="shrink-0 font-mono tabular-nums text-[#93a1b5]">
          {circuit.components.length}p · {circuit.wires.length}w
        </span>
      </div>
    </section>
  );
}
