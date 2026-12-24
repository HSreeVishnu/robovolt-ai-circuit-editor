export type BoardId = 'arduino-uno' | 'esp32' | 'rpi-pico' | 'raspberry-pi-5';
export type TemplateId = 'led-blink' | 'button-input' | 'sensor-reading';
export type AIProviderId = 'openai' | 'gemini' | 'anthropic' | 'custom';

export interface PinDefinition {
  id: string;
  label: string;
  /** Relative X coordinate within component box */
  x: number;
  /** Relative Y coordinate within component box */
  y: number;
  side: 'left' | 'right' | 'top' | 'bottom';
  role?: 'power' | 'ground' | 'digital' | 'analog' | 'pwm' | 'signal' | 'passive';
}

export type ComponentKind =
  | 'arduino-uno'
  | 'esp32'
  | 'rpi-pico'
  | 'raspberry-pi-5'
  | 'breadboard'
  | 'breadboard-mini'
  | 'led-red'
  | 'led-cyan'
  | 'led-green'
  | 'led-yellow'
  | 'resistor'
  | 'capacitor'
  | 'diode'
  | 'battery-9v'
  | 'npn-transistor'
  | 'ic-555'
  | 'buzzer'
  | 'servo'
  | 'oled-display'
  | 'lcd-16x2'
  | 'push-button'
  | 'toggle-switch'
  | 'potentiometer'
  | 'dht22'
  | 'hc-sr04'
  | 'ldr'
  | 'pir-sensor'
  | 'arduino-nano'
  | 'breadboard-full'
  | 'ceramic-capacitor'
  | 'inductor'
  | 'relay-module'
  | 'coin-cell'
  | 'buck-converter'
  | 'mosfet'
  | 'op-amp'
  | 'voltage-regulator'
  | 'rgb-led'
  | 'dc-motor'
  | 'stepper-motor'
  | 'seven-segment'
  | 'joystick'
  | 'keypad-4x4'
  | 'soil-sensor'
  | 'mpu6050';

export interface ComponentDefinition {
  kind: ComponentKind;
  name: string;
  category:
    | 'Boards'
    | 'Prototyping'
    | 'Passives'
    | 'Power'
    | 'Semiconductors'
    | 'Outputs'
    | 'Displays'
    | 'Inputs'
    | 'Sensors';
  description: string;
  width: number;
  height: number;
  defaultLabel: string;
  pins: PinDefinition[];
  keywords: string[];
}

export interface CircuitComponent {
  id: string;
  kind: ComponentKind;
  label: string;
  x: number;
  y: number;
  note?: string;
}

export interface WireConnection {
  id: string;
  fromComponentId: string;
  fromPinId: string;
  toComponentId: string;
  toPinId: string;
  color: string;
  label?: string;
}

export interface CircuitState {
  components: CircuitComponent[];
  wires: WireConnection[];
}

export interface ProjectFile {
  id: string;
  name: string;
  language: 'cpp' | 'h' | 'py' | 'md' | 'txt';
  content: string;
  updatedAt: string;
}

export interface CircuitProject {
  schemaVersion: 1;
  id: string;
  name: string;
  description: string;
  boardId: BoardId;
  files: ProjectFile[];
  activeFileId: string;
  circuit: CircuitState;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface BoardPinMapping {
  pin: string;
  function: string;
  notes: string;
}

export interface BoardSpec {
  id: BoardId;
  name: string;
  shortName: string;
  mcu: string;
  logicVoltage: string;
  clockSpeed: string;
  defaultLedPin: string;
  defaultButtonPin: string;
  defaultSensorPin: string;
  frameworkNote: string;
  assumptions: string[];
  pinMappings: BoardPinMapping[];
  templates: Record<
    TemplateId,
    {
      label: string;
      description: string;
      fileName: string;
      code: string;
    }
  >;
}

export interface AIProviderSessionConfig {
  provider: AIProviderId;
  model: string;
  /** Held in React state memory only; never persisted to localStorage, cookies, or server. */
  apiKey: string;
  customBaseUrl: string;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode: 'demo' | 'live';
  providerLabel?: string;
  timestamp: string;
  isError?: boolean;
  disclaimer?: string;
}

export interface EditorPreferences {
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  snapToGrid: boolean;
}

export interface ConsoleEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'action';
  source: string;
  message: string;
}

export type WorkspaceLayoutMode = 'split' | 'code' | 'circuit' | 'simulate' | 'desktop';
