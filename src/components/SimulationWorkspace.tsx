import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Cpu,
  Info,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { BOARDS } from '../data/boards';
import {
  analyzeCircuitConnections,
  createInitialSimulationState,
  getBoardSimConfig,
  parseCodeSimulationHints,
  stepSimulation,
  type SimSpeed,
  type SimulationState,
  type WaveformSample,
} from '../lib/circuitSimulator';
import type { CircuitProject, ProjectFile } from '../types';

interface SimulationWorkspaceProps {
  project: CircuitProject;
  activeFile: ProjectFile | null;
  onSwitchToCircuit: () => void;
}

const SPEED_OPTIONS: SimSpeed[] = [0.5, 1, 2, 4];

const SEVEN_SEG_MAP: Record<number, string[]> = {
  0: ['a', 'b', 'c', 'd', 'e', 'f'],
  1: ['b', 'c'],
  2: ['a', 'b', 'g', 'e', 'd'],
  3: ['a', 'b', 'g', 'c', 'd'],
  4: ['f', 'g', 'b', 'c'],
  5: ['a', 'f', 'g', 'c', 'd'],
  6: ['a', 'f', 'e', 'd', 'c', 'g'],
  7: ['a', 'b', 'c'],
  8: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  9: ['a', 'b', 'c', 'd', 'f', 'g'],
};

function SevenSegmentSvg({ digit }: { digit: number }) {
  const active = new Set(SEVEN_SEG_MAP[digit % 10] ?? SEVEN_SEG_MAP[0]);
  const fill = (seg: string) => (active.has(seg) ? '#ff4d4f' : '#2a1618');
  return (
    <svg viewBox="0 0 60 96" className="h-20 w-12" aria-label={`7-segment display showing ${digit}`}>
      <rect x="0" y="0" width="60" height="96" rx="6" fill="#0d0a0b" stroke="#2c3747" strokeWidth="1.5" />
      <polygon points="14,10 46,10 42,16 18,16" fill={fill('a')} />
      <polygon points="48,13 52,17 49,44 44,41 46,18" fill={fill('b')} />
      <polygon points="44,53 49,50 47,79 42,83 41,58" fill={fill('c')} />
      <polygon points="10,85 40,85 37,79 14,79" fill={fill('d')} />
      <polygon points="8,53 14,56 12,79 6,83 6,56" fill={fill('e')} />
      <polygon points="11,13 17,17 15,41 9,44 9,17" fill={fill('f')} />
      <polygon points="13,47 17,43 42,43 45,47 41,51 16,51" fill={fill('g')} />
      <circle cx="51" cy="83" r="3" fill={digit % 2 === 0 ? '#ff4d4f' : '#2a1618'} />
    </svg>
  );
}

