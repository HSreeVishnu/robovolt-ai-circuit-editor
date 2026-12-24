import type { CircuitComponent, ComponentDefinition, ComponentKind, WireConnection } from '../types';

export const GRID_SIZE = 20;

export const WIRE_COLORS = [
  { id: 'cyan', label: 'Signal (Cyan)', hex: '#22d3ee' },
  { id: 'red', label: 'Power (Red)', hex: '#f87171' },
  { id: 'slate', label: 'Ground (Slate)', hex: '#94a3b8' },
  { id: 'amber', label: 'Analog (Amber)', hex: '#fbbf24' },
  { id: 'emerald', label: 'Data (Green)', hex: '#34d399' },
] as const;

export const COMPONENT_LIBRARY: ComponentDefinition[] = [
  {
    kind: 'arduino-uno',
    name: 'Arduino Uno',
    category: 'Boards',
    description: 'ATmega328P 5V microcontroller board with 14 digital and 6 analog pins.',
    width: 196,
    height: 150,
    defaultLabel: 'UNO1',
    keywords: ['board', 'mcu', 'avr', 'atmega328p', '5v', 'uno', 'arduino'],
    pins: [
      { id: 'D13', label: 'D13', x: 196, y: 26, side: 'right', role: 'digital' },
      { id: 'D12', label: 'D12', x: 196, y: 46, side: 'right', role: 'digital' },
      { id: 'D9', label: 'D9~', x: 196, y: 66, side: 'right', role: 'pwm' },
      { id: 'D2', label: 'D2', x: 196, y: 86, side: 'right', role: 'digital' },
      { id: 'GND2', label: 'GND', x: 196, y: 112, side: 'right', role: 'ground' },
      { id: '5V', label: '5V', x: 0, y: 36, side: 'left', role: 'power' },
      { id: '3V3', label: '3.3V', x: 0, y: 56, side: 'left', role: 'power' },
      { id: 'GND1', label: 'GND', x: 0, y: 76, side: 'left', role: 'ground' },
      { id: 'A0', label: 'A0', x: 0, y: 102, side: 'left', role: 'analog' },
      { id: 'A1', label: 'A1', x: 0, y: 122, side: 'left', role: 'analog' },
    ],
  },
  {
    kind: 'esp32',
    name: 'ESP32 DevKit',
    category: 'Boards',
    description: '3.3V dual-core Wi-Fi/BLE microcontroller module (not 5V tolerant).',
    width: 184,
    height: 156,
    defaultLabel: 'ESP1',
    keywords: ['board', 'esp32', 'wifi', 'ble', '3.3v', 'devkit'],
    pins: [
      { id: 'GPIO2', label: 'GP2', x: 184, y: 32, side: 'right', role: 'digital' },
      { id: 'GPIO4', label: 'GP4', x: 184, y: 56, side: 'right', role: 'digital' },
      { id: 'GPIO16', label: 'GP16', x: 184, y: 80, side: 'right', role: 'digital' },
      { id: 'GPIO17', label: 'GP17', x: 184, y: 104, side: 'right', role: 'digital' },
      { id: 'GND_R', label: 'GND', x: 184, y: 128, side: 'right', role: 'ground' },
      { id: '3V3', label: '3V3', x: 0, y: 38, side: 'left', role: 'power' },
      { id: 'GND_L', label: 'GND', x: 0, y: 64, side: 'left', role: 'ground' },
      { id: 'GPIO34', label: 'GP34', x: 0, y: 92, side: 'left', role: 'analog' },
      { id: 'GPIO35', label: 'GP35', x: 0, y: 118, side: 'left', role: 'analog' },
    ],
  },
  {
    kind: 'rpi-pico',
    name: 'Raspberry Pi Pico',
    category: 'Boards',
    description: 'RP2040 3.3V dual-core ARM Cortex-M0+ microcontroller board.',
    width: 186,
    height: 156,
    defaultLabel: 'PICO1',
    keywords: ['board', 'pico', 'rp2040', 'raspberry', 'arm', '3.3v'],
    pins: [
      { id: 'GP14', label: 'GP14', x: 186, y: 32, side: 'right', role: 'digital' },
      { id: 'GP15', label: 'GP15', x: 186, y: 56, side: 'right', role: 'digital' },
      { id: 'GP16', label: 'GP16', x: 186, y: 80, side: 'right', role: 'digital' },
      { id: 'GP25', label: 'GP25', x: 186, y: 104, side: 'right', role: 'digital' },
      { id: 'GND_R', label: 'GND', x: 186, y: 128, side: 'right', role: 'ground' },
      { id: '3V3', label: '3V3', x: 0, y: 38, side: 'left', role: 'power' },
      { id: 'GND_L', label: 'GND', x: 0, y: 64, side: 'left', role: 'ground' },
      { id: 'GP26', label: 'GP26/A0', x: 0, y: 94, side: 'left', role: 'analog' },
      { id: 'GP27', label: 'GP27/A1', x: 0, y: 120, side: 'left', role: 'analog' },
    ],
  },
  {
    kind: 'raspberry-pi-5',
    name: 'Raspberry Pi 5 (8GB)',
    category: 'Boards',
    description: 'Quad-core Cortex-A76 Linux computer board with 40-pin 3.3V GPIO header.',
    width: 224,
    height: 158,
    defaultLabel: 'RPI5',
    keywords: ['board', 'computer', 'sbc', 'linux', 'raspberry', 'pi', 'pi5', 'python', 'gpio', '3.3v'],
    pins: [
      { id: '3V3', label: '3V3', x: 24, y: 0, side: 'top', role: 'power' },
      { id: '5V', label: '5V', x: 56, y: 0, side: 'top', role: 'power' },
      { id: 'GPIO2', label: 'SDA', x: 90, y: 0, side: 'top', role: 'signal' },
      { id: 'GPIO3', label: 'SCL', x: 124, y: 0, side: 'top', role: 'signal' },
      { id: 'GPIO4', label: 'GP4', x: 158, y: 0, side: 'top', role: 'digital' },
      { id: 'GND_T', label: 'GND', x: 192, y: 0, side: 'top', role: 'ground' },
      { id: 'GPIO17', label: 'GP17', x: 0, y: 42, side: 'left', role: 'digital' },
      { id: 'GPIO27', label: 'GP27', x: 0, y: 74, side: 'left', role: 'digital' },
      { id: 'GPIO22', label: 'GP22', x: 0, y: 106, side: 'left', role: 'digital' },
      { id: 'GND_L', label: 'GND', x: 0, y: 134, side: 'left', role: 'ground' },
    ],
  },
  {
    kind: 'breadboard',
    name: 'Half Breadboard (White)',
    category: 'Prototyping',
    description: 'High-clarity white 400-point solderless breadboard with red/blue power rails.',
    width: 260,
    height: 118,
    defaultLabel: 'BB1',
    keywords: ['breadboard', 'white', '400', 'proto', 'rails', 'power', 'gnd'],
    pins: [
      { id: 'VCC_L', label: '+', x: 0, y: 20, side: 'left', role: 'power' },
      { id: 'GND_L', label: '-', x: 0, y: 98, side: 'left', role: 'ground' },
      { id: 'ROW_A', label: 'A1', x: 70, y: 0, side: 'top', role: 'passive' },
      { id: 'ROW_B', label: 'B1', x: 130, y: 0, side: 'top', role: 'passive' },
      { id: 'ROW_C', label: 'C1', x: 190, y: 0, side: 'top', role: 'passive' },
      { id: 'VCC_R', label: '+', x: 260, y: 20, side: 'right', role: 'power' },
      { id: 'GND_R', label: '-', x: 260, y: 98, side: 'right', role: 'ground' },
    ],
  },
  {
    kind: 'breadboard-mini',
    name: 'Mini Breadboard (170-pt)',
    category: 'Prototyping',
    description: 'Compact white 170-point solderless breadboard for tight sensor modules.',
    width: 152,
    height: 98,
    defaultLabel: 'MBB1',
    keywords: ['breadboard', 'mini', 'white', '170', 'proto', 'compact'],
    pins: [
      { id: 'A1', label: 'A1', x: 38, y: 0, side: 'top', role: 'passive' },
      { id: 'B1', label: 'B1', x: 76, y: 0, side: 'top', role: 'passive' },
      { id: 'C1', label: 'C1', x: 114, y: 0, side: 'top', role: 'passive' },
      { id: 'F1', label: 'F1', x: 38, y: 98, side: 'bottom', role: 'passive' },
      { id: 'G1', label: 'G1', x: 114, y: 98, side: 'bottom', role: 'passive' },
    ],
  },
  {
    kind: 'resistor',
    name: 'Resistor (220Ω)',
    category: 'Passives',
    description: 'Current-limiting axial resistor commonly paired with indicator LEDs.',
    width: 110,
    height: 46,
    defaultLabel: 'R1',
    keywords: ['resistor', 'ohm', '220', '330', '10k', 'passive'],
    pins: [
      { id: 'P1', label: '1', x: 0, y: 23, side: 'left', role: 'passive' },
      { id: 'P2', label: '2', x: 110, y: 23, side: 'right', role: 'passive' },
    ],
  },
  {
    kind: 'capacitor',
    name: 'Capacitor (100µF)',
    category: 'Passives',
    description: 'Electrolytic decoupling capacitor. Observe anode (+) and cathode (-) stripe.',
    width: 78,
    height: 76,
    defaultLabel: 'C1',
    keywords: ['capacitor', 'electrolytic', '100uf', 'filter', 'decoupling', 'passive'],
    pins: [
      { id: 'POS', label: '+', x: 24, y: 76, side: 'bottom', role: 'power' },
      { id: 'NEG', label: '-', x: 54, y: 76, side: 'bottom', role: 'ground' },
    ],
  },
  {
    kind: 'diode',
    name: 'Diode (1N4007)',
    category: 'Passives',
    description: 'General-purpose rectifier diode with silver cathode band.',
    width: 108,
    height: 46,
    defaultLabel: 'D1',
    keywords: ['diode', '1n4007', 'rectifier', 'flyback', 'passive'],
    pins: [
      { id: 'A', label: 'A', x: 0, y: 23, side: 'left', role: 'passive' },
      { id: 'K', label: 'K', x: 108, y: 23, side: 'right', role: 'passive' },
    ],
  },
  {
    kind: 'battery-9v',
    name: '9V Battery',
    category: 'Power',
    description: 'Standard 9V DC battery cell with polarized snap terminals.',
    width: 96,
    height: 116,
    defaultLabel: 'BAT1',
    keywords: ['battery', '9v', 'power', 'supply', 'dc', 'voltage'],
    pins: [
      { id: 'POS', label: '+', x: 30, y: 0, side: 'top', role: 'power' },
      { id: 'NEG', label: '-', x: 66, y: 0, side: 'top', role: 'ground' },
    ],
  },
  {
    kind: 'npn-transistor',
    name: 'NPN Transistor (2N2222)',
    category: 'Semiconductors',
    description: 'TO-92 NPN bipolar junction transistor for switching small loads.',
    width: 92,
    height: 76,
    defaultLabel: 'Q1',
    keywords: ['transistor', 'npn', '2n2222', 'bjt', 'switch', 'semiconductor'],
    pins: [
      { id: 'E', label: 'E', x: 18, y: 76, side: 'bottom', role: 'ground' },
      { id: 'B', label: 'B', x: 46, y: 76, side: 'bottom', role: 'signal' },
      { id: 'C', label: 'C', x: 74, y: 76, side: 'bottom', role: 'passive' },
    ],
  },
  {
    kind: 'ic-555',
    name: '555 Timer IC (DIP-8)',
    category: 'Semiconductors',
    description: 'Classic NE555 precision timer / oscillator integrated circuit.',
    width: 118,
    height: 82,
    defaultLabel: 'U1',
    keywords: ['ic', 'chip', '555', 'ne555', 'timer', 'dip8', 'oscillator'],
    pins: [
      { id: 'GND', label: '1:GND', x: 0, y: 18, side: 'left', role: 'ground' },
      { id: 'TRIG', label: '2:TRG', x: 0, y: 36, side: 'left', role: 'signal' },
      { id: 'OUT', label: '3:OUT', x: 0, y: 54, side: 'left', role: 'signal' },
      { id: 'RST', label: '4:RST', x: 0, y: 70, side: 'left', role: 'digital' },
      { id: 'VCC', label: '8:VCC', x: 118, y: 18, side: 'right', role: 'power' },
      { id: 'DIS', label: '7:DIS', x: 118, y: 36, side: 'right', role: 'passive' },
      { id: 'THR', label: '6:THR', x: 118, y: 54, side: 'right', role: 'analog' },
      { id: 'CTRL', label: '5:CTL', x: 118, y: 70, side: 'right', role: 'analog' },
    ],
  },
  {
    kind: 'led-red',
    name: 'LED (Red)',
    category: 'Outputs',
    description: 'Standard 5mm red light-emitting diode. Use a series resistor.',
    width: 88,
    height: 64,
    defaultLabel: 'LED1',
    keywords: ['led', 'light', 'diode', 'red', 'output'],
    pins: [
      { id: 'A', label: '+', x: 0, y: 32, side: 'left', role: 'passive' },
      { id: 'K', label: '−', x: 88, y: 32, side: 'right', role: 'ground' },
    ],
  },
  {
    kind: 'led-cyan',
    name: 'LED (Cyan)',
    category: 'Outputs',
    description: 'Standard 5mm cyan/blue indicator LED. Use a series resistor.',
    width: 88,
    height: 64,
    defaultLabel: 'LED2',
    keywords: ['led', 'light', 'diode', 'cyan', 'blue', 'output'],
    pins: [
      { id: 'A', label: '+', x: 0, y: 32, side: 'left', role: 'passive' },
      { id: 'K', label: '−', x: 88, y: 32, side: 'right', role: 'ground' },
    ],
  },
  {
    kind: 'led-green',
    name: 'LED (Green)',
    category: 'Outputs',
    description: 'Standard 5mm green status LED. Use a series resistor.',
    width: 88,
    height: 64,
    defaultLabel: 'LED3',
    keywords: ['led', 'light', 'diode', 'green', 'output'],
    pins: [
      { id: 'A', label: '+', x: 0, y: 32, side: 'left', role: 'passive' },
      { id: 'K', label: '−', x: 88, y: 32, side: 'right', role: 'ground' },
    ],
  },
  {
    kind: 'led-yellow',
    name: 'LED (Yellow)',
    category: 'Outputs',
    description: 'Standard 5mm amber/yellow warning LED. Use a series resistor.',
    width: 88,
    height: 64,
    defaultLabel: 'LED4',
    keywords: ['led', 'light', 'diode', 'yellow', 'amber', 'output'],
    pins: [
      { id: 'A', label: '+', x: 0, y: 32, side: 'left', role: 'passive' },
      { id: 'K', label: '−', x: 88, y: 32, side: 'right', role: 'ground' },
    ],
  },
  {
    kind: 'buzzer',
    name: 'Piezo Buzzer',
    category: 'Outputs',
    description: 'Audible alert transducer driven by digital/PWM tone signals.',
    width: 86,
    height: 78,
    defaultLabel: 'BZ1',
    keywords: ['buzzer', 'piezo', 'sound', 'speaker', 'audio', 'tone'],
    pins: [
      { id: 'POS', label: '+', x: 24, y: 78, side: 'bottom', role: 'signal' },
      { id: 'NEG', label: '-', x: 62, y: 78, side: 'bottom', role: 'ground' },
    ],
  },
  {
    kind: 'servo',
    name: 'SG90 Micro Servo',
    category: 'Outputs',
    description: 'Compact 180° positional hobby servo motor driven by 50Hz PWM.',
    width: 118,
    height: 82,
    defaultLabel: 'SRV1',
    keywords: ['servo', 'motor', 'sg90', 'pwm', 'actuator', 'robotics'],
    pins: [
      { id: 'PWM', label: 'SIG', x: 26, y: 82, side: 'bottom', role: 'pwm' },
      { id: 'VCC', label: '5V', x: 59, y: 82, side: 'bottom', role: 'power' },
      { id: 'GND', label: 'GND', x: 92, y: 82, side: 'bottom', role: 'ground' },
    ],
  },
  {
    kind: 'oled-display',
    name: 'OLED Display (0.96" I2C)',
    category: 'Displays',
    description: '128×64 monochrome I2C OLED screen module (VCC, GND, SCL, SDA).',
    width: 132,
    height: 98,
    defaultLabel: 'OLED1',
    keywords: ['display', 'oled', 'screen', 'i2c', 'ssd1306', '128x64'],
    pins: [
      { id: 'GND', label: 'GND', x: 22, y: 0, side: 'top', role: 'ground' },
      { id: 'VCC', label: 'VCC', x: 50, y: 0, side: 'top', role: 'power' },
      { id: 'SCL', label: 'SCL', x: 80, y: 0, side: 'top', role: 'signal' },
      { id: 'SDA', label: 'SDA', x: 110, y: 0, side: 'top', role: 'signal' },
    ],
  },
  {
    kind: 'lcd-16x2',
    name: '16×2 Character LCD',
    category: 'Displays',
    description: 'Classic green backlit alphanumeric LCD with I2C backpack pins.',
    width: 198,
    height: 92,
    defaultLabel: 'LCD1',
    keywords: ['display', 'lcd', 'screen', '16x2', 'i2c', 'hd44780'],
    pins: [
      { id: 'GND', label: 'GND', x: 40, y: 92, side: 'bottom', role: 'ground' },
      { id: 'VCC', label: '5V', x: 78, y: 92, side: 'bottom', role: 'power' },
      { id: 'SDA', label: 'SDA', x: 120, y: 92, side: 'bottom', role: 'signal' },
      { id: 'SCL', label: 'SCL', x: 158, y: 92, side: 'bottom', role: 'signal' },
    ],
  },
  {
    kind: 'push-button',
    name: 'Push Button',
    category: 'Inputs',
    description: 'Momentary tactile switch for digital input with pull-up or pull-down.',
    width: 94,
    height: 68,
    defaultLabel: 'SW1',
    keywords: ['button', 'switch', 'tactile', 'input', 'push'],
    pins: [
      { id: 'SIG', label: 'SIG', x: 0, y: 34, side: 'left', role: 'signal' },
      { id: 'GND', label: 'GND', x: 94, y: 34, side: 'right', role: 'ground' },
    ],
  },
  {
    kind: 'toggle-switch',
    name: 'Slide Switch (SPDT)',
    category: 'Inputs',
    description: 'Two-position latching SPDT slide switch for mode or power select.',
    width: 96,
    height: 58,
    defaultLabel: 'TSW1',
    keywords: ['switch', 'slide', 'toggle', 'spdt', 'input'],
    pins: [
      { id: 'P1', label: 'A', x: 20, y: 58, side: 'bottom', role: 'passive' },
      { id: 'COM', label: 'COM', x: 48, y: 58, side: 'bottom', role: 'signal' },
      { id: 'P2', label: 'B', x: 76, y: 58, side: 'bottom', role: 'passive' },
    ],
  },
  {
    kind: 'potentiometer',
    name: 'Potentiometer (10kΩ)',
    category: 'Inputs',
    description: 'Rotary variable resistor outputting an adjustable analog voltage.',
    width: 108,
    height: 78,
    defaultLabel: 'POT1',
    keywords: ['pot', 'potentiometer', 'knob', 'analog', 'dial', 'variable'],
    pins: [
      { id: 'VCC', label: 'VCC', x: 20, y: 78, side: 'bottom', role: 'power' },
      { id: 'WIPER', label: 'OUT', x: 54, y: 78, side: 'bottom', role: 'analog' },
      { id: 'GND', label: 'GND', x: 88, y: 78, side: 'bottom', role: 'ground' },
    ],
  },
  {
    kind: 'dht22',
    name: 'DHT22 Sensor',
    category: 'Sensors',
    description: 'Digital temperature and humidity sensor module (3.3V–5V).',
    width: 104,
    height: 82,
    defaultLabel: 'DHT1',
    keywords: ['sensor', 'temperature', 'humidity', 'dht22', 'dht11'],
    pins: [
      { id: 'VCC', label: 'VCC', x: 22, y: 82, side: 'bottom', role: 'power' },
      { id: 'DATA', label: 'DATA', x: 52, y: 82, side: 'bottom', role: 'signal' },
      { id: 'GND', label: 'GND', x: 82, y: 82, side: 'bottom', role: 'ground' },
    ],
  },
  {
    kind: 'hc-sr04',
    name: 'Ultrasonic (HC-SR04)',
    category: 'Sensors',
    description: 'Non-contact distance sensor. Note: ECHO outputs 5V (use divider on 3.3V MCUs).',
    width: 132,
    height: 76,
    defaultLabel: 'US1',
    keywords: ['sensor', 'ultrasonic', 'distance', 'sonar', 'hc-sr04'],
    pins: [
      { id: 'VCC', label: 'VCC', x: 20, y: 76, side: 'bottom', role: 'power' },
      { id: 'TRIG', label: 'TRIG', x: 50, y: 76, side: 'bottom', role: 'signal' },
      { id: 'ECHO', label: 'ECHO', x: 82, y: 76, side: 'bottom', role: 'signal' },
      { id: 'GND', label: 'GND', x: 112, y: 76, side: 'bottom', role: 'ground' },
    ],
  },
  {
    kind: 'ldr',
    name: 'Light Sensor (LDR)',
    category: 'Sensors',
    description: 'Photoresistor module changing resistance with ambient light level.',
    width: 102,
    height: 68,
    defaultLabel: 'LDR1',
    keywords: ['sensor', 'light', 'ldr', 'photoresistor', 'analog'],
    pins: [
      { id: 'P1', label: 'A', x: 0, y: 34, side: 'left', role: 'passive' },
      { id: 'P2', label: 'B', x: 102, y: 34, side: 'right', role: 'analog' },
    ],
  },
  {
    kind: 'pir-sensor',
    name: 'PIR Motion (HC-SR501)',
    category: 'Sensors',
    description: 'Passive infrared motion detector with white Fresnel dome.',
    width: 116,
    height: 92,
    defaultLabel: 'PIR1',
    keywords: ['sensor', 'motion', 'pir', 'infrared', 'hc-sr501'],
    pins: [
      { id: 'VCC', label: 'VCC', x: 24, y: 92, side: 'bottom', role: 'power' },
      { id: 'OUT', label: 'OUT', x: 58, y: 92, side: 'bottom', role: 'signal' },
      { id: 'GND', label: 'GND', x: 92, y: 92, side: 'bottom', role: 'ground' },
    ],
  },
  {
    kind: 'arduino-nano',
    name: 'Arduino Nano V3',
    category: 'Boards',
    description: 'Compact breadboard-friendly ATmega328P microcontroller board (5V logic).',
    width: 158,
    height: 76,
    defaultLabel: 'NANO1',
    keywords: ['board', 'arduino', 'nano', 'atmega328p', '5v', 'mini-usb', 'compact'],
    pins: [
      { id: 'D2', label: 'D2', x: 24, y: 0, side: 'top', role: 'digital' },
      { id: 'D3', label: 'D3', x: 54, y: 0, side: 'top', role: 'pwm' },
      { id: 'D5', label: 'D5', x: 84, y: 0, side: 'top', role: 'pwm' },
      { id: 'D13', label: 'D13', x: 114, y: 0, side: 'top', role: 'digital' },
      { id: 'GND_T', label: 'GND', x: 140, y: 0, side: 'top', role: 'ground' },
      { id: '5V', label: '5V', x: 24, y: 76, side: 'bottom', role: 'power' },
      { id: '3V3', label: '3V3', x: 54, y: 76, side: 'bottom', role: 'power' },
      { id: 'A0', label: 'A0', x: 84, y: 76, side: 'bottom', role: 'analog' },
      { id: 'A4', label: 'SDA', x: 114, y: 76, side: 'bottom', role: 'signal' },
      { id: 'A5', label: 'SCL', x: 140, y: 76, side: 'bottom', role: 'signal' },
    ],
  },
  {
    kind: 'breadboard-full',
    name: 'Full Breadboard (White 830-pt)',
    category: 'Prototyping',
    description: 'Full-size 830-point white solderless lab breadboard with dual split power rails.',
    width: 344,
    height: 122,
    defaultLabel: 'BBF1',
    keywords: ['breadboard', 'full', '830', 'white', 'lab', 'proto', 'power', 'rails'],
    pins: [
      { id: 'VCC_L', label: '+', x: 0, y: 20, side: 'left', role: 'power' },
      { id: 'GND_L', label: '−', x: 0, y: 102, side: 'left', role: 'ground' },
      { id: 'ROW_A', label: 'A1', x: 70, y: 0, side: 'top', role: 'passive' },
      { id: 'ROW_B', label: 'B15', x: 172, y: 0, side: 'top', role: 'passive' },
      { id: 'ROW_C', label: 'C30', x: 274, y: 0, side: 'top', role: 'passive' },
      { id: 'VCC_R', label: '+', x: 344, y: 20, side: 'right', role: 'power' },
      { id: 'GND_R', label: '−', x: 344, y: 102, side: 'right', role: 'ground' },
    ],
  },
  {
    kind: 'ceramic-capacitor',
    name: 'Ceramic Cap (100nF)',
    category: 'Passives',
    description: 'Non-polarized amber 104 ceramic disc capacitor for noise decoupling.',
    width: 82,
    height: 62,
    defaultLabel: 'CC1',
    keywords: ['capacitor', 'ceramic', '100nf', '104', 'decoupling', 'filter', 'passive'],
    pins: [
      { id: 'P1', label: '1', x: 0, y: 31, side: 'left', role: 'passive' },
      { id: 'P2', label: '2', x: 82, y: 31, side: 'right', role: 'passive' },
    ],
  },
  {
    kind: 'inductor',
    name: 'Axial Inductor (100µH)',
    category: 'Passives',
    description: 'Through-hole axial RF choke / filter inductor for power & signal circuits.',
    width: 112,
    height: 48,
    defaultLabel: 'L1',
    keywords: ['inductor', 'choke', 'coil', '100uh', 'filter', 'passive', 'rf'],
    pins: [
      { id: 'P1', label: '1', x: 0, y: 24, side: 'left', role: 'passive' },
      { id: 'P2', label: '2', x: 112, y: 24, side: 'right', role: 'passive' },
    ],
  },
  {
    kind: 'relay-module',
    name: '5V Relay Module',
    category: 'Passives',
    description: 'Single-channel Songle 5V electromechanical relay breakout with screw terminals.',
    width: 128,
    height: 86,
    defaultLabel: 'RLY1',
    keywords: ['relay', 'switch', '5v', 'songle', 'coil', 'no', 'nc', 'com'],
    pins: [
      { id: 'VCC', label: 'VCC', x: 0, y: 22, side: 'left', role: 'power' },
      { id: 'GND', label: 'GND', x: 0, y: 44, side: 'left', role: 'ground' },
      { id: 'IN', label: 'IN', x: 0, y: 66, side: 'left', role: 'signal' },
      { id: 'NO', label: 'NO', x: 128, y: 22, side: 'right', role: 'passive' },
      { id: 'COM', label: 'COM', x: 128, y: 44, side: 'right', role: 'passive' },
      { id: 'NC', label: 'NC', x: 128, y: 66, side: 'right', role: 'passive' },
    ],
  },
  {
    kind: 'coin-cell',
    name: 'CR2032 Coin Cell (3V)',
    category: 'Power',
    description: '3V lithium coin cell battery inside a compact PCB holder.',
    width: 92,
    height: 92,
    defaultLabel: 'BAT2',
    keywords: ['battery', 'coin', 'cr2032', '3v', 'lithium', 'power', 'cell'],
    pins: [
      { id: 'POS', label: '+', x: 0, y: 46, side: 'left', role: 'power' },
      { id: 'NEG', label: '−', x: 92, y: 46, side: 'right', role: 'ground' },
    ],
  },
  {
    kind: 'buck-converter',
    name: 'LM2596 Buck Converter',
    category: 'Power',
    description: 'Adjustable step-down DC-DC voltage regulator module with multi-turn trimmer.',
    width: 152,
    height: 84,
    defaultLabel: 'REG1',
    keywords: ['buck', 'lm2596', 'dc-dc', 'step-down', 'regulator', 'power', 'supply'],
    pins: [
      { id: 'IN_POS', label: 'IN+', x: 0, y: 22, side: 'left', role: 'power' },
      { id: 'IN_NEG', label: 'IN−', x: 0, y: 62, side: 'left', role: 'ground' },
      { id: 'OUT_POS', label: 'OUT+', x: 152, y: 22, side: 'right', role: 'power' },
      { id: 'OUT_NEG', label: 'OUT−', x: 152, y: 62, side: 'right', role: 'ground' },
    ],
  },
  {
    kind: 'mosfet',
    name: 'MOSFET (IRLZ44N TO-220)',
    category: 'Semiconductors',
    description: 'Logic-level N-Channel power MOSFET in TO-220 heatsink package (G, D, S).',
    width: 96,
    height: 88,
    defaultLabel: 'Q2',
    keywords: ['mosfet', 'irlz44n', 'to-220', 'n-channel', 'transistor', 'pwm', 'power'],
    pins: [
      { id: 'G', label: 'G', x: 20, y: 88, side: 'bottom', role: 'signal' },
      { id: 'D', label: 'D', x: 48, y: 88, side: 'bottom', role: 'passive' },
      { id: 'S', label: 'S', x: 76, y: 88, side: 'bottom', role: 'ground' },
    ],
  },
  {
    kind: 'op-amp',
    name: 'Op-Amp IC (LM358 DIP-8)',
    category: 'Semiconductors',
    description: 'Dual general-purpose operational amplifier integrated circuit.',
    width: 118,
    height: 82,
    defaultLabel: 'U2',
    keywords: ['opamp', 'op-amp', 'lm358', 'amplifier', 'ic', 'dip8', 'analog'],
    pins: [
      { id: 'OUT1', label: '1:OUT', x: 0, y: 18, side: 'left', role: 'analog' },
      { id: 'IN1N', label: '2:IN−', x: 0, y: 36, side: 'left', role: 'analog' },
      { id: 'IN1P', label: '3:IN+', x: 0, y: 54, side: 'left', role: 'analog' },
      { id: 'GND', label: '4:GND', x: 0, y: 70, side: 'left', role: 'ground' },
      { id: 'VCC', label: '8:VCC', x: 118, y: 18, side: 'right', role: 'power' },
      { id: 'OUT2', label: '7:OUT', x: 118, y: 36, side: 'right', role: 'analog' },
      { id: 'IN2N', label: '6:IN−', x: 118, y: 54, side: 'right', role: 'analog' },
      { id: 'IN2P', label: '5:IN+', x: 118, y: 70, side: 'right', role: 'analog' },
    ],
  },
  {
    kind: 'voltage-regulator',
    name: '5V Regulator (L7805CV)',
    category: 'Semiconductors',
    description: 'Classic linear 5V fixed voltage regulator in TO-220 package (IN, GND, OUT).',
    width: 96,
    height: 88,
    defaultLabel: 'VR1',
    keywords: ['regulator', '7805', 'l7805cv', '5v', 'linear', 'to-220', 'power'],
    pins: [
      { id: 'IN', label: 'IN', x: 20, y: 88, side: 'bottom', role: 'power' },
      { id: 'GND', label: 'GND', x: 48, y: 88, side: 'bottom', role: 'ground' },
      { id: 'OUT', label: 'OUT', x: 76, y: 88, side: 'bottom', role: 'power' },
    ],
  },
  {
    kind: 'rgb-led',
    name: 'RGB LED (4-Pin)',
    category: 'Outputs',
    description: '5mm frosted common-cathode RGB LED for color-mixing PWM output.',
    width: 98,
    height: 76,
    defaultLabel: 'RGB1',
    keywords: ['rgb', 'led', 'color', 'pwm', 'frosted', 'common-cathode', 'output'],
    pins: [
      { id: 'R', label: 'R', x: 16, y: 76, side: 'bottom', role: 'pwm' },
      { id: 'K', label: '−', x: 38, y: 76, side: 'bottom', role: 'ground' },
      { id: 'G', label: 'G', x: 60, y: 76, side: 'bottom', role: 'pwm' },
      { id: 'B', label: 'B', x: 82, y: 76, side: 'bottom', role: 'pwm' },
    ],
  },
  {
    kind: 'dc-motor',
    name: 'DC Hobby Motor (130)',
    category: 'Outputs',
    description: 'Standard brushed cylindrical 3–6V DC motor with rotating shaft & hub.',
    width: 112,
    height: 78,
    defaultLabel: 'M1',
    keywords: ['motor', 'dc', 'brushed', 'fan', 'actuator', 'robotics', 'output'],
    pins: [
      { id: 'POS', label: '+', x: 0, y: 26, side: 'left', role: 'power' },
      { id: 'NEG', label: '−', x: 0, y: 52, side: 'left', role: 'ground' },
    ],
  },
  {
    kind: 'stepper-motor',
    name: 'Stepper Motor (28BYJ-48)',
    category: 'Outputs',
    description: '5V geared unipolar stepper motor with 5-pin control header.',
    width: 114,
    height: 102,
    defaultLabel: 'STP1',
    keywords: ['stepper', 'motor', '28byj-48', 'uln2003', 'robotics', 'actuator'],
    pins: [
      { id: 'IN1', label: 'IN1', x: 18, y: 102, side: 'bottom', role: 'digital' },
      { id: 'IN2', label: 'IN2', x: 38, y: 102, side: 'bottom', role: 'digital' },
      { id: 'IN3', label: 'IN3', x: 58, y: 102, side: 'bottom', role: 'digital' },
      { id: 'IN4', label: 'IN4', x: 78, y: 102, side: 'bottom', role: 'digital' },
      { id: 'VCC', label: '5V', x: 96, y: 102, side: 'bottom', role: 'power' },
    ],
  },
  {
    kind: 'seven-segment',
    name: '7-Segment Display',
    category: 'Displays',
    description: 'Single-digit red LED 7-segment numeric module with decimal point.',
    width: 88,
    height: 108,
    defaultLabel: 'DISP1',
    keywords: ['display', '7-segment', 'seven', 'segment', 'digit', 'led', 'numeric'],
    pins: [
      { id: 'A', label: 'A', x: 16, y: 0, side: 'top', role: 'digital' },
      { id: 'B', label: 'B', x: 36, y: 0, side: 'top', role: 'digital' },
      { id: 'COM_T', label: 'COM', x: 56, y: 0, side: 'top', role: 'ground' },
      { id: 'F', label: 'F', x: 74, y: 0, side: 'top', role: 'digital' },
      { id: 'E', label: 'E', x: 16, y: 108, side: 'bottom', role: 'digital' },
      { id: 'D', label: 'D', x: 36, y: 108, side: 'bottom', role: 'digital' },
      { id: 'C', label: 'C', x: 56, y: 108, side: 'bottom', role: 'digital' },
      { id: 'DP', label: 'DP', x: 74, y: 108, side: 'bottom', role: 'digital' },
    ],
  },
  {
    kind: 'joystick',
    name: 'Analog Joystick (XY)',
    category: 'Inputs',
    description: 'Dual-axis analog potentiometer thumb joystick with push-click button.',
    width: 112,
    height: 104,
    defaultLabel: 'JOY1',
    keywords: ['joystick', 'thumb', 'analog', 'xy', 'controller', 'input', 'gamepad'],
    pins: [
      { id: 'GND', label: 'GND', x: 16, y: 104, side: 'bottom', role: 'ground' },
      { id: 'VCC', label: '5V', x: 36, y: 104, side: 'bottom', role: 'power' },
      { id: 'VRX', label: 'VRx', x: 56, y: 104, side: 'bottom', role: 'analog' },
      { id: 'VRY', label: 'VRy', x: 76, y: 104, side: 'bottom', role: 'analog' },
      { id: 'SW', label: 'SW', x: 96, y: 104, side: 'bottom', role: 'digital' },
    ],
  },
  {
    kind: 'keypad-4x4',
    name: '4×4 Matrix Keypad',
    category: 'Inputs',
    description: '16-key membrane matrix keypad (0–9, A–D, *, #) with 8 row/column pins.',
    width: 118,
    height: 132,
    defaultLabel: 'KP1',
    keywords: ['keypad', '4x4', 'matrix', 'membrane', 'keyboard', 'input', 'pin'],
    pins: [
      { id: 'R1', label: 'R1', x: 14, y: 132, side: 'bottom', role: 'digital' },
      { id: 'R2', label: 'R2', x: 28, y: 132, side: 'bottom', role: 'digital' },
      { id: 'R3', label: 'R3', x: 42, y: 132, side: 'bottom', role: 'digital' },
      { id: 'R4', label: 'R4', x: 56, y: 132, side: 'bottom', role: 'digital' },
      { id: 'C1', label: 'C1', x: 70, y: 132, side: 'bottom', role: 'digital' },
      { id: 'C2', label: 'C2', x: 84, y: 132, side: 'bottom', role: 'digital' },
      { id: 'C3', label: 'C3', x: 98, y: 132, side: 'bottom', role: 'digital' },
      { id: 'C4', label: 'C4', x: 110, y: 132, side: 'bottom', role: 'digital' },
    ],
  },
  {
    kind: 'soil-sensor',
    name: 'Soil Moisture Probe',
    category: 'Sensors',
    description: 'Resistive/capacitive dual-prong fork sensor for plant & irrigation projects.',
    width: 78,
    height: 122,
    defaultLabel: 'SOIL1',
    keywords: ['sensor', 'soil', 'moisture', 'plant', 'water', 'analog', 'garden'],
    pins: [
      { id: 'VCC', label: 'VCC', x: 18, y: 0, side: 'top', role: 'power' },
      { id: 'GND', label: 'GND', x: 39, y: 0, side: 'top', role: 'ground' },
      { id: 'AO', label: 'AO', x: 60, y: 0, side: 'top', role: 'analog' },
    ],
  },
  {
    kind: 'mpu6050',
    name: 'MPU-6050 IMU (6-Axis)',
    category: 'Sensors',
    description: 'I2C 3-axis gyroscope & 3-axis accelerometer breakout module (GY-521).',
    width: 112,
    height: 76,
    defaultLabel: 'IMU1',
    keywords: ['sensor', 'imu', 'mpu6050', 'gyro', 'accelerometer', 'i2c', 'gy-521'],
    pins: [
      { id: 'VCC', label: 'VCC', x: 18, y: 0, side: 'top', role: 'power' },
      { id: 'GND', label: 'GND', x: 42, y: 0, side: 'top', role: 'ground' },
      { id: 'SCL', label: 'SCL', x: 68, y: 0, side: 'top', role: 'signal' },
      { id: 'SDA', label: 'SDA', x: 94, y: 0, side: 'top', role: 'signal' },
    ],
  },
];

