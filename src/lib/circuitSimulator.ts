import { BOARDS } from '../data/boards';
import type { BoardId, CircuitComponent, CircuitState, WireConnection } from '../types';
import { COMPONENT_MAP } from './circuitLogic';

export type SimSpeed = 0.5 | 1 | 2 | 4;
export type SimMode = 'auto' | 'manual';

export interface SimBoardConfig {
  logicVoltage: number;
  adcMax: number | null;
  adcLabel: string;
  digitalPins: string[];
  analogPins: string[];
  defaultLedPin: string;
  defaultButtonPin: string;
  defaultAnalogPin: string;
}

export interface CodeSimulationHints {
  blinkIntervalMs: number;
  outputPins: string[];
  inputPins: string[];
  analogPins: string[];
  usesSerial: boolean;
  usesButtonLogic: boolean;
  usesServo: boolean;
  usesTone: boolean;
  usesDisplay: boolean;
  summaryNote: string;
}

export interface WiringCheck {
  id: string;
  severity: 'ok' | 'warning' | 'info';
  title: string;
  detail: string;
}

export interface CircuitAnalysis {
  netCount: number;
  connectedComponentIds: string[];
  floatingComponents: CircuitComponent[];
  checks: WiringCheck[];
}

export interface SimInputState {
  buttonPressed: Record<string, boolean>;
  switchOn: Record<string, boolean>;
  potValue: Record<string, number>;
  temperatureC: number;
  humidityPct: number;
  distanceCm: number;
  lightPct: number;
  motionDetected: boolean;
  soilMoisturePct: number;
  joystickX: number;
  joystickY: number;
  joystickPressed: boolean;
  lastKeyPressed: string;
}

export interface SimPinState {
  pinId: string;
  label: string;
  high: boolean;
  voltage: number;
  role: string;
  source: 'code' | 'manual' | 'input' | 'rail';
}

export interface SimOutputState {
  ledBrightness: Record<string, number>;
  primaryOutHigh: boolean;
  rgbColor: { r: number; g: number; b: number };
  servoAngle: number;
  motorRpm: number;
  relayEnergized: boolean;
  buzzerActive: boolean;
  buzzerFreqHz: number;
  sevenSegmentDigit: number;
  displayLines: [string, string, string, string];
  primaryAnalogNormalized: number;
  primaryAnalogVoltage: number;
  primaryAnalogAdc: number | null;
  pwmDuty: number;
}

export interface WaveformSample {
  tMs: number;
  out: number;
  btn: number;
  analog: number;
  pwm: number;
}

export interface SimLogEntry {
  id: string;
  tMs: number;
  level: 'info' | 'signal' | 'warn';
  text: string;
}

export interface SimulationState {
  running: boolean;
  mode: SimMode;
  speed: SimSpeed;
  elapsedMs: number;
  blinkPhase: boolean;
  buttonToggleLatch: boolean;
  inputs: SimInputState;
  manualPins: Record<string, boolean>;
  pinStates: Record<string, SimPinState>;
  outputs: SimOutputState;
  waveforms: WaveformSample[];
  logs: SimLogEntry[];
  lastSerialPrintMs: number;
}

export const MAX_WAVEFORM_SAMPLES = 80;
export const MAX_SIM_LOGS = 60;