function buildStepPath(samples: WaveformSample[], getter: (s: WaveformSample) => number, yTop: number, height: number, width: number): string {
  if (samples.length === 0) return '';
  if (samples.length === 1) {
    const y = yTop + height * (1 - getter(samples[0]));
    return `M 0 ${y.toFixed(1)} L ${width} ${y.toFixed(1)}`;
  }
  const dx = width / (samples.length - 1);
  let d = '';
  for (let i = 0; i < samples.length; i += 1) {
    const x = i * dx;
    const y = yTop + height * (1 - getter(samples[i]));
    if (i === 0) {
      d += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
    } else {
      const prevY = yTop + height * (1 - getter(samples[i - 1]));
      d += ` L ${x.toFixed(1)} ${prevY.toFixed(1)} L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return d;
}

function buildAnalogPath(samples: WaveformSample[], getter: (s: WaveformSample) => number, yTop: number, height: number, width: number): string {
  if (samples.length === 0) return '';
  if (samples.length === 1) {
    const y = yTop + height * (1 - getter(samples[0]));
    return `M 0 ${y.toFixed(1)} L ${width} ${y.toFixed(1)}`;
  }
  const dx = width / (samples.length - 1);
  return samples
    .map((s, i) => {
      const x = i * dx;
      const y = yTop + height * (1 - getter(s));
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

function getLedHex(kind: string): string {
  if (kind === 'led-cyan') return '#22d3ee';
  if (kind === 'led-green') return '#34d399';
  if (kind === 'led-yellow') return '#fbbf24';
  return '#f87171';
}

export function SimulationWorkspace({
  project,
  activeFile,
  onSwitchToCircuit,
}: SimulationWorkspaceProps) {
  const code = activeFile?.content ?? '';
  const boardSpec = BOARDS[project.boardId];
  const simConfig = useMemo(() => getBoardSimConfig(project.boardId), [project.boardId]);
  const codeHints = useMemo(
    () => parseCodeSimulationHints(code, project.boardId),
    [code, project.boardId]
  );
  const analysis = useMemo(
    () => analyzeCircuitConnections(project.circuit, project.boardId),
    [project.circuit, project.boardId]
  );

  const [sim, setSim] = useState<SimulationState>(() =>
    createInitialSimulationState(project.circuit, project.boardId, code)
  );
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [copiedLog, setCopiedLog] = useState(false);
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastBeepRef = useRef<number>(0);

  // Re-sync initial state when switching to a different project or board
  const projectKey = `${project.id}:${project.boardId}`;
  const prevProjectKeyRef = useRef(projectKey);
  useEffect(() => {
    if (prevProjectKeyRef.current !== projectKey) {
      prevProjectKeyRef.current = projectKey;
      setSim(createInitialSimulationState(project.circuit, project.boardId, code));
    }
  }, [projectKey, project.circuit, project.boardId, code]);

  // Fixed-rate educational simulation loop
  useEffect(() => {
    if (!sim.running) return;
    const intervalId = window.setInterval(() => {
      setSim((prev) =>
        stepSimulation(prev, 100, project.circuit, project.boardId, code)
      );
    }, 100);
    return () => window.clearInterval(intervalId);
  }, [sim.running, project.circuit, project.boardId, code]);

  // Optional Web Audio beep for piezo buzzer (muted by default)
  useEffect(() => {
    if (!soundEnabled || !sim.running || !sim.outputs.buzzerActive) return;
    const now = Date.now();
    if (now - lastBeepRef.current < 320) return;
    lastBeepRef.current = now;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = sim.outputs.buzzerFreqHz;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch {
      // Ignore blocked audio contexts cleanly
    }
  }, [soundEnabled, sim.running, sim.outputs.buzzerActive, sim.outputs.buzzerFreqHz]);

  // Keep serial console scrolled to bottom
  useEffect(() => {
    const el = logContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [sim.logs.length]);

  const handleStep = useCallback(() => {
    setSim((prev) => {
      const next = stepSimulation(
        { ...prev, running: false },
        100,
        project.circuit,
        project.boardId,
        code
      );
      return next;
    });
  }, [project.circuit, project.boardId, code]);

  const handleReset = useCallback(() => {
    setSim(createInitialSimulationState(project.circuit, project.boardId, code));
  }, [project.circuit, project.boardId, code]);

  const updateInputs = useCallback(
    (updater: (prev: SimulationState['inputs']) => SimulationState['inputs'], logText?: string) => {
      setSim((prev) => {
        const nextInputs = updater(prev.inputs);
        const withInputs: SimulationState = {
          ...prev,
          inputs: nextInputs,
          logs: logText
            ? [
                ...prev.logs.slice(-59),
                {
                  id: `ui-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  tMs: prev.elapsedMs,
                  level: 'signal',
                  text: logText,
                },
              ]
            : prev.logs,
        };
        return stepSimulation(withInputs, 0, project.circuit, project.boardId, code);
      });
    },
    [project.circuit, project.boardId, code]
  );

  const handleToggleManualPin = useCallback(
    (pinId: string) => {
      setSim((prev) => {
        const currHigh = prev.pinStates[pinId]?.high ?? false;
        const nextState: SimulationState = {
          ...prev,
          mode: 'manual',
          manualPins: {
            ...prev.manualPins,
            [pinId]: !currHigh,
          },
          logs: [
            ...prev.logs.slice(-59),
            {
              id: `pin-${Date.now()}-${pinId}`,
              tMs: prev.elapsedMs,
              level: 'signal',
              text: `Manual override: ${pinId} -> ${!currHigh ? 'HIGH' : 'LOW'}`,
            },
          ],
        };
        return stepSimulation(nextState, 0, project.circuit, project.boardId, code);
      });
    },
    [project.circuit, project.boardId, code]
  );

  const handleCopyLogs = useCallback(async () => {
    const text = sim.logs
      .map((l) => `[${(l.tMs / 1000).toFixed(2)}s] ${l.text}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLog(true);
      window.setTimeout(() => setCopiedLog(false), 1400);
    } catch {
      // Clipboard optional in restricted iframe
    }
  }, [sim.logs]);

  // Inventory of circuit components for dynamic UI binding
  const canvasLeds = useMemo(
    () =>
      project.circuit.components.filter(
        (c) =>
          c.kind === 'led-red' ||
          c.kind === 'led-cyan' ||
          c.kind === 'led-green' ||
          c.kind === 'led-yellow'
      ),
    [project.circuit.components]
  );
  const canvasButtons = useMemo(
    () => project.circuit.components.filter((c) => c.kind === 'push-button'),
    [project.circuit.components]
  );
  const canvasSwitches = useMemo(
    () => project.circuit.components.filter((c) => c.kind === 'toggle-switch'),
    [project.circuit.components]
  );
  const canvasPots = useMemo(
    () => project.circuit.components.filter((c) => c.kind === 'potentiometer'),
    [project.circuit.components]
  );
  const hasDht = project.circuit.components.some((c) => c.kind === 'dht22');
  const hasUltrasonic = project.circuit.components.some((c) => c.kind === 'hc-sr04');
  const hasLdr = project.circuit.components.some((c) => c.kind === 'ldr');
  const hasPir = project.circuit.components.some((c) => c.kind === 'pir-sensor');
  const hasSoil = project.circuit.components.some((c) => c.kind === 'soil-sensor');
  const hasJoystick = project.circuit.components.some((c) => c.kind === 'joystick');
  const hasKeypad = project.circuit.components.some((c) => c.kind === 'keypad-4x4');
  const hasOled = project.circuit.components.some((c) => c.kind === 'oled-display');
  const hasLcd = project.circuit.components.some((c) => c.kind === 'lcd-16x2');
  const hasSevenSeg = project.circuit.components.some((c) => c.kind === 'seven-segment');
  const hasServo = project.circuit.components.some((c) => c.kind === 'servo');
  const hasMotor = project.circuit.components.some(
    (c) => c.kind === 'dc-motor' || c.kind === 'stepper-motor'
  );
  const hasRelay = project.circuit.components.some((c) => c.kind === 'relay-module');
  const hasRgbLed = project.circuit.components.some((c) => c.kind === 'rgb-led');
  const hasBuzzer = project.circuit.components.some((c) => c.kind === 'buzzer');

  const waveWidth = 560;
  const outPath = buildStepPath(sim.waveforms, (s) => s.out, 16, 30, waveWidth);
  const btnPath = buildStepPath(sim.waveforms, (s) => s.btn, 62, 26, waveWidth);
  const analogPath = buildAnalogPath(sim.waveforms, (s) => s.analog, 104, 34, waveWidth);
  const pwmPath = buildAnalogPath(sim.waveforms, (s) => s.pwm, 152, 28, waveWidth);

  return (
    <section
      data-testid="simulation-workspace"
      className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#0b0f14] text-[#e2e8f0]"
      aria-label="Interactive logic simulation workspace"
    >
      {/* Top Simulation Control Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#273242] bg-[#131922] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="sim-run-toggle"
            onClick={() => setSim((prev) => ({ ...prev, running: !prev.running }))}
            className={`inline-flex h-8 items-center gap-1.5 rounded px-3 text-xs font-semibold transition-colors ${
              sim.running
                ? 'bg-amber-400/90 text-[#0b0f14] hover:bg-amber-300'
                : 'bg-cyan-400 text-[#06131a] hover:bg-cyan-300'
            }`}
          >
            {sim.running ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
            {sim.running ? 'Pause' : 'Run'}
          </button>

          <button
            type="button"
            data-testid="sim-step-btn"
            onClick={handleStep}
            className="inline-flex h-8 items-center gap-1 rounded border border-[#273242] bg-[#0d1117] px-2.5 text-xs text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white"
            title="Advance clock by 100ms"
          >
            <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
            Step
          </button>

          <button
            type="button"
            data-testid="sim-reset-btn"
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1 rounded border border-[#273242] bg-[#0d1117] px-2.5 text-xs text-[#cbd5e1] transition-colors hover:border-cyan-400/60 hover:text-white"
            title="Reset simulation clock and logs"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>

          <div className="mx-1 h-5 w-px bg-[#273242]" aria-hidden="true" />

          <div className="flex items-center rounded border border-[#273242] bg-[#0d1117] p-0.5" role="group" aria-label="Simulation speed">
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setSim((prev) => ({ ...prev, speed: spd }))}
                className={`rounded px-2 py-1 font-mono text-[11px] transition-colors ${
                  sim.speed === spd
                    ? 'bg-[#1f2937] text-cyan-300'
                    : 'text-[#93a1b5] hover:text-white'
                }`}
              >
                {spd}×
              </button>
            ))}
          </div>

          <span
            data-testid="sim-clock"
            className="ml-1 rounded border border-[#273242] bg-[#0d1117] px-2.5 py-1 font-mono text-xs tabular-nums text-cyan-300"
          >
            {(sim.elapsedMs / 1000).toFixed(1)}s
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded border border-[#273242] bg-[#0d1117] p-0.5" role="group" aria-label="Drive mode">
            <button
              type="button"
              onClick={() => setSim((prev) => ({ ...prev, mode: 'auto' }))}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                sim.mode === 'auto' ? 'bg-[#1f2937] text-cyan-300' : 'text-[#93a1b5] hover:text-white'
              }`}
            >
              Auto Logic
            </button>
            <button
              type="button"
              onClick={() => setSim((prev) => ({ ...prev, mode: 'manual' }))}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                sim.mode === 'manual' ? 'bg-[#1f2937] text-amber-300' : 'text-[#93a1b5] hover:text-white'
              }`}
            >
              Manual Pins
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-[11px] transition-colors ${
              soundEnabled
                ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-300'
                : 'border-[#273242] bg-[#0d1117] text-[#93a1b5] hover:text-white'
            }`}
            title={soundEnabled ? 'Mute simulated buzzer audio' : 'Enable simulated buzzer audio'}
            aria-label={soundEnabled ? 'Mute buzzer sound' : 'Enable buzzer sound'}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>

          <span className="hidden items-center gap-1 rounded border border-[#2d3a4b] bg-[#17202c] px-2 py-1 text-[10px] font-medium tracking-wide text-[#9fb2c8] sm:inline-flex">
            <Info className="h-3 w-3 text-cyan-400" aria-hidden="true" />
            Educational Logic Preview (not SPICE)
          </span>
        </div>
      </div>

      {/* Main Responsive Workbench Body */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 md:grid-cols-[276px_minmax(0,1fr)]">
        {/* LEFT RAIL: Inputs, Pin Inspector, Wiring Checks */}
        <div className="flex min-w-0 flex-col gap-3">
          {/* Interactive Inputs Card */}
          <div className="rounded-lg border border-[#273242] bg-[#131922] p-3">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#cbd5e1] whitespace-nowrap">
                Interactive Inputs
              </h3>
              <span className="truncate font-mono text-[10px] text-[#7c8da5]">
                {boardSpec.shortName.split(' ')[0]} · {simConfig.logicVoltage.toFixed(1)}V
              </span>
            </div>

            <div className="space-y-2.5">
              {/* Push Buttons */}
              {(canvasButtons.length > 0 ? canvasButtons : [{ id: '__virtual_btn__', label: 'SW1 (Virtual)' }]).map((btn) => {
                const pressed = Boolean(sim.inputs.buttonPressed[btn.id]);
                return (
                  <div key={btn.id} className="flex items-center justify-between gap-2 rounded border border-[#222d3d] bg-[#0d1117] px-2.5 py-2">
                    <span className="truncate text-xs text-[#cbd5e1]">{btn.label} Button</span>
                    <button
                      type="button"
                      onPointerDown={() =>
                        updateInputs(
                          (inp) => ({ ...inp, buttonPressed: { ...inp.buttonPressed, [btn.id]: true } }),
                          `${btn.label} pressed (LOW/ACTIVE)`
                        )
                      }
                      onPointerUp={() =>
                        updateInputs(
                          (inp) => ({ ...inp, buttonPressed: { ...inp.buttonPressed, [btn.id]: false } }),
                          `${btn.label} released`
                        )
                      }
                      onPointerLeave={() => {
                        if (pressed) {
                          updateInputs((inp) => ({
                            ...inp,
                            buttonPressed: { ...inp.buttonPressed, [btn.id]: false },
                          }));
                        }
                      }}
                      onClick={() => {
                        if (!pressed) {
                          setSim((prev) => ({ ...prev, buttonToggleLatch: !prev.buttonToggleLatch }));
                        }
                      }}
                      className={`shrink-0 rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                        pressed
                          ? 'bg-emerald-400 text-[#052e16]'
                          : 'border border-[#334155] bg-[#18202c] text-[#e2e8f0] hover:border-cyan-400/60'
                      }`}
                    >
                      {pressed ? 'PRESSED' : 'Press'}
                    </button>
                  </div>
                );
              })}

              {/* Slide Switches */}
              {canvasSwitches.map((sw) => {
                const on = Boolean(sim.inputs.switchOn[sw.id]);
                return (
                  <div key={sw.id} className="flex items-center justify-between rounded border border-[#222d3d] bg-[#0d1117] px-2.5 py-2">
                    <span className="truncate text-xs text-[#cbd5e1]">{sw.label} Switch</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateInputs(
                          (inp) => ({ ...inp, switchOn: { ...inp.switchOn, [sw.id]: !on } }),
                          `${sw.label} switched ${!on ? 'ON' : 'OFF'}`
                        )
                      }
                      className={`shrink-0 rounded px-3 py-1 font-mono text-xs font-semibold transition-colors ${
                        on ? 'bg-cyan-400 text-[#06131a]' : 'border border-[#334155] bg-[#18202c] text-[#93a1b5]'
                      }`}
                    >
                      {on ? 'ON' : 'OFF'}
                    </button>
                  </div>
                );
              })}

              {/* Potentiometer / Analog Input */}
              {(canvasPots.length > 0 ? canvasPots : [{ id: '__virtual_pot__', label: 'POT1' }]).map((pot) => {
                const val = sim.inputs.potValue[pot.id] ?? 0.52;
                const pct = Math.round(val * 100);
                return (
                  <label key={pot.id} className="block rounded border border-[#222d3d] bg-[#0d1117] px-2.5 py-2">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#cbd5e1] whitespace-nowrap">{pot.label} Analog</span>
                      <span className="font-mono text-[11px] tabular-nums text-amber-300 whitespace-nowrap">
                        {pct}% · {(val * simConfig.logicVoltage).toFixed(2)}V
                        {simConfig.adcMax ? ` · ${Math.round(val * simConfig.adcMax)}` : ''}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={pct}
                      onChange={(e) => {
                        const norm = Number(e.target.value) / 100;
                        updateInputs((inp) => ({
                          ...inp,
                          potValue: { ...inp.potValue, [pot.id]: norm },
                        }));
                      }}
                      className="h-1.5 w-full cursor-pointer accent-amber-400"
                    />
                  </label>
                );
              })}

              {/* Sensor sliders when present on canvas */}
              {hasDht && (
                <div className="space-y-2 rounded border border-[#222d3d] bg-[#0d1117] px-2.5 py-2">
                  <label className="block text-xs">
                    <div className="mb-1 flex justify-between">
                      <span className="text-[#cbd5e1]">DHT22 Temp</span>
                      <span className="font-mono text-cyan-300">{sim.inputs.temperatureC.toFixed(1)}°C</span>
                    </div>
                    <input
                      type="range"
                      min={-10}
                      max={50}
                      step={0.5}
                      value={sim.inputs.temperatureC}
                      onChange={(e) =>
                        updateInputs((inp) => ({ ...inp, temperatureC: Number(e.target.value) }))
                      }
                      className="h-1.5 w-full cursor-pointer accent-cyan-400"
                    />
                  </label>
                  <label className="block text-xs">
                    <div className="mb-1 flex justify-between">
                      <span className="text-[#cbd5e1]">DHT22 Humidity</span>
                      <span className="font-mono text-cyan-300">{Math.round(sim.inputs.humidityPct)}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={95}
                      value={sim.inputs.humidityPct}
                      onChange={(e) =>
                        updateInputs((inp) => ({ ...inp, humidityPct: Number(e.target.value) }))
                      }
                      className="h-1.5 w-full cursor-pointer accent-cyan-400"
                    />
                  </label>
                </div>
              )}

              {hasUltrasonic && (
                <label className="block rounded border border-[#222d3d] bg-[#0d1117] px-2.5 py-2 text-xs">
                  <div className="mb-1 flex justify-between">
                    <span className="text-[#cbd5e1]">HC-SR04 Distance</span>
                    <span className="font-mono text-cyan-300">{Math.round(sim.inputs.distanceCm)} cm</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={250}
                    value={sim.inputs.distanceCm}
                    onChange={(e) =>
                      updateInputs((inp) => ({ ...inp, distanceCm: Number(e.target.value) }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-cyan-400"
                  />
                </label>
              )}

              {hasLdr && (
                <label className="block rounded border border-[#222d3d] bg-[#0d1117] px-2.5 py-2 text-xs">
                  <div className="mb-1 flex justify-between">
                    <span className="text-[#cbd5e1]">LDR Light Level</span>
                    <span className="font-mono text-amber-300">{Math.round(sim.inputs.lightPct)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sim.inputs.lightPct}
                    onChange={(e) =>
                      updateInputs((inp) => ({ ...inp, lightPct: Number(e.target.value) }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-amber-400"
                  />
                </label>
              )}

              {hasSoil && (
                <label className="block rounded border border-[#222d3d] bg-[#0d1117] px-2.5 py-2 text-xs">
                  <div className="mb-1 flex justify-between">
                    <span className="text-[#cbd5e1]">Soil Moisture</span>
                    <span className="font-mono text-emerald-300">{Math.round(sim.inputs.soilMoisturePct)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sim.inputs.soilMoisturePct}
                    onChange={(e) =>
                      updateInputs((inp) => ({ ...inp, soilMoisturePct: Number(e.target.value) }))
                    }
                    className="h-1.5 w-full cursor-pointer accent-emerald-400"
                  />
                </label>
              )}

              {hasPir && (
                <div className="flex items-center justify-between rounded border border-[#222d3d] bg-[#0d1117] px-2.5 py-2">
                  <span className="text-xs text-[#cbd5e1]">PIR Motion Sensor</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateInputs(
                        (inp) => ({ ...inp, motionDetected: !inp.motionDetected }),
                        `PIR motion ${!sim.inputs.motionDetected ? 'DETECTED' : 'cleared'}`
                      )
                    }
                    className={`rounded px-2.5 py-1 text-xs font-semibold ${
                      sim.inputs.motionDetected
                        ? 'bg-amber-400 text-[#0b0f14]'
                        : 'border border-[#334155] bg-[#18202c] text-[#93a1b5]'
                    }`}
                  >
                    {sim.inputs.motionDetected ? 'MOTION' : 'Idle'}
                  </button>
                </div>
              )}

              {hasJoystick && (
                <div className="space-y-1.5 rounded border border-[#222d3d] bg-[#0d1117] px-2.5 py-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#cbd5e1]">Joystick XY</span>
                    <span className="font-mono text-cyan-300">
                      {Math.round(sim.inputs.joystickX * 100)} / {Math.round(sim.inputs.joystickY * 100)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      aria-label="Joystick X axis"
                      value={Math.round(sim.inputs.joystickX * 100)}
                      onChange={(e) =>
                        updateInputs((inp) => ({ ...inp, joystickX: Number(e.target.value) / 100 }))
                      }
                      className="h-1.5 flex-1 accent-cyan-400"
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      aria-label="Joystick Y axis"
                      value={Math.round(sim.inputs.joystickY * 100)}
                      onChange={(e) =>
                        updateInputs((inp) => ({ ...inp, joystickY: Number(e.target.value) / 100 }))
                      }
                      className="h-1.5 flex-1 accent-cyan-400"
                    />
                  </div>
                </div>
              )}

              {hasKeypad && (
                <div className="rounded border border-[#222d3d] bg-[#0d1117] p-2">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-[#cbd5e1]">4×4 Keypad</span>
                    <span className="font-mono text-cyan-300">Last: {sim.inputs.lastKeyPressed}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'].map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() =>
                          updateInputs(
                            (inp) => ({ ...inp, lastKeyPressed: k }),
                            `Keypad key pressed: '${k}'`
                          )
                        }
                        className="rounded border border-[#2b3749] bg-[#18202c] py-1 font-mono text-[11px] text-[#e2e8f0] hover:border-cyan-400/70 hover:text-cyan-300"
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* MCU Pin Inspector */}
          <div className="rounded-lg border border-[#273242] bg-[#131922] p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#cbd5e1]">
                <Cpu className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                Pin Inspector
              </h3>
              <span className="text-[10px] text-[#7c8da5]">Click to toggle</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.values(sim.pinStates).map((pin) => (
                <button
                  key={pin.pinId}
                  type="button"
                  onClick={() => {
                    if (pin.role !== 'ANALOG') handleToggleManualPin(pin.pinId);
                  }}
                  disabled={pin.role === 'ANALOG'}
                  className={`flex items-center justify-between rounded border px-2 py-1.5 text-left font-mono text-[11px] transition-colors ${
                    pin.role === 'ANALOG'
                      ? 'cursor-default border-[#273242] bg-[#0d1117] text-amber-300'
                      : pin.high
                      ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-200'
                      : 'border-[#273242] bg-[#0d1117] text-[#93a1b5] hover:border-[#3d4f68]'
                  }`}
                >
                  <span>{pin.label}</span>
                  <span>
                    {pin.role === 'ANALOG' ? `${pin.voltage.toFixed(1)}V` : pin.high ? 'HIGH' : 'LOW'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Rule-Based Wiring Checks */}
          <div className="rounded-lg border border-[#273242] bg-[#131922] p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#cbd5e1]">
                Wiring Checks
              </h3>
              <button
                type="button"
                onClick={onSwitchToCircuit}
                className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300"
              >
                <Wrench className="h-3 w-3" aria-hidden="true" />
                Edit Wiring
              </button>
            </div>
            <div className="space-y-2">
              {analysis.checks.map((chk) => (
                <div
                  key={chk.id}
                  className={`rounded border px-2.5 py-2 text-xs ${
                    chk.severity === 'warning'
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
                      : chk.severity === 'ok'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                      : 'border-[#273242] bg-[#0d1117] text-[#cbd5e1]'
                  }`}
                >
                  <div className="flex items-start gap-1.5">
                    {chk.severity === 'warning' ? (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                    ) : chk.severity === 'ok' ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
                    )}
                    <div>
                      <div className="font-medium leading-tight">{chk.title}</div>
                      <p className="mt-0.5 text-[11px] leading-snug opacity-85">{chk.detail}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MAIN RIGHT AREA: Live Output Bench + (Logic Analyzer | Serial Stream) */}
        <div className="flex min-w-0 flex-col gap-3">
          {/* Live Hardware Outputs Grid */}
          <div className="rounded-lg border border-[#273242] bg-[#131922] p-3">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#cbd5e1]">
                Live Output Bench
              </h3>
              <span className="font-mono text-[11px] text-[#8fa1b9]">
                {project.circuit.components.length} parts · {project.circuit.wires.length} wires · {analysis.netCount} nets
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {/* LEDs Card */}
              <div className="flex flex-col justify-between rounded border border-[#243041] bg-[#0d1117] p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <span className="truncate text-[11px] font-medium text-[#93a1b5]">LED Indicators</span>
                  <span className={`font-mono text-[11px] font-semibold ${sim.outputs.primaryOutHigh ? 'text-cyan-300' : 'text-[#64748b]'}`}>
                    {sim.outputs.primaryOutHigh ? 'ON' : 'OFF'}
                  </span>
                </div>
                <div className="flex min-h-[72px] flex-wrap items-center justify-center gap-3">
                  {(canvasLeds.length > 0
                    ? canvasLeds
                    : [{ id: '__virtual_led__', kind: 'led-red', label: 'LED1' }]
                  ).map((led) => {
                    const hex = getLedHex(led.kind);
                    const on = (sim.outputs.ledBrightness[led.id] ?? 0) > 0.5;
                    return (
                      <div key={led.id} className="flex flex-col items-center gap-1">
                        <div
                          className="h-10 w-10 rounded-full border transition-all duration-100"
                          style={{
                            backgroundColor: on ? hex : '#1c2431',
                            borderColor: on ? '#ffffff88' : '#334155',
                            boxShadow: on ? `0 0 20px ${hex}, inset 0 0 9px #ffffffaa` : 'none',
                          }}
                        />
                        <span className="font-mono text-[10px] text-[#93a1b5]">{led.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* OLED / LCD Live Screen Card */}
              <div className="flex flex-col justify-between rounded border border-[#243041] bg-[#0d1117] p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <span className="truncate text-[11px] font-medium text-[#93a1b5]">
                    {hasLcd && !hasOled ? '16×2 LCD' : 'OLED 128×64'}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[#64748b]">
                    {hasOled || hasLcd ? 'Linked' : 'Preview'}
                  </span>
                </div>
                <div
                  className={`flex min-h-[72px] flex-col justify-center rounded border px-2 py-1.5 font-mono text-[11px] leading-snug ${
                    hasLcd && !hasOled
                      ? 'border-lime-600/50 bg-[#1f3b14] text-[#bef264]'
                      : 'border-cyan-500/40 bg-[#050910] text-cyan-300'
                  }`}
                >
                  {sim.outputs.displayLines.slice(0, hasLcd && !hasOled ? 2 : 4).map((line, i) => (
                    <div key={i} className="truncate">
                      {line}
                    </div>
                  ))}
                </div>
              </div>

              {/* 7-Segment Display Card */}
              {(hasSevenSeg || (!hasOled && !hasLcd)) && (
                <div className="flex flex-col justify-between rounded border border-[#243041] bg-[#0d1117] p-2.5">
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-medium text-[#93a1b5]">7-Segment</span>
                    <span className="font-mono text-[11px] text-rose-400">#{sim.outputs.sevenSegmentDigit}</span>
                  </div>
                  <div className="flex items-center justify-center py-0.5">
                    <SevenSegmentSvg digit={sim.outputs.sevenSegmentDigit} />
                  </div>
                </div>
              )}

              {/* Servo Horn Card */}
              <div className="flex flex-col justify-between rounded border border-[#243041] bg-[#0d1117] p-2.5">
                <div className="mb-1 flex items-center justify-between gap-1">
                  <span className="truncate text-[11px] font-medium text-[#93a1b5]">
                    SG90 Servo
                  </span>
                  <span className="font-mono text-[11px] text-cyan-300">{sim.outputs.servoAngle}°</span>
                </div>
                <svg viewBox="0 0 120 74" className="mx-auto h-16 w-28" aria-label={`Servo angle ${sim.outputs.servoAngle} degrees`}>
                  <path d="M 16 60 A 44 44 0 0 1 104 60" fill="none" stroke="#273242" strokeWidth="4" strokeLinecap="round" />
                  <circle cx="60" cy="60" r="8" fill="#1e293b" stroke="#22d3ee" strokeWidth="2" />
                  <g transform={`rotate(${sim.outputs.servoAngle - 90} 60 60)`}>
                    <line x1="60" y1="60" x2="60" y2="20" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" />
                    <circle cx="60" cy="20" r="3" fill="#ffffff" />
                  </g>
                  <text x="12" y="72" fill="#64748b" fontSize="9" fontFamily="monospace">0°</text>
                  <text x="95" y="72" fill="#64748b" fontSize="9" fontFamily="monospace">180°</text>
                </svg>
              </div>

              {/* DC / Stepper Motor Card */}
              {hasMotor && (
                <div className="flex flex-col justify-between rounded border border-[#243041] bg-[#0d1117] p-2.5">
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-medium text-[#93a1b5]">Motor Shaft</span>
                    <span className="font-mono text-[11px] text-emerald-300">{sim.outputs.motorRpm} RPM</span>
                  </div>
                  <div className="flex items-center justify-center py-1">
                    <div
                      className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#334155] bg-[#161e2b]"
                      style={{
                        transform: `rotate(${Math.round((sim.elapsedMs / 1000) * sim.outputs.motorRpm * 2) % 360}deg)`,
                      }}
                    >
                      <div className="h-1.5 w-10 rounded bg-cyan-400" />
                    </div>
                  </div>
                </div>
              )}

              {/* RGB LED Mix Card */}
              {hasRgbLed && (
                <div className="flex flex-col justify-between rounded border border-[#243041] bg-[#0d1117] p-2.5">
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-medium text-[#93a1b5]">RGB LED</span>
                    <span className="font-mono text-[10px] text-[#93a1b5]">
                      {sim.outputs.rgbColor.r},{sim.outputs.rgbColor.g},{sim.outputs.rgbColor.b}
                    </span>
                  </div>
                  <div className="flex items-center justify-center py-1.5">
                    <div
                      className="h-12 w-12 rounded-full border border-white/40"
                      style={{
                        backgroundColor: `rgb(${sim.outputs.rgbColor.r}, ${sim.outputs.rgbColor.g}, ${sim.outputs.rgbColor.b})`,
                        boxShadow: `0 0 22px rgb(${sim.outputs.rgbColor.r}, ${sim.outputs.rgbColor.g}, ${sim.outputs.rgbColor.b})`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Relay Module Card */}
              {hasRelay && (
                <div className="flex flex-col justify-between rounded border border-[#243041] bg-[#0d1117] p-2.5">
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-medium text-[#93a1b5]">5V Relay</span>
                    <span className={`font-mono text-[10px] font-semibold ${sim.outputs.relayEnergized ? 'text-emerald-300' : 'text-[#93a1b5]'}`}>
                      {sim.outputs.relayEnergized ? 'CLOSED (NO)' : 'OPEN (NC)'}
                    </span>
                  </div>
                  <svg viewBox="0 0 120 56" className="mx-auto h-14 w-28">
                    <circle cx="24" cy="28" r="4" fill="#22d3ee" />
                    <circle cx="96" cy="14" r="4" fill={sim.outputs.relayEnergized ? '#34d399' : '#475569'} />
                    <circle cx="96" cy="42" r="4" fill={!sim.outputs.relayEnergized ? '#fbbf24' : '#475569'} />
                    <line
                      x1="24"
                      y1="28"
                      x2="92"
                      y2={sim.outputs.relayEnergized ? 15 : 41}
                      stroke={sim.outputs.relayEnergized ? '#34d399' : '#fbbf24'}
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <text x="104" y="18" fill="#94a3b8" fontSize="9" fontFamily="monospace">NO</text>
                    <text x="104" y="45" fill="#94a3b8" fontSize="9" fontFamily="monospace">NC</text>
                  </svg>
                </div>
              )}

              {/* Buzzer Card */}
              {hasBuzzer && (
                <div className="flex flex-col justify-between rounded border border-[#243041] bg-[#0d1117] p-2.5">
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-medium text-[#93a1b5]">Piezo Buzzer</span>
                    <span className="font-mono text-[11px] text-cyan-300">
                      {sim.outputs.buzzerActive ? `${sim.outputs.buzzerFreqHz} Hz` : 'Silent'}
                    </span>
                  </div>
                  <div className="flex items-center justify-center py-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-full border-2 ${
                        sim.outputs.buzzerActive
                          ? 'border-cyan-400 bg-cyan-400/20 text-cyan-300'
                          : 'border-[#334155] bg-[#161e2b] text-[#64748b]'
                      }`}
                    >
                      <Volume2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              )}

              {/* Analog / ADC Readout Card */}
              <div className="flex flex-col justify-between rounded border border-[#243041] bg-[#0d1117] p-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <span className="truncate text-[11px] font-medium text-[#93a1b5]">Analog Bus</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#64748b]">
                    {simConfig.adcMax ? (simConfig.adcMax === 1023 ? '10-bit' : '12-bit') : 'I2C'}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-center">
                  <div className="font-mono text-2xl font-bold tabular-nums text-amber-300">
                    {sim.outputs.primaryAnalogVoltage.toFixed(2)}V
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[#93a1b5]">
                    {sim.outputs.primaryAnalogAdc !== null
                      ? `ADC ${sim.outputs.primaryAnalogAdc} / ${simConfig.adcMax}`
                      : 'Digital GPIO / I2C'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Logic Analyzer Scope + Serial Stream side-by-side */}
          <div className="grid min-h-[250px] flex-1 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(240px,1fr)]">
            {/* SVG Logic Analyzer / Waveform Oscilloscope */}
            <div className="flex min-h-[240px] flex-col rounded-lg border border-[#273242] bg-[#131922] p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#cbd5e1] whitespace-nowrap">
                    Logic Analyzer
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-[10px]">
                  <span className="flex items-center gap-1 text-cyan-300">
                    <span className="h-1.5 w-2.5 rounded-sm bg-cyan-400" /> OUT
                  </span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    <span className="h-1.5 w-2.5 rounded-sm bg-emerald-400" /> IN
                  </span>
                  <span className="flex items-center gap-1 text-amber-300">
                    <span className="h-1.5 w-2.5 rounded-sm bg-amber-400" /> ADC
                  </span>
                  <span className="flex items-center gap-1 text-pink-300">
                    <span className="h-1.5 w-2.5 rounded-sm bg-pink-400" /> PWM
                  </span>
                </div>
              </div>

              <div className="relative flex-1 overflow-hidden rounded border border-[#222d3d] bg-[#0a0f15]">
                <svg
                  data-testid="sim-waveform-svg"
                  viewBox={`0 0 ${waveWidth} 196`}
                  preserveAspectRatio="none"
                  className="h-full min-h-[192px] w-full"
                  aria-label="Live signal waveform traces"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <line
                      key={`gx-${i}`}
                      x1={i * (waveWidth / 7)}
                      y1={0}
                      x2={i * (waveWidth / 7)}
                      y2={196}
                      stroke="#182230"
                      strokeWidth="1"
                    />
                  ))}
                  {[52, 96, 144].map((y) => (
                    <line key={`gy-${y}`} x1={0} y1={y} x2={waveWidth} y2={y} stroke="#1d2838" strokeDasharray="4 4" strokeWidth="1" />
                  ))}

                  <text x="6" y="13" fill="#22d3ee" fontSize="9" fontFamily="monospace" opacity="0.9">
                    CH1 {codeHints.outputPins[0] ?? simConfig.defaultLedPin}
                  </text>
                  <text x="6" y="61" fill="#34d399" fontSize="9" fontFamily="monospace" opacity="0.9">
                    CH2 INPUT
                  </text>
                  <text x="6" y="106" fill="#fbbf24" fontSize="9" fontFamily="monospace" opacity="0.9">
                    CH3 ANALOG ({sim.outputs.primaryAnalogVoltage.toFixed(1)}V)
                  </text>
                  <text x="6" y="155" fill="#f472b6" fontSize="9" fontFamily="monospace" opacity="0.9">
                    CH4 PWM ({Math.round(sim.outputs.pwmDuty * 100)}%)
                  </text>

                  <path d={outPath} fill="none" stroke="#22d3ee" strokeWidth="2.2" />
                  <path d={btnPath} fill="none" stroke="#34d399" strokeWidth="2.2" />
                  <path d={analogPath} fill="none" stroke="#fbbf24" strokeWidth="2.2" />
                  <path d={pwmPath} fill="none" stroke="#f472b6" strokeWidth="2.2" />
                </svg>
              </div>
              <p className="mt-1.5 text-[10px] text-[#7c8da5]">
                {codeHints.summaryNote} · {sim.waveforms.length} samples · Educational logic preview (not SPICE).
              </p>
            </div>

            {/* Simulated Serial / Event Stream */}
            <div className="flex min-h-[240px] flex-col rounded-lg border border-[#273242] bg-[#131922] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="truncate text-xs font-semibold uppercase tracking-wider text-[#cbd5e1]">
                  Serial Stream
                </h3>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopyLogs}
                    className="inline-flex h-6 items-center gap-1 rounded border border-[#273242] bg-[#0d1117] px-2 text-[10px] text-[#cbd5e1] hover:border-cyan-400/60 hover:text-white"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {copiedLog ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSim((prev) => ({ ...prev, logs: [] }))}
                    className="inline-flex h-6 items-center rounded border border-[#273242] bg-[#0d1117] px-1.5 text-[#93a1b5] hover:text-white"
                    aria-label="Clear simulation logs"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                ref={logContainerRef}
                data-testid="sim-serial-log"
                className="min-h-0 flex-1 overflow-y-auto rounded border border-[#222d3d] bg-[#0a0f15] p-2 font-mono text-[11px] leading-relaxed"
              >
                {sim.logs.length === 0 ? (
                  <p className="py-6 text-center text-[#64748b]">No simulation events yet.</p>
                ) : (
                  sim.logs.map((entry) => (
                    <div key={entry.id} className="mb-1 flex gap-2 border-b border-[#141c26] pb-1">
                      <span className="shrink-0 tabular-nums text-[#64748b]">
                        {(entry.tMs / 1000).toFixed(1)}s
                      </span>
                      <span
                        className={
                          entry.level === 'warn'
                            ? 'text-amber-300'
                            : entry.level === 'signal'
                            ? 'text-cyan-300'
                            : 'text-[#cbd5e1]'
                        }
                      >
                        {entry.text}
                      </span>
                    </div>
                  ))
                )}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-[#8fa1b9]">
                <span className="truncate font-mono text-[#cbd5e1]">{activeFile?.name ?? 'No file'}</span>
                <span className="shrink-0 text-cyan-300">
                  {sim.mode === 'auto' ? 'Auto Logic' : 'Manual Pins'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