export const COMPONENT_MAP: Record<ComponentKind, ComponentDefinition> = Object.fromEntries(
  COMPONENT_LIBRARY.map((def) => [def.kind, def])
) as Record<ComponentKind, ComponentDefinition>;

export function getComponentDefinition(kind: ComponentKind): ComponentDefinition {
  return COMPONENT_MAP[kind];
}

export function snapToGrid(value: number, enabled: boolean, gridSize = GRID_SIZE): number {
  if (!enabled) return Math.round(value);
  return Math.round(value / gridSize) * gridSize;
}

export function filterComponentLibrary(query: string, category?: string): ComponentDefinition[] {
  const q = query.trim().toLowerCase();
  return COMPONENT_LIBRARY.filter((item) => {
    if (category && category !== 'All' && item.category !== category) {
      return false;
    }
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.keywords.some((kw) => kw.includes(q))
    );
  });
}

export function generateComponentLabel(kind: ComponentKind, existing: CircuitComponent[]): string {
  const def = COMPONENT_MAP[kind];
  const prefix = def.defaultLabel.replace(/\d+$/, '');
  let maxIndex = 0;
  for (const item of existing) {
    if (item.label.startsWith(prefix)) {
      const suffix = item.label.slice(prefix.length);
      const parsed = Number(suffix);
      if (Number.isInteger(parsed) && parsed > maxIndex) {
        maxIndex = parsed;
      }
    }
  }
  return `${prefix}${maxIndex + 1}`;
}

