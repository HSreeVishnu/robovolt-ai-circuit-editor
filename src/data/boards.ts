import type { BoardId, BoardSpec, TemplateId } from '../types';

export const BOARD_ORDER: BoardId[] = ['arduino-uno', 'esp32', 'rpi-pico', 'raspberry-pi-5'];

export const TEMPLATE_ORDER: TemplateId[] = ['led-blink', 'button-input', 'sensor-reading'];

export const BOARDS: Record<BoardId, BoardSpec> = {
  'arduino-uno': {
    id: 'arduino-uno',
    name: 'Arduino Uno',
    shortName: 'Uno (ATmega328P)',
    mcu: 'ATmega328P (8-bit AVR)',
    logicVoltage: '5V logic',
    clockSpeed: '16 MHz',
    defaultLedPin: 'D13',
    defaultButtonPin: 'D2',
    defaultSensorPin: 'A0',
    frameworkNote: 'Standard Arduino C++ sketch (setup / loop).',
    assumptions: [
      'Digital I/O operates at 5V TTL logic — use a series resistor (220Ω–330Ω) with standard LEDs.',
      'Analog inputs A0–A5 read 0–5V using a 10-bit ADC (values 0–1023).',
      'Do not exceed 20 mA continuous current on a single GPIO pin.',
    ],
    pinMappings: [
      { pin: 'D13 / LED_BUILTIN', function: 'Digital I/O / Onboard LED', notes: 'Safe starter output pin.' },
      { pin: 'D2', function: 'Digital I/O / INT0', notes: 'Supports external interrupts; works well with INPUT_PULLUP.' },
      { pin: 'D3, D5, D6, D9–D11', function: 'PWM Output', notes: '8-bit analogWrite() pins.' },
      { pin: 'A0–A5', function: 'Analog Input', notes: '10-bit ADC (0–1023 for 0–5V).' },
      { pin: '5V / 3.3V / GND', function: 'Power Rails', notes: 'Board reference power and ground.' },
    ],
    templates: {
      'led-blink': {
        label: 'LED Blink',
        description: 'Alternates an LED on pin D13 every 500 ms.',
        fileName: 'main.ino',
        code: `// RoboVolt Starter — Arduino Uno (5V logic)
// Example: LED Blink on Digital Pin 13
// Wiring assumption:
//   D13 -> 220 ohm resistor -> LED anode (+)
//   LED cathode (-) -> GND
// Note: Review pin assignments before flashing in Arduino IDE or PlatformIO.

const int LED_PIN = 13;        // Onboard LED and header pin D13
const unsigned long INTERVAL_MS = 500;

void setup() {
  // Configure D13 as a digital output
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Arduino Uno LED Blink sketch initialized.");
}

void loop() {
  digitalWrite(LED_PIN, HIGH); // Drive pin D13 to 5V (LED on)
  Serial.println("LED: ON");
  delay(INTERVAL_MS);

  digitalWrite(LED_PIN, LOW);  // Drive pin D13 to 0V (LED off)
  Serial.println("LED: OFF");
  delay(INTERVAL_MS);
}
`,
      },
      'button-input': {
        label: 'Button Input',
        description: 'Reads a momentary push button with internal pull-up to control an LED.',
        fileName: 'main.ino',
        code: `// RoboVolt Starter — Arduino Uno (5V logic)
// Example: Push Button Input (Active-LOW using INPUT_PULLUP)
// Wiring assumption:
//   D2  -> One leg of push button
//   GND -> Opposite leg of push button
//   D13 -> 220 ohm resistor -> LED anode (+), cathode (-) -> GND

const int BUTTON_PIN = 2;
const int LED_PIN = 13;

int lastButtonState = HIGH;

void setup() {
  // Internal pull-up keeps D2 HIGH when released, LOW when pressed
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Ready. Press button connected to D2 and GND.");
}

void loop() {
  int buttonState = digitalRead(BUTTON_PIN);

  // Simple state-change check to avoid flooding the serial output
  if (buttonState != lastButtonState) {
    delay(25); // Basic debounce delay
    buttonState = digitalRead(BUTTON_PIN);

    if (buttonState == LOW) {
      digitalWrite(LED_PIN, HIGH);
      Serial.println("Button pressed -> LED ON");
    } else {
      digitalWrite(LED_PIN, LOW);
      Serial.println("Button released -> LED OFF");
    }
    lastButtonState = buttonState;
  }
}
`,
      },
      'sensor-reading': {
        label: 'Sensor Reading',
        description: 'Reads a 10-bit analog sensor or potentiometer on pin A0.',
        fileName: 'main.ino',
        code: `// RoboVolt Starter — Arduino Uno (5V logic)
// Example: Analog Sensor / Potentiometer Reading on A0
// Wiring assumption:
//   Potentiometer outer pins -> 5V and GND
//   Potentiometer wiper (middle) -> A0
//   Optional indicator LED: D9 (PWM) -> 220 ohm -> LED -> GND

const int SENSOR_PIN = A0;
const int PWM_LED_PIN = 9;
const float VREF = 5.0; // Arduino Uno default ADC reference voltage

void setup() {
  pinMode(PWM_LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Reading analog values from A0 (10-bit: 0..1023)...");
}

void loop() {
  int rawValue = analogRead(SENSOR_PIN);
  float voltage = (rawValue / 1023.0) * VREF;

  // Map 10-bit ADC (0..1023) to 8-bit PWM brightness (0..255)
  int brightness = map(rawValue, 0, 1023, 0, 255);
  analogWrite(PWM_LED_PIN, brightness);

  Serial.print("Raw: ");
  Serial.print(rawValue);
  Serial.print(" | Voltage: ");
  Serial.print(voltage, 2);
  Serial.print(" V | PWM: ");
  Serial.println(brightness);

  delay(250);
}
`,
      },
    },
  },

  esp32: {
    id: 'esp32',
    name: 'ESP32',
    shortName: 'ESP32 DevKit',
    mcu: 'ESP32-WROOM (Dual-core Xtensa)',
    logicVoltage: '3.3V logic (NOT 5V tolerant)',
    clockSpeed: '240 MHz',
    defaultLedPin: 'GPIO2',
    defaultButtonPin: 'GPIO4',
    defaultSensorPin: 'GPIO34',
    frameworkNote: 'Arduino-ESP32 C++ core (recommended starter). Also compatible with ESP-IDF.',
    assumptions: [
      'All GPIOs use 3.3V logic and are NOT 5V tolerant. Use level shifting or voltage dividers for 5V sensors.',
      'GPIO34–GPIO39 are input-only pins and do NOT have internal pull-up or pull-down resistors.',
      'ADC reads 12-bit values (0–4095) across ~0–3.3V; Wi-Fi use conflicts with ADC2 pins.',
    ],
    pinMappings: [
      { pin: 'GPIO2', function: 'Digital I/O / Onboard LED', notes: 'Common DevKit V1 blue LED pin (varies by clone).' },
      { pin: 'GPIO4', function: 'Digital I/O / Pull-up', notes: 'Supports INPUT_PULLUP safely.' },
      { pin: 'GPIO16 / GPIO17', function: 'UART2 / General I/O', notes: 'Reliable general-purpose digital pins.' },
      { pin: 'GPIO34', function: 'ADC1_CH6 (Input Only)', notes: 'Safe analog input even when Wi-Fi is active; no pull-up.' },
      { pin: '3V3 / GND', function: 'Power Rails', notes: 'Do not feed 5V directly into GPIO pins.' },
    ],
    templates: {
      'led-blink': {
        label: 'LED Blink',
        description: 'Blinks GPIO2 (typical ESP32 DevKit onboard LED).',
        fileName: 'main.ino',
        code: `// RoboVolt Starter — ESP32 DevKit (3.3V logic)
// Example: LED Blink on GPIO2
// Wiring assumption:
//   GPIO2 -> 220 ohm resistor -> LED anode (+)
//   LED cathode (-) -> GND
// Warning: ESP32 GPIOs are 3.3V ONLY and not 5V tolerant.

const int LED_PIN = 2; // Common onboard LED on ESP32 DevKit V1
const unsigned long INTERVAL_MS = 500;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200); // ESP32 default monitor speed is commonly 115200 baud
  delay(100);
  Serial.println("ESP32 LED Blink started on GPIO2.");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("GPIO2: HIGH (3.3V)");
  delay(INTERVAL_MS);

  digitalWrite(LED_PIN, LOW);
  Serial.println("GPIO2: LOW (0V)");
  delay(INTERVAL_MS);
}
`,
      },
      'button-input': {
        label: 'Button Input',
        description: 'Uses GPIO4 with INPUT_PULLUP to toggle an LED on GPIO2.',
        fileName: 'main.ino',
        code: `// RoboVolt Starter — ESP32 DevKit (3.3V logic)
// Example: Debounced Push Button Toggle on GPIO4
// Wiring assumption:
//   GPIO4 -> Push button -> GND (uses internal pull-up)
//   GPIO2 -> 220 ohm resistor -> LED anode (+), cathode (-) -> GND
// Note: Avoid GPIO34-39 for buttons unless using an external pull-up resistor.

const int BUTTON_PIN = 4;
const int LED_PIN = 2;

bool ledState = false;
int lastStableState = HIGH;
int lastReading = HIGH;
unsigned long lastDebounceTime = 0;
const unsigned long DEBOUNCE_MS = 35;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  Serial.begin(115200);
  Serial.println("ESP32 button toggle ready on GPIO4.");
}

void loop() {
  int reading = digitalRead(BUTTON_PIN);

  if (reading != lastReading) {
    lastDebounceTime = millis();
  }

  if ((millis() - lastDebounceTime) > DEBOUNCE_MS) {
    if (reading != lastStableState) {
      lastStableState = reading;
      if (lastStableState == LOW) {
        ledState = !ledState;
        digitalWrite(LED_PIN, ledState ? HIGH : LOW);
        Serial.println(ledState ? "LED toggled ON" : "LED toggled OFF");
      }
    }
  }

  lastReading = reading;
}
`,
      },
      'sensor-reading': {
        label: 'Sensor Reading',
        description: 'Samples a 3.3V analog sensor on ADC1 pin GPIO34.',
        fileName: 'main.ino',
        code: `// RoboVolt Starter — ESP32 DevKit (3.3V logic)
// Example: Analog Sensor Reading on GPIO34 (ADC1_CH6)
// Wiring assumption:
//   Sensor/Potentiometer power -> 3V3 and GND (NEVER 5V directly!)
//   Analog output -> GPIO34 (input-only ADC1 pin; Wi-Fi safe)

const int SENSOR_PIN = 34;
const float VREF = 3.3;
const int ADC_MAX = 4095; // 12-bit ESP32 ADC

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  Serial.println("ESP32 ADC1 reader started on GPIO34 (0..4095).");
}

void loop() {
  int rawValue = analogRead(SENSOR_PIN);
  float estimatedVolts = (rawValue / (float)ADC_MAX) * VREF;

  Serial.print("Raw 12-bit: ");
  Serial.print(rawValue);
  Serial.print(" | Approx Voltage: ");
  Serial.print(estimatedVolts, 2);
  Serial.println(" V");

  delay(300);
}
`,
      },
    },
  },

  'rpi-pico': {
    id: 'rpi-pico',
    name: 'Raspberry Pi Pico',
    shortName: 'Pico (RP2040)',
    mcu: 'RP2040 (Dual-core ARM Cortex-M0+)',
    logicVoltage: '3.3V logic (NOT 5V tolerant)',
    clockSpeed: '133 MHz',
    defaultLedPin: 'GP25',
    defaultButtonPin: 'GP15',
    defaultSensorPin: 'GP26',
    frameworkNote: 'Arduino-Pico (Earle Philhower core) C++ starter. Pin numbers use GPx indices.',
    assumptions: [
      'RP2040 GPIO pins are strictly 3.3V and NOT 5V tolerant.',
      'On the standard Raspberry Pi Pico, the onboard LED is GP25 (Pico W uses CYW43 Wi-Fi chip instead).',
      'Only GP26 (ADC0), GP27 (ADC1), and GP28 (ADC2) support analog input on the header.',
    ],
    pinMappings: [
      { pin: 'GP25', function: 'Onboard LED (non-W Pico)', notes: 'Standard Pico only; use an external LED pin on Pico W.' },
      { pin: 'GP15', function: 'Digital I/O', notes: 'Convenient bottom corner pin for starter LED or button.' },
      { pin: 'GP26 / ADC0', function: 'Analog Input', notes: '12-bit ADC when analogReadResolution(12) is set.' },
      { pin: 'GP27 / ADC1', function: 'Analog Input', notes: 'Second analog header channel.' },
      { pin: '3V3(OUT) / GND', function: 'Power Rails', notes: '3.3V regulated supply for low-current sensors.' },
    ],
    templates: {
      'led-blink': {
        label: 'LED Blink',
        description: 'Blinks an external LED on GP15 (works on both Pico and Pico W).',
        fileName: 'main.ino',
        code: `// RoboVolt Starter — Raspberry Pi Pico / RP2040 (3.3V logic)
// Example: External LED Blink on GP15 (compatible with Pico & Pico W)
// Wiring assumption:
//   GP15 -> 220 ohm resistor -> LED anode (+)
//   LED cathode (-) -> GND
// Note: Standard Pico onboard LED is GP25 (LED_BUILTIN); Pico W routes it differently.

const int LED_PIN = 15; // GP15 (Physical pin 20)
const unsigned long INTERVAL_MS = 500;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("Raspberry Pi Pico LED Blink ready on GP15.");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("GP15: HIGH (3.3V)");
  delay(INTERVAL_MS);

  digitalWrite(LED_PIN, LOW);
  Serial.println("GP15: LOW (0V)");
  delay(INTERVAL_MS);
}
`,
      },
      'button-input': {
        label: 'Button Input',
        description: 'Reads a push button on GP14 with pull-up to drive GP15.',
        fileName: 'main.ino',
        code: `// RoboVolt Starter — Raspberry Pi Pico / RP2040 (3.3V logic)
// Example: Push Button on GP14 controlling LED on GP15
// Wiring assumption:
//   GP14 -> Push button -> GND (internal pull-up enabled)
//   GP15 -> 220 ohm resistor -> LED anode (+), cathode (-) -> GND

const int BUTTON_PIN = 14; // GP14 (Physical pin 19)
const int LED_PIN = 15;    // GP15 (Physical pin 20)

int previousState = HIGH;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("Pico button demo initialized (GP14 -> GP15).");
}

void loop() {
  int currentState = digitalRead(BUTTON_PIN);

  if (currentState != previousState) {
    delay(20); // Simple debounce wait
    currentState = digitalRead(BUTTON_PIN);

    bool pressed = (currentState == LOW);
    digitalWrite(LED_PIN, pressed ? HIGH : LOW);
    Serial.println(pressed ? "Button pressed" : "Button released");
    previousState = currentState;
  }
}
`,
      },
      'sensor-reading': {
        label: 'Sensor Reading',
        description: 'Reads a 3.3V analog voltage on GP26 (ADC0).',
        fileName: 'main.ino',
        code: `// RoboVolt Starter — Raspberry Pi Pico / RP2040 (3.3V logic)
// Example: Analog Sensor Reading on GP26 (ADC0)
// Wiring assumption:
//   Potentiometer/sensor VCC -> 3V3(OUT), GND -> GND
//   Signal/wiper -> GP26 (ADC0, Physical pin 31)
// Warning: Keep input voltage between 0V and 3.3V.

const int SENSOR_PIN = 26; // GP26 / ADC0
const float VREF = 3.3;

void setup() {
  Serial.begin(115200);
  analogReadResolution(12); // RP2040 native ADC resolution is 12-bit (0..4095)
  Serial.println("RP2040 ADC0 monitor started on GP26.");
}

void loop() {
  int rawValue = analogRead(SENSOR_PIN);
  float voltage = (rawValue / 4095.0) * VREF;

  Serial.print("ADC0 raw: ");
  Serial.print(rawValue);
  Serial.print(" | Voltage: ");
  Serial.print(voltage, 2);
  Serial.println(" V");

  delay(250);
}
`,
      },
    },
  },

  'raspberry-pi-5': {
    id: 'raspberry-pi-5',
    name: 'Raspberry Pi 5',
    shortName: 'Pi 5 (BCM2712)',
    mcu: 'Broadcom BCM2712 (Quad Cortex-A76)',
    logicVoltage: '3.3V GPIO (NOT 5V tolerant)',
    clockSpeed: '2.4 GHz (Linux SBC)',
    defaultLedPin: 'GPIO17',
    defaultButtonPin: 'GPIO27',
    defaultSensorPin: 'GPIO4',
    frameworkNote: 'Full Linux SBC — Python 3 (gpiozero) starters + interactive Desktop OS preview tab.',
    assumptions: [
      'Raspberry Pi 5 runs Linux; GPIO pins use 3.3V logic and are NOT 5V tolerant.',
      'There are no built-in analog (ADC) inputs on the 40-pin header — use an external I2C/SPI ADC (e.g., ADS1115 or MCP3008) for analog sensors.',
      'Power with a 5V/5A USB-C PD supply in real hardware. The built-in Desktop tab in RoboVolt is a simulated preview UI.',
    ],
    pinMappings: [
      { pin: 'GPIO17 (Pin 11)', function: 'Digital I/O', notes: 'Safe starter output pin for an LED + 220Ω resistor.' },
      { pin: 'GPIO27 (Pin 13)', function: 'Digital I/O / Pull-up', notes: 'Recommended button input with gpiozero Button(27).' },
      { pin: 'GPIO2 / GPIO3 (Pins 3, 5)', function: 'I2C1 SDA / SCL', notes: 'Connect OLED displays, BMP280, or ADS1115 ADCs.' },
      { pin: 'GPIO14 / GPIO15 (Pins 8, 10)', function: 'UART TX / RX', notes: 'Serial console or peripheral communication.' },
      { pin: '5V / 3V3 / GND', function: 'Power Rails', notes: 'Pins 1/17 (3V3), Pins 2/4 (5V), Pins 6/9/14/20/25/30/34/39 (GND).' },
    ],
    templates: {
      'led-blink': {
        label: 'LED Blink',
        description: 'Blinks an external LED on GPIO17 using Python gpiozero.',
        fileName: 'main.py',
        code: `# RoboVolt Starter — Raspberry Pi 5 (Linux SBC, 3.3V GPIO)
# Example: LED Blink on GPIO17 (Physical Pin 11) using gpiozero
# Wiring assumption:
#   GPIO17 (Pin 11) -> 220 ohm resistor -> LED anode (+)
#   LED cathode (-) -> GND (Pin 6 or Pin 9)
# Tip: Open the Desktop tab to test this script in the simulated Pi terminal.

from gpiozero import LED
from time import sleep

led = LED(17)
INTERVAL_S = 0.5

print("Raspberry Pi 5 LED Blink started on GPIO17 (3.3V).")

try:
    while True:
        led.on()
        print("GPIO17: HIGH (LED ON)")
        sleep(INTERVAL_S)
        led.off()
        print("GPIO17: LOW (LED OFF)")
        sleep(INTERVAL_S)
except KeyboardInterrupt:
    led.off()
    print("Stopped cleanly.")
`,
      },
      'button-input': {
        label: 'Button Input',
        description: 'Toggles an LED on GPIO17 when pressing a button on GPIO27.',
        fileName: 'main.py',
        code: `# RoboVolt Starter — Raspberry Pi 5 (Linux SBC, 3.3V GPIO)
# Example: Push Button Toggle (GPIO27 -> GPIO17 LED)
# Wiring assumption:
#   GPIO27 (Pin 13) -> Push button -> GND (internal pull-up enabled)
#   GPIO17 (Pin 11) -> 220 ohm resistor -> LED anode (+), cathode (-) -> GND

from gpiozero import LED, Button
from signal import pause

led = LED(17)
button = Button(27, pull_up=True, bounce_time=0.04)

def on_press():
    led.toggle()
    print(f"Button pressed -> LED {'ON' if led.is_lit else 'OFF'}")

button.when_pressed = on_press

print("Pi 5 Button Toggle ready. Press Ctrl+C to exit.")
pause()
`,
      },
      'sensor-reading': {
        label: 'Sensor Reading',
        description: 'Reads a digital sensor (e.g. PIR / DHT22) on GPIO4.',
        fileName: 'main.py',
        code: `# RoboVolt Starter — Raspberry Pi 5 (Linux SBC, 3.3V GPIO)
# Example: Digital Sensor Monitor on GPIO4 (Physical Pin 7)
# Note: Raspberry Pi 5 has NO built-in analog ADC pins.
# Use digital sensors (DHT22, HC-SR501 PIR) or an external I2C ADC (ADS1115).

from gpiozero import DigitalInputDevice
from time import sleep

sensor = DigitalInputDevice(4)

print("Monitoring digital sensor on GPIO4 (Pin 7)...")

try:
    while True:
        state = "HIGH (Active)" if sensor.value else "LOW (Idle)"
        print(f"GPIO4 reading: {state}")
        sleep(0.5)
except KeyboardInterrupt:
    print("Sensor monitor stopped.")
`,
      },
    },
  },
};

export function createReadmeForBoard(boardId: BoardId, projectName: string): string {
  const board = BOARDS[boardId];
  return `# ${projectName}

Target board: **${board.name}** (${board.mcu})
Logic level: **${board.logicVoltage}**
Framework note: ${board.frameworkNote}

## Key Assumptions
${board.assumptions.map((a) => `- ${a}`).join('\n')}

## Important Limitation
RoboVolt v1 provides a code editor, visual wiring diagram editor, and optional BYOK AI assistant. It does not compile firmware or flash hardware directly in the browser. Copy or download the source files to build and upload with Arduino IDE, PlatformIO, or the Pico SDK.
`;
}