export function getBoardSimConfig(boardId: BoardId): SimBoardConfig {
  switch (boardId) {
    case 'arduino-uno':
      return {
        logicVoltage: 5.0,
        adcMax: 1023,
        adcLabel: '10-bit (0–1023)',
        digitalPins: ['D13', 'D12', 'D9', 'D2'],
        analogPins: ['A0', 'A1'],
        defaultLedPin: 'D13',
        defaultButtonPin: 'D2',
        defaultAnalogPin: 'A0',
      };
    case 'esp32':
      return {
        logicVoltage: 3.3,
        adcMax: 4095,
        adcLabel: '12-bit (0–4095)',
        digitalPins: ['GPIO2', 'GPIO4', 'GPIO16', 'GPIO17'],
        analogPins: ['GPIO34', 'GPIO35'],
        defaultLedPin: 'GPIO2',
        defaultButtonPin: 'GPIO4',
        defaultAnalogPin: 'GPIO34',
      };
    case 'rpi-pico':
      return {
        logicVoltage: 3.3,
        adcMax: 4095,
        adcLabel: '12-bit (0–4095)',
        digitalPins: ['GP15', 'GP14', 'GP16', 'GP25'],
        analogPins: ['GP26', 'GP27'],
        defaultLedPin: 'GP15',
        defaultButtonPin: 'GP14',
        defaultAnalogPin: 'GP26',
      };
    case 'raspberry-pi-5':
      return {
        logicVoltage: 3.3,
        adcMax: null,
        adcLabel: 'External I2C ADC needed',
        digitalPins: ['GPIO17', 'GPIO27', 'GPIO22', 'GPIO4'],
        analogPins: [],
        defaultLedPin: 'GPIO17',
        defaultButtonPin: 'GPIO27',
        defaultAnalogPin: 'GPIO2',
      };
  }
}

function normalizePinToken(raw: string, boardId: BoardId): string | null {
  const token = raw.trim().toUpperCase();
  if (!token) return null;
  if (token === 'LED_BUILTIN') {
    return getBoardSimConfig(boardId).defaultLedPin;
  }
  if (/^A[0-5]$/.test(token)) return token;
  if (/^D\d+$/.test(token)) return token;
  if (/^GPIO\d+$/.test(token)) return token;
  if (/^GP\d+$/.test(token)) return token;
  if (/^\d+$/.test(token)) {
    const num = Number(token);
    if (boardId === 'arduino-uno') return `D${num}`;
    if (boardId === 'esp32' || boardId === 'raspberry-pi-5') return `GPIO${num}`;
    if (boardId === 'rpi-pico') return `GP${num}`;
  }
  return null;
}