export function getAbsolutePinPosition(
  component: CircuitComponent,
  pinId: string
): { x: number; y: number; label: string } | null {
  const def = COMPONENT_MAP[component.kind];
  if (!def) return null;
  const pin = def.pins.find((p) => p.id === pinId);
  if (!pin) return null;
  return {
    x: component.x + pin.x,
    y: component.y + pin.y,
    label: pin.label,
  };
}

export function isSameWireEndpoint(
  wire: WireConnection,
  fromComponentId: string,
  fromPinId: string,
  toComponentId: string,
  toPinId: string
): boolean {
  const direct =
    wire.fromComponentId === fromComponentId &&
    wire.fromPinId === fromPinId &&
    wire.toComponentId === toComponentId &&
    wire.toPinId === toPinId;
  const reverse =
    wire.fromComponentId === toComponentId &&
    wire.fromPinId === toPinId &&
    wire.toComponentId === fromComponentId &&
    wire.toPinId === fromPinId;
  return direct || reverse;
}

export function canAddWire(
  wires: WireConnection[],
  fromComponentId: string,
  fromPinId: string,
  toComponentId: string,
  toPinId: string
): { ok: boolean; reason?: string } {
  if (fromComponentId === toComponentId && fromPinId === toPinId) {
    return { ok: false, reason: 'Cannot connect a pin directly to itself.' };
  }
  const duplicate = wires.some((w) => isSameWireEndpoint(w, fromComponentId, fromPinId, toComponentId, toPinId));
  if (duplicate) {
    return { ok: false, reason: 'A wire already connects those two pins.' };
  }
  return { ok: true };
}

