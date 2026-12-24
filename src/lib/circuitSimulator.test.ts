import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_WAVEFORM_SAMPLES,
  analyzeCircuitConnections,
  createInitialSimulationState,
  parseCodeSimulationHints,
  stepSimulation,
} from './circuitSimulator.ts';
import type { CircuitState } from '../types.ts';

test('parseCodeSimulationHints extracts Arduino delay and pin aliases', () => {
  const code = `
    const int LED_PIN = 13;
    void setup() { pinMode(LED_PIN, OUTPUT); Serial.begin(9600); }
    void loop() { digitalWrite(LED_PIN, HIGH); delay(250); digitalWrite(LED_PIN, LOW); delay(250); }
  `;
  const hints = parseCodeSimulationHints(code, 'arduino-uno');
  assert.equal(hints.blinkIntervalMs, 250);
  assert.ok(hints.outputPins.includes('D13'));
  assert.equal(hints.usesSerial, true);
  assert.equal(hints.usesButtonLogic, false);
});

test('parseCodeSimulationHints extracts Python gpiozero sleep and pins for Pi 5', () => {
  const code = `
    from gpiozero import LED, Button
    from time import sleep
    led = LED(17)
    btn = Button(27)
    sleep(0.4)
  `;
  const hints = parseCodeSimulationHints(code, 'raspberry-pi-5');
  assert.equal(hints.blinkIntervalMs, 400);
  assert.ok(hints.outputPins.includes('GPIO17'));
  assert.ok(hints.inputPins.includes('GPIO27'));
  assert.equal(hints.usesButtonLogic, true);
});

test('analyzeCircuitConnections warns on LED without series resistor and approves protected LED', () => {
  const unprotected: CircuitState = {
    components: [
      { id: 'u1', kind: 'arduino-uno', label: 'UNO1', x: 0, y: 0 },
      { id: 'l1', kind: 'led-red', label: 'LED1', x: 200, y: 0 },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'u1', fromPinId: 'D13', toComponentId: 'l1', toPinId: 'A', color: '#22d3ee' },
    ],
  };
  const warnResult = analyzeCircuitConnections(unprotected, 'arduino-uno');
  assert.ok(warnResult.checks.some((c) => c.severity === 'warning' && c.title.includes('missing series resistor')));

  const protectedCircuit: CircuitState = {
    components: [
      { id: 'u1', kind: 'arduino-uno', label: 'UNO1', x: 0, y: 0 },
      { id: 'r1', kind: 'resistor', label: 'R1', x: 100, y: 0 },
      { id: 'l1', kind: 'led-red', label: 'LED1', x: 220, y: 0 },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'u1', fromPinId: 'D13', toComponentId: 'r1', toPinId: 'P1', color: '#22d3ee' },
      { id: 'w2', fromComponentId: 'r1', fromPinId: 'P2', toComponentId: 'l1', toPinId: 'A', color: '#22d3ee' },
    ],
  };
  const okResult = analyzeCircuitConnections(protectedCircuit, 'arduino-uno');
  assert.ok(okResult.checks.some((c) => c.severity === 'ok' && c.title.includes('current-limited')));
});

test('analyzeCircuitConnections flags 9V battery wired directly to 3.3V board', () => {
  const risky: CircuitState = {
    components: [
      { id: 'e1', kind: 'esp32', label: 'ESP1', x: 0, y: 0 },
      { id: 'b1', kind: 'battery-9v', label: 'BAT1', x: 220, y: 0 },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'b1', fromPinId: 'POS', toComponentId: 'e1', toPinId: 'GPIO2', color: '#f87171' },
    ],
  };
  const result = analyzeCircuitConnections(risky, 'esp32');
  assert.ok(result.checks.some((c) => c.severity === 'warning' && c.title.includes('9V source')));
});

test('stepSimulation advances clock, toggles blink deterministically, maps ADC, and caps waveforms', () => {
  const circuit: CircuitState = {
    components: [
      { id: 'u1', kind: 'arduino-uno', label: 'UNO1', x: 0, y: 0 },
      { id: 'pot1', kind: 'potentiometer', label: 'POT1', x: 100, y: 0 },
      { id: 'led1', kind: 'led-red', label: 'LED1', x: 220, y: 0 },
    ],
    wires: [],
  };
  const code = 'void loop() { digitalWrite(13, HIGH); delay(500); }';
  let sim = createInitialSimulationState(circuit, 'arduino-uno', code);
  assert.equal(sim.outputs.primaryOutHigh, true);
  assert.equal(sim.elapsedMs, 0);

  sim = stepSimulation(sim, 550, circuit, 'arduino-uno', code);
  assert.equal(sim.elapsedMs, 550);
  assert.equal(sim.outputs.primaryOutHigh, false);

  sim = {
    ...sim,
    inputs: { ...sim.inputs, potValue: { ...sim.inputs.potValue, pot1: 1.0 } },
  };
  sim = stepSimulation(sim, 500, circuit, 'arduino-uno', code);
  assert.equal(sim.outputs.primaryOutHigh, true);
  assert.equal(sim.outputs.primaryAnalogVoltage, 5);
  assert.equal(sim.outputs.primaryAnalogAdc, 1023);
  assert.equal(sim.outputs.servoAngle, 180);

  for (let i = 0; i < 120; i += 1) {
    sim = stepSimulation(sim, 50, circuit, 'arduino-uno', code);
  }
  assert.equal(sim.waveforms.length, MAX_WAVEFORM_SAMPLES);
});