export function parseCodeSimulationHints(code: string, boardId: BoardId): CodeSimulationHints {
  const cfg = getBoardSimConfig(boardId);
  const safeCode = code || '';

  let blinkIntervalMs = 500;
  const delayMatch = safeCode.match(/\bdelay\s*\(\s*(\d+(?:\.\d+)?)\s*\)/i);
  const sleepMatch = safeCode.match(/\bsleep\s*\(\s*(\d+(?:\.\d+)?)\s*\)/i);
  if (delayMatch) {
    blinkIntervalMs = Math.min(5000, Math.max(80, Math.round(Number(delayMatch[1]))));
  } else if (sleepMatch) {
    blinkIntervalMs = Math.min(5000, Math.max(80, Math.round(Number(sleepMatch[1]) * 1000)));
  }

  const outputPins = new Set<string>();
  const inputPins = new Set<string>();
  const analogPins = new Set<string>();

  // Parse simple #define / const int aliases like: const int LED_PIN = 13;
  const aliases = new Map<string, string>();
  const aliasRegex = /\b(?:const\s+int|constexpr\s+int|#define)\s+([A-Z_][A-Z0-9_]*)\s*=?\s*(\d+|A\d+|LED_BUILTIN)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = aliasRegex.exec(safeCode)) !== null) {
    aliases.set(m[1].toUpperCase(), m[2]);
  }
  const pyAssignRegex = /\b([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(?:LED|Button|Pin)\s*\(\s*(\d+)/g;
  while ((m = pyAssignRegex.exec(safeCode)) !== null) {
    aliases.set(m[1].toUpperCase(), m[2]);
  }

  const resolveToken = (raw: string): string | null => {
    const mapped = aliases.get(raw.trim().toUpperCase()) ?? raw;
    return normalizePinToken(mapped, boardId);
  };

  const pinModeRegex = /\bpinMode\s*\(\s*([A-Za-z0-9_]+)\s*,\s*(OUTPUT|INPUT(?:_PULLUP|_PULLDOWN)?)\s*\)/gi;
  while ((m = pinModeRegex.exec(safeCode)) !== null) {
    const pin = resolveToken(m[1]);
    if (!pin) continue;
    if (m[2].toUpperCase() === 'OUTPUT') outputPins.add(pin);
    else inputPins.add(pin);
  }

  const digitalWriteRegex = /\bdigitalWrite\s*\(\s*([A-Za-z0-9_]+)\s*,/gi;
  while ((m = digitalWriteRegex.exec(safeCode)) !== null) {
    const pin = resolveToken(m[1]);
    if (pin) outputPins.add(pin);
  }

  const digitalReadRegex = /\bdigitalRead\s*\(\s*([A-Za-z0-9_]+)\s*\)/gi;
  while ((m = digitalReadRegex.exec(safeCode)) !== null) {
    const pin = resolveToken(m[1]);
    if (pin) inputPins.add(pin);
  }

  const analogReadRegex = /\banalogRead\s*\(\s*([A-Za-z0-9_]+)\s*\)/gi;
  while ((m = analogReadRegex.exec(safeCode)) !== null) {
    const pin = resolveToken(m[1]);
    if (pin) analogPins.add(pin);
  }

  const pyLedRegex = /\bLED\s*\(\s*(\d+)\s*\)/g;
  while ((m = pyLedRegex.exec(safeCode)) !== null) {
    const pin = resolveToken(m[1]);
    if (pin) outputPins.add(pin);
  }

  const pyBtnRegex = /\bButton\s*\(\s*(\d+)\s*\)/g;
  while ((m = pyBtnRegex.exec(safeCode)) !== null) {
    const pin = resolveToken(m[1]);
    if (pin) inputPins.add(pin);
  }

  if (outputPins.size === 0) {
    outputPins.add(cfg.defaultLedPin);
  }

  const usesSerial = /\bSerial\.(?:begin|print|println)\b|\bprint\s*\(/.test(safeCode);
  const usesButtonLogic =
    inputPins.size > 0 || /\bButton\s*\(|\bdigitalRead\s*\(/.test(safeCode);
  const usesServo = /\bServo\b|\.write\s*\(/.test(safeCode);
  const usesTone = /\btone\s*\(|Buzzer\s*\(/.test(safeCode);
  const usesDisplay = /\bOLED|SSD1306|LiquidCrystal|display\b/i.test(safeCode);

  const summaryParts: string[] = [];
  if (usesButtonLogic) {
    summaryParts.push('button-triggered output');
  } else {
    summaryParts.push(`${blinkIntervalMs}ms blink interval`);
  }
  if (analogPins.size > 0) summaryParts.push(`ADC on ${Array.from(analogPins).join(', ')}`);
  if (usesServo) summaryParts.push('servo control');
  if (usesTone) summaryParts.push('tone output');
  if (usesDisplay) summaryParts.push('display telemetry');

  return {
    blinkIntervalMs,
    outputPins: Array.from(outputPins),
    inputPins: Array.from(inputPins),
    analogPins: Array.from(analogPins),
    usesSerial,
    usesButtonLogic,
    usesServo,
    usesTone,
    usesDisplay,
    summaryNote: `Detected ${summaryParts.join(' · ')}`,
  };
}

function pinNodeKey(componentId: string, pinId: string): string {
  return `${componentId}:${pinId}`;
}

function isBoardKind(kind: string): boolean {
  return (
    kind === 'arduino-uno' ||
    kind === 'arduino-nano' ||
    kind === 'esp32' ||
    kind === 'rpi-pico' ||
    kind === 'raspberry-pi-5'
  );
}

function buildAdjacency(wires: WireConnection[]): Map<string, string[]> {
  const adj = new Map<string, string[]>();
  const addEdge = (a: string, b: string) => {
    const list = adj.get(a) ?? [];
    list.push(b);
    adj.set(a, list);
  };
  for (const w of wires) {
    const a = pinNodeKey(w.fromComponentId, w.fromPinId);
    const b = pinNodeKey(w.toComponentId, w.toPinId);
    addEdge(a, b);
    addEdge(b, a);
  }
  return adj;
}

function traverseFromPin(
  startComponentId: string,
  startPinId: string,
  adj: Map<string, string[]>,
  componentsById: Map<string, CircuitComponent>
): { visitedPins: string[]; touchesResistor: boolean; touchesBoardPin: boolean; touchesPower5vOr9v: boolean } {
  const start = pinNodeKey(startComponentId, startPinId);
  const visited = new Set<string>([start]);
  const queue: string[] = [start];
  let touchesResistor = false;
  let touchesBoardPin = false;
  let touchesPower5vOr9v = false;

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const [cid, pid] = curr.split(':');
    const comp = componentsById.get(cid);
    if (comp) {
      if (cid !== startComponentId) {
        if (comp.kind === 'resistor') {
          touchesResistor = true;
          // Continue through the other end of the resistor
          const otherPin = pid === 'P1' ? 'P2' : 'P1';
          const nextKey = pinNodeKey(cid, otherPin);
          if (!visited.has(nextKey)) {
            visited.add(nextKey);
            queue.push(nextKey);
          }
        }
        if (isBoardKind(comp.kind)) {
          touchesBoardPin = true;
          if (pid === '5V') touchesPower5vOr9v = true;
        }
        if (comp.kind === 'battery-9v' && pid === 'POS') {
          touchesPower5vOr9v = true;
        }
      }
    }
    const neighbors = adj.get(curr) ?? [];
    for (const n of neighbors) {
      if (!visited.has(n)) {
        visited.add(n);
        queue.push(n);
      }
    }
  }

  return {
    visitedPins: Array.from(visited),
    touchesResistor,
    touchesBoardPin,
    touchesPower5vOr9v,
  };
}

export function analyzeCircuitConnections(circuit: CircuitState, boardId: BoardId): CircuitAnalysis {
  const adj = buildAdjacency(circuit.wires);
  const componentsById = new Map(circuit.components.map((c) => [c.id, c]));
  const connectedComponentIds = new Set<string>();

  for (const w of circuit.wires) {
    connectedComponentIds.add(w.fromComponentId);
    connectedComponentIds.add(w.toComponentId);
  }

  // Count distinct connected nets across wired endpoints
  const visitedNodes = new Set<string>();
  let netCount = 0;
  for (const node of adj.keys()) {
    if (visitedNodes.has(node)) continue;
    netCount += 1;
    const queue = [node];
    visitedNodes.add(node);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const n of adj.get(curr) ?? []) {
        if (!visitedNodes.has(n)) {
          visitedNodes.add(n);
          queue.push(n);
        }
      }
    }
  }

  const floatingComponents = circuit.components.filter(
    (c) =>
      c.kind !== 'breadboard' &&
      c.kind !== 'breadboard-mini' &&
      c.kind !== 'breadboard-full' &&
      !connectedComponentIds.has(c.id)
  );

  const checks: WiringCheck[] = [];

  if (circuit.wires.length === 0) {
    checks.push({
      id: 'no-wires',
      severity: 'info',
      title: 'No visual wires on canvas yet',
      detail: 'Virtual logic controls remain active here. Connect wires in the Circuit view to validate nets.',
    });
  }

  // Check LEDs for series current-limiting resistor
  for (const comp of circuit.components) {
    if (
      comp.kind === 'led-red' ||
      comp.kind === 'led-cyan' ||
      comp.kind === 'led-green' ||
      comp.kind === 'led-yellow'
    ) {
      const anode = traverseFromPin(comp.id, 'A', adj, componentsById);
      const cathode = traverseFromPin(comp.id, 'K', adj, componentsById);
      const hasResistor = anode.touchesResistor || cathode.touchesResistor;
      if (anode.touchesBoardPin || anode.touchesPower5vOr9v) {
        if (hasResistor) {
          checks.push({
            id: `led-ok-${comp.id}`,
            severity: 'ok',
            title: `${comp.label} current-limited`,
            detail: 'Series resistor detected in path to protect the LED junction.',
          });
        } else {
          checks.push({
            id: `led-warn-${comp.id}`,
            severity: 'warning',
            title: `${comp.label} missing series resistor`,
            detail: 'Anode connects to a board/power pin without a 220Ω–330Ω resistor in series.',
          });
        }
      }
    }
  }

  // Check 3.3V board voltage safety
  const is3v3Board = boardId !== 'arduino-uno';
  if (is3v3Board) {
    for (const w of circuit.wires) {
      const a = componentsById.get(w.fromComponentId);
      const b = componentsById.get(w.toComponentId);
      if (!a || !b) continue;
      const checkPair = (src: CircuitComponent, srcPin: string, dst: CircuitComponent, dstPin: string) => {
        if (
          src.kind === 'battery-9v' &&
          srcPin === 'POS' &&
          isBoardKind(dst.kind) &&
          dstPin !== 'GND1' &&
          dstPin !== 'GND2' &&
          dstPin !== 'GND_L' &&
          dstPin !== 'GND_R' &&
          dstPin !== 'GND_T'
        ) {
          checks.push({
            id: `hv-${w.id}`,
            severity: 'warning',
            title: `9V source wired to ${dst.label}.${dstPin}`,
            detail: '3.3V board pins are not 9V tolerant. Use a buck converter or 3.3V regulator first.',
          });
        }
        if (
          src.kind === 'hc-sr04' &&
          srcPin === 'ECHO' &&
          isBoardKind(dst.kind)
        ) {
          checks.push({
            id: `echo-${w.id}`,
            severity: 'warning',
            title: `5V ECHO wired directly to ${dst.label}.${dstPin}`,
            detail: 'HC-SR04 ECHO outputs 5V logic. Add a voltage divider before 3.3V GPIOs.',
          });
        }
      };
      checkPair(a, w.fromPinId, b, w.toPinId);
      checkPair(b, w.toPinId, a, w.fromPinId);
    }
  }

  if (floatingComponents.length > 0 && circuit.wires.length > 0) {
    const names = floatingComponents.slice(0, 4).map((c) => c.label).join(', ');
    checks.push({
      id: 'floating-parts',
      severity: 'info',
      title: `${floatingComponents.length} unconnected part${floatingComponents.length === 1 ? '' : 's'}`,
      detail: `${names}${floatingComponents.length > 4 ? '…' : ''} have no wires attached. They still respond to virtual preview controls.`,
    });
  }

  if (checks.length === 0) {
    checks.push({
      id: 'wiring-clean',
      severity: 'ok',
      title: 'Basic wiring checks passed',
      detail: `${netCount} connected net${netCount === 1 ? '' : 's'} verified for basic educational safety rules.`,
    });
  }

  return {
    netCount,
    connectedComponentIds: Array.from(connectedComponentIds),
    floatingComponents,
    checks,
  };
}

export function createInitialSimulationState(
  circuit: CircuitState,
  boardId: BoardId,
  code: string
): SimulationState {
  const hints = parseCodeSimulationHints(code, boardId);
  const cfg = getBoardSimConfig(boardId);
  const potValue: Record<string, number> = { __virtual_pot__: 0.52 };
  const buttonPressed: Record<string, boolean> = {};
  const switchOn: Record<string, boolean> = {};

  for (const c of circuit.components) {
    if (c.kind === 'potentiometer') potValue[c.id] = 0.52;
    if (c.kind === 'push-button') buttonPressed[c.id] = false;
    if (c.kind === 'toggle-switch') switchOn[c.id] = false;
  }

  const baseState: SimulationState = {
    running: true,
    mode: 'auto',
    speed: 1,
    elapsedMs: 0,
    blinkPhase: true,
    buttonToggleLatch: false,
    inputs: {
      buttonPressed,
      switchOn,
      potValue,
      temperatureC: 24.5,
      humidityPct: 52,
      distanceCm: 48,
      lightPct: 68,
      motionDetected: false,
      soilMoisturePct: 44,
      joystickX: 0.5,
      joystickY: 0.5,
      joystickPressed: false,
      lastKeyPressed: '-',
    },
    manualPins: {},
    pinStates: {},
    outputs: {
      ledBrightness: {},
      primaryOutHigh: true,
      rgbColor: { r: 34, g: 211, b: 238 },
      servoAngle: 90,
      motorRpm: 120,
      relayEnergized: false,
      buzzerActive: false,
      buzzerFreqHz: 880,
      sevenSegmentDigit: 0,
      displayLines: [
        `${BOARDS[boardId].shortName} ${cfg.logicVoltage.toFixed(1)}V`,
        'Logic Sim Ready',
        'OUT: HIGH',
        't = 0.0s',
      ],
      primaryAnalogNormalized: 0.52,
      primaryAnalogVoltage: Number((0.52 * cfg.logicVoltage).toFixed(2)),
      primaryAnalogAdc: cfg.adcMax ? Math.round(0.52 * cfg.adcMax) : null,
      pwmDuty: 0.52,
    },
    waveforms: [],
    logs: [
      {
        id: 'sim-init',
        tMs: 0,
        level: 'info',
        text: `Initialized ${BOARDS[boardId].name} (${cfg.logicVoltage.toFixed(1)}V). ${hints.summaryNote}.`,
      },
    ],
    lastSerialPrintMs: -1000,
  };

  return stepSimulation(baseState, 0, circuit, boardId, code);
}

function appendLog(logs: SimLogEntry[], entry: Omit<SimLogEntry, 'id'>): SimLogEntry[] {
  const next: SimLogEntry = {
    ...entry,
    id: `sl-${Math.round(entry.tMs)}-${logs.length}-${Math.random().toString(36).slice(2, 5)}`,
  };
  return [...logs.slice(-(MAX_SIM_LOGS - 1)), next];
}

export function appendWaveformSample(
  waveforms: WaveformSample[],
  sample: WaveformSample
): WaveformSample[] {
  return [...waveforms.slice(-(MAX_WAVEFORM_SAMPLES - 1)), sample];
}

export function stepSimulation(
  state: SimulationState,
  dtMs: number,
  circuit: CircuitState,
  boardId: BoardId,
  code: string
): SimulationState {
  const hints = parseCodeSimulationHints(code, boardId);
  const cfg = getBoardSimConfig(boardId);
  const scaledDt = Math.max(0, dtMs) * state.speed;
  const nextElapsed = state.elapsedMs + scaledDt;

  const anyButtonPressed =
    Object.values(state.inputs.buttonPressed).some(Boolean) || state.inputs.joystickPressed;
  const anySwitchOn = Object.values(state.inputs.switchOn).some(Boolean);

  // Blink oscillator phase
  const nextBlinkPhase = Math.floor(nextElapsed / hints.blinkIntervalMs) % 2 === 0;
  const blinkFlipped = dtMs > 0 && nextBlinkPhase !== state.blinkPhase;

  // Primary output logic
  const primaryPin = hints.outputPins[0] ?? cfg.defaultLedPin;
  const manualOverride = state.manualPins[primaryPin];
  const autoOutputHigh = hints.usesButtonLogic
    ? anyButtonPressed || anySwitchOn || state.buttonToggleLatch || state.inputs.motionDetected
    : nextBlinkPhase;
  const primaryOutHigh =
    state.mode === 'manual'
      ? Boolean(manualOverride)
      : autoOutputHigh;

  // Compute primary analog value from first canvas pot or virtual pot
  const potKeys = circuit.components
    .filter((c) => c.kind === 'potentiometer')
    .map((c) => c.id);
  const primaryPotNorm =
    potKeys.length > 0
      ? (state.inputs.potValue[potKeys[0]] ?? 0.52)
      : (state.inputs.potValue.__virtual_pot__ ?? 0.52);

  const clampedAnalog = Math.max(0, Math.min(1, primaryPotNorm));
  const analogVoltage = Number((clampedAnalog * cfg.logicVoltage).toFixed(2));
  const analogAdc = cfg.adcMax !== null ? Math.round(clampedAnalog * cfg.adcMax) : null;

  // Build pin inspector states for board digital & analog pins
  const pinStates: Record<string, SimPinState> = {};
  for (const p of cfg.digitalPins) {
    const isManual = state.mode === 'manual';
    const isPrimary = p === primaryPin || hints.outputPins.includes(p);
    const isInput = p === cfg.defaultButtonPin || hints.inputPins.includes(p);
    let high = false;
    let source: SimPinState['source'] = 'code';

    if (isManual) {
      high = Boolean(state.manualPins[p]);
      source = 'manual';
    } else if (isPrimary) {
      high = primaryOutHigh;
      source = 'code';
    } else if (isInput) {
      high = anyButtonPressed || anySwitchOn;
      source = 'input';
    }

    pinStates[p] = {
      pinId: p,
      label: p,
      high,
      voltage: high ? cfg.logicVoltage : 0,
      role: isInput ? 'INPUT' : 'OUTPUT',
      source,
    };
  }

  for (const p of cfg.analogPins) {
    pinStates[p] = {
      pinId: p,
      label: p,
      high: clampedAnalog >= 0.5,
      voltage: analogVoltage,
      role: 'ANALOG',
      source: 'input',
    };
  }

  // Output device brightness / states
  const ledBrightness: Record<string, number> = {};
  for (const c of circuit.components) {
    if (
      c.kind === 'led-red' ||
      c.kind === 'led-cyan' ||
      c.kind === 'led-green' ||
      c.kind === 'led-yellow'
    ) {
      ledBrightness[c.id] = primaryOutHigh ? 1 : 0.08;
    }
  }
  if (Object.keys(ledBrightness).length === 0) {
    ledBrightness.__virtual_led__ = primaryOutHigh ? 1 : 0.08;
  }

  const rgbColor = {
    r: Math.round(clampedAnalog * 255),
    g: primaryOutHigh ? Math.round((1 - Math.abs(state.inputs.joystickY - 0.5) * 1.4) * 230) : 45,
    b: Math.round((state.inputs.lightPct / 100) * 255),
  };

  const servoAngle = Math.round(clampedAnalog * 180);
  const motorRpm = primaryOutHigh || anySwitchOn ? Math.round(clampedAnalog * 280) : 0;
  const relayEnergized = primaryOutHigh || anySwitchOn;
  const buzzerActive = primaryOutHigh && (hints.usesTone || anyButtonPressed);
  const buzzerFreqHz = 360 + Math.round(clampedAnalog * 1240);
  const sevenSegmentDigit = Math.min(9, Math.max(0, Math.floor((nextElapsed / 900) % 10)));

  const hasDht = circuit.components.some((c) => c.kind === 'dht22');
  const hasUs = circuit.components.some((c) => c.kind === 'hc-sr04');
  const hasSoil = circuit.components.some((c) => c.kind === 'soil-sensor');

  const line3 = hasDht
    ? `T:${state.inputs.temperatureC.toFixed(1)}C H:${Math.round(state.inputs.humidityPct)}%`
    : hasUs
    ? `DIST: ${Math.round(state.inputs.distanceCm)} cm`
    : hasSoil
    ? `SOIL: ${Math.round(state.inputs.soilMoisturePct)}%`
    : `OUT: ${primaryOutHigh ? 'HIGH' : 'LOW'} (${primaryPin})`;

  const line4 =
    analogAdc !== null
      ? `ADC:${analogAdc} (${analogVoltage.toFixed(2)}V)`
      : `UP:${(nextElapsed / 1000).toFixed(1)}s KP:${state.inputs.lastKeyPressed}`;

  const shortTag =
    boardId === 'arduino-uno'
      ? 'UNO'
      : boardId === 'raspberry-pi-5'
      ? 'PI 5'
      : boardId === 'rpi-pico'
      ? 'PICO'
      : 'ESP32';

  const displayLines: [string, string, string, string] = [
    `${shortTag} ${cfg.logicVoltage.toFixed(1)}V READY`,
    `${state.mode === 'auto' ? 'AUTO' : 'MAN'} · LED ${primaryOutHigh ? 'ON' : 'OFF'}`,
    line3,
    line4,
  ];

  // Waveform sample
  const nextWaveforms =
    dtMs > 0 || state.waveforms.length === 0
      ? appendWaveformSample(state.waveforms, {
          tMs: nextElapsed,
          out: primaryOutHigh ? 1 : 0,
          btn: anyButtonPressed || anySwitchOn ? 1 : 0,
          analog: clampedAnalog,
          pwm: servoAngle / 180,
        })
      : state.waveforms;

  // Serial / Event log
  let nextLogs = state.logs;
  let lastSerialPrintMs = state.lastSerialPrintMs;

  if (blinkFlipped && state.mode === 'auto' && !hints.usesButtonLogic) {
    nextLogs = appendLog(nextLogs, {
      tMs: nextElapsed,
      level: 'signal',
      text: `${primaryPin} -> ${primaryOutHigh ? 'HIGH' : 'LOW'} (${primaryOutHigh ? cfg.logicVoltage.toFixed(1) : '0.0'}V)`,
    });
  }

  if (dtMs > 0 && nextElapsed - lastSerialPrintMs >= 1600) {
    if (analogAdc !== null && (hints.analogPins.length > 0 || potKeys.length > 0)) {
      lastSerialPrintMs = nextElapsed;
      nextLogs = appendLog(nextLogs, {
        tMs: nextElapsed,
        level: 'info',
        text: `ADC ${analogAdc}/${cfg.adcMax} (${analogVoltage.toFixed(2)}V) · Servo ${servoAngle}°`,
      });
    } else if (hasDht) {
      lastSerialPrintMs = nextElapsed;
      nextLogs = appendLog(nextLogs, {
        tMs: nextElapsed,
        level: 'info',
        text: `DHT22 -> ${state.inputs.temperatureC.toFixed(1)}°C, ${Math.round(state.inputs.humidityPct)}% RH`,
      });
    } else if (hasUs) {
      lastSerialPrintMs = nextElapsed;
      nextLogs = appendLog(nextLogs, {
        tMs: nextElapsed,
        level: 'info',
        text: `HC-SR04 -> ${Math.round(state.inputs.distanceCm)} cm`,
      });
    }
  }

  return {
    ...state,
    elapsedMs: nextElapsed,
    blinkPhase: nextBlinkPhase,
    pinStates,
    outputs: {
      ledBrightness,
      primaryOutHigh,
      rgbColor,
      servoAngle,
      motorRpm,
      relayEnergized,
      buzzerActive,
      buzzerFreqHz,
      sevenSegmentDigit,
      displayLines,
      primaryAnalogNormalized: clampedAnalog,
      primaryAnalogVoltage: analogVoltage,
      primaryAnalogAdc: analogAdc,
      pwmDuty: clampedAnalog,
    },
    waveforms: nextWaveforms,
    logs: nextLogs,
    lastSerialPrintMs,
  };
}

export function getComponentKindLabel(kind: string): string {
  return COMPONENT_MAP[kind as keyof typeof COMPONENT_MAP]?.name ?? kind;
}