export function removeComponentAndWires(
  components: CircuitComponent[],
  wires: WireConnection[],
  componentId: string
): { components: CircuitComponent[]; wires: WireConnection[] } {
  return {
    components: components.filter((c) => c.id !== componentId),
    wires: wires.filter((w) => w.fromComponentId !== componentId && w.toComponentId !== componentId),
  };
}

export function buildCircuitSummary(components: CircuitComponent[], wires: WireConnection[]): string {
  if (components.length === 0) {
    return 'Empty circuit canvas (0 components, 0 wires).';
  }
  const byId = new Map(components.map((c) => [c.id, c]));
  const compLines = components.map((c) => {
    const def = COMPONENT_MAP[c.kind];
    return `- ${c.label}: ${def ? def.name : c.kind}`;
  });
  const wireLines = wires.map((w) => {
    const fromComp = byId.get(w.fromComponentId);
    const toComp = byId.get(w.toComponentId);
    const fromPin = fromComp ? getAbsolutePinPosition(fromComp, w.fromPinId)?.label ?? w.fromPinId : w.fromPinId;
    const toPin = toComp ? getAbsolutePinPosition(toComp, w.toPinId)?.label ?? w.toPinId : w.toPinId;
    return `- ${fromComp?.label ?? '?'}.${fromPin} <-> ${toComp?.label ?? '?'}.${toPin}`;
  });
  return [
    `Components (${components.length}):`,
    ...compLines,
    `Visual Wires (${wires.length}):`,
    ...(wireLines.length > 0 ? wireLines : ['- No wires connected yet']),
  ].join('\n');
}

export function computeWirePath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  if (dx >= dy) {
    const midX = x1 + (x2 - x1) / 2;
    return `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
  }
  const midY = y1 + (y2 - y1) / 2;
  return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
}
