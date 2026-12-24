import { BOARDS } from '../data/boards';
import type { BoardId } from '../types';

export type QuickActionType = 'explain' | 'generate' | 'debug' | 'comments';

export interface DemoAssistantContext {
  boardId: BoardId;
  activeFileName: string;
  code: string;
  componentCount: number;
  wireCount: number;
  circuitSummary: string;
}

/**
 * Generates deterministic, board-aware educational guidance when running in
 * zero-cost no-key demo mode. Never pretends to compile or simulate hardware.
 */
export function buildDemoAssistantReply(
  prompt: string,
  action: QuickActionType | undefined,
  ctx: DemoAssistantContext
): string {
  const board = BOARDS[ctx.boardId];
  const lower = prompt.toLowerCase();
  const hasPinMode = /\bpinMode\s*\(/.test(ctx.code);
  const hasSerial = /\bSerial\.begin\s*\(/.test(ctx.code);
  const hasDelay = /\bdelay\s*\(/.test(ctx.code);
  const hasAnalogRead = /\banalogRead\s*\(/.test(ctx.code);
  const hasSetup = /\bvoid\s+setup\s*\(/.test(ctx.code);
  const hasLoop = /\bvoid\s+loop\s*\(/.test(ctx.code);

  const detectedAction: QuickActionType =
    action ??
    (lower.includes('bug') || lower.includes('issue') || lower.includes('error') || lower.includes('review')
      ? 'debug'
      : lower.includes('comment') || lower.includes('document')
        ? 'comments'
        : lower.includes('generate') || lower.includes('example') || lower.includes('write')
          ? 'generate'
          : 'explain');

  const disclaimer =
    'Demo mode static analysis (no API key configured). This is educational guidance, not a compiler check or electrical simulation.';

  if (detectedAction === 'explain') {
    const notes: string[] = [];
    if (ctx.boardId === 'raspberry-pi-5') {
      notes.push('- Linux SBC script: Uses Python 3 (`gpiozero`) on Raspberry Pi OS instead of bare-metal `setup()`/`loop()`.');
      notes.push('- Open the **Desktop** tab to inspect mapped 40-pin GPIO wires and preview this script in the simulated shell.');
    } else if (hasSetup && hasLoop) {
      notes.push('- Program structure: Uses standard Arduino-style `setup()` (runs once at boot) and `loop()` (repeats continuously).');
    } else {
      notes.push('- Program structure: Standard `setup()` and `loop()` functions were not both detected in this file.');
    }
    if (hasPinMode) {
      notes.push('- Pin direction: Calls `pinMode(...)` to configure GPIO pins as outputs or pulled-up inputs.');
    }
    if (hasAnalogRead) {
      notes.push(
        `- Analog sampling: Uses \`analogRead(...)\`. On ${board.name}, verify reference voltage (${board.logicVoltage}).`
      );
    }
    if (hasDelay) {
      notes.push('- Timing: Uses blocking `delay(...)`. That keeps beginner sketches simple, though `millis()` works better for multitasking.');
    }
    if (hasSerial) {
      notes.push('- Diagnostics: Initializes `Serial.begin(...)` for serial log output once flashed to physical hardware.');
    }

    return [
      `Code walkthrough for ${ctx.activeFileName} on ${board.name} (${board.logicVoltage}):`,
      '',
      ...notes,
      '',
      `Circuit canvas snapshot: ${ctx.componentCount} component(s), ${ctx.wireCount} visual wire(s).`,
      `Board note: ${board.assumptions[0]}`,
      '',
      disclaimer,
    ].join('\n');
  }

  if (detectedAction === 'debug') {
    const findings: string[] = [];
    if (ctx.boardId === 'raspberry-pi-5') {
      if (/\b5V\b|\banalogRead\b/.test(ctx.code)) {
        findings.push('- Pi 5 GPIO check: Raspberry Pi 5 GPIOs are 3.3V only and have NO built-in analog ADC. Use an external I2C ADC like ADS1115.');
      }
      if (!/gpiozero|RPi\.GPIO|lgpio/.test(ctx.code) && ctx.activeFileName.endsWith('.py')) {
        findings.push('- Library hint: Import `gpiozero` (`from gpiozero import LED, Button`) for clean Pi 5 GPIO control.');
      }
    } else if (!hasSetup || !hasLoop) {
      findings.push('- Missing entry point: Verify both `void setup()` and `void loop()` exist in your main sketch.');
    }
    if (ctx.boardId !== 'raspberry-pi-5' && /\bdigitalWrite\s*\(/.test(ctx.code) && !hasPinMode) {
      findings.push('- Potential pin bug: `digitalWrite()` appears without `pinMode(..., OUTPUT)`.');
    }
    if (ctx.boardId === 'esp32' && /\b5V\b|\b5\.0\b/.test(ctx.code)) {
      findings.push('- Voltage caution: Code references 5V on an ESP32 (3.3V logic). Confirm no GPIO receives >3.3V directly.');
    }
    if (ctx.boardId === 'rpi-pico' && /\bGPIO\d+/.test(ctx.code)) {
      findings.push('- Naming check: On Raspberry Pi Pico, double-check that numeric pin constants match GPx header numbers (for example GP15 = `15`).');
    }
    if (ctx.boardId === 'arduino-uno' && hasSerial && /115200/.test(ctx.code)) {
      findings.push('- Baud rate check: Match your external Serial Monitor baud rate (115200) when uploading.');
    }
    if (ctx.componentCount > 0 && ctx.wireCount === 0) {
      findings.push('- Wiring note: You have components on the canvas, but no visual wires connected yet.');
    }
    if (findings.length === 0) {
      findings.push('- No obvious beginner syntax/structure warnings matched by demo rules (still verify with a real compiler before flashing).');
      findings.push(`- Check resistor sizing for LEDs and confirm ${board.logicVoltage} compatibility across all sensors.`);
    }

    return [
      `Static review checklist for ${ctx.activeFileName} (${board.name}):`,
      '',
      ...findings,
      '',
      'To get deeper line-by-line C++ debugging, add a session-only BYOK API key in Settings.',
      disclaimer,
    ].join('\n');
  }

  if (detectedAction === 'comments') {
    return [
      `Suggested header comment block for ${ctx.activeFileName}:`,
      '',
      `// Project file: ${ctx.activeFileName}`,
      `// Target board: ${board.name} (${board.mcu})`,
      `// Logic level:  ${board.logicVoltage}`,
      `// Circuit note: ${ctx.componentCount} components, ${ctx.wireCount} visual wires`,
      '// Verification: Compile and upload in Arduino IDE, PlatformIO, or Pico SDK.',
      '',
      'Tip: Keep pin constant names descriptive (for example `STATUS_LED_PIN`) and document whether buttons use `INPUT_PULLUP` (active LOW).',
      '',
      disclaimer,
    ].join('\n');
  }

  // Generate example
  if (ctx.boardId === 'raspberry-pi-5') {
    return [
      `Python gpiozero LED blink example for ${board.name} (${board.logicVoltage}):`,
      '',
      '```python',
      'from gpiozero import LED',
      'from signal import pause',
      '',
      'led = LED(17)  # Physical pin 11 (3.3V GPIO)',
      'led.blink(on_time=0.5, off_time=0.5)',
      'pause()',
      '```',
      '',
      'Use a 220Ω–330Ω series resistor between GPIO17 and the LED anode (+).',
      disclaimer,
    ].join('\n');
  }
  const safeBlinkPin = ctx.boardId === 'arduino-uno' ? '13' : ctx.boardId === 'esp32' ? '2' : '15';
  return [
    `Non-blocking millis() blink suggestion for ${board.name} (${board.logicVoltage}):`,
    '',
    '```cpp',
    `// Suggested non-blocking LED blink for ${board.name}`,
    `const int LED_PIN = ${safeBlinkPin};`,
    'unsigned long previousMillis = 0;',
    'const unsigned long intervalMs = 500;',
    'bool ledOn = false;',
    '',
    'void setup() {',
    '  pinMode(LED_PIN, OUTPUT);',
    '}',
    '',
    'void loop() {',
    '  unsigned long now = millis();',
    '  if (now - previousMillis >= intervalMs) {',
    '    previousMillis = now;',
    '    ledOn = !ledOn;',
    '    digitalWrite(LED_PIN, ledOn ? HIGH : LOW);',
    '  }',
    '}',
    '```',
    '',
    `Remember: Use a 220Ω–330Ω series resistor with an external LED on pin ${safeBlinkPin}.`,
    disclaimer,
  ].join('\n');
}
