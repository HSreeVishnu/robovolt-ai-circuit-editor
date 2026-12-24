import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoAssistantReply } from './demoAssistant';

test('demo assistant flags 5V reference caution on ESP32 in debug mode', () => {
  const reply = buildDemoAssistantReply('Find bugs', 'debug', {
    boardId: 'esp32',
    activeFileName: 'main.ino',
    code: 'void setup() { pinMode(2, OUTPUT); }\nvoid loop() { float v = 5.0; }',
    componentCount: 2,
    wireCount: 1,
    circuitSummary: 'ESP1, R1',
  });
  assert.match(reply, /3\.3V/i);
  assert.match(reply, /not a compiler check/i);
});

test('demo assistant generates board-specific millis() blink example for Pico', () => {
  const reply = buildDemoAssistantReply('Generate example', 'generate', {
    boardId: 'rpi-pico',
    activeFileName: 'main.ino',
    code: '',
    componentCount: 1,
    wireCount: 0,
    circuitSummary: 'PICO1',
  });
  assert.match(reply, /const int LED_PIN = 15;/);
  assert.match(reply, /millis\(\)/);
});

test('demo assistant explains Arduino Uno structure cleanly', () => {
  const reply = buildDemoAssistantReply('Explain code', 'explain', {
    boardId: 'arduino-uno',
    activeFileName: 'main.ino',
    code: 'void setup(){ pinMode(13, OUTPUT); Serial.begin(9600); }\nvoid loop(){ delay(500); }',
    componentCount: 4,
    wireCount: 3,
    circuitSummary: 'UNO1, R1, LED1, BB1',
  });
  assert.match(reply, /Arduino Uno/i);
  assert.match(reply, /5V logic/i);
  assert.match(reply, /4 component\(s\)/i);
});
