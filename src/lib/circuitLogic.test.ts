import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCircuitSummary,
  canAddWire,
  filterComponentLibrary,
  generateComponentLabel,
  removeComponentAndWires,
  snapToGrid,
} from './circuitLogic';

test('filterComponentLibrary filters by search query and category', () => {
  const leds = filterComponentLibrary('led');
  assert.ok(leds.length >= 4);
  const boards = filterComponentLibrary('', 'Boards');
  assert.equal(boards.length, 5);
  const all = filterComponentLibrary('');
  assert.equal(all.length, 45);
  const empty = filterComponentLibrary('quantum-capacitor-xyz');
  assert.equal(empty.length, 0);
});

test('snapToGrid rounds to grid increment when enabled', () => {
  assert.equal(snapToGrid(33, true, 20), 40);
  assert.equal(snapToGrid(28, true, 20), 20);
  assert.equal(snapToGrid(33, false, 20), 33);
});

test('generateComponentLabel increments numeric suffixes cleanly', () => {
  const label = generateComponentLabel('resistor', [
    { id: '1', kind: 'resistor', label: 'R1', x: 0, y: 0 },
    { id: '2', kind: 'resistor', label: 'R3', x: 40, y: 0 },
  ]);
  assert.equal(label, 'R4');
});

test('canAddWire blocks self-connections and reverse duplicates', () => {
  const existing = [
    { id: 'w1', fromComponentId: 'a', fromPinId: 'P1', toComponentId: 'b', toPinId: 'P2', color: '#22d3ee' },
  ];
  assert.equal(canAddWire(existing, 'a', 'P1', 'a', 'P1').ok, false);
  assert.equal(canAddWire(existing, 'a', 'P1', 'b', 'P2').ok, false);
  assert.equal(canAddWire(existing, 'b', 'P2', 'a', 'P1').ok, false);
  assert.equal(canAddWire(existing, 'a', 'P1', 'c', 'P1').ok, true);
});

test('removeComponentAndWires cascades removal to connected wires', () => {
  const components = [
    { id: 'uno', kind: 'arduino-uno' as const, label: 'UNO1', x: 0, y: 0 },
    { id: 'led', kind: 'led-red' as const, label: 'LED1', x: 100, y: 0 },
  ];
  const wires = [
    { id: 'w1', fromComponentId: 'uno', fromPinId: 'D13', toComponentId: 'led', toPinId: 'A', color: '#22d3ee' },
  ];
  const result = removeComponentAndWires(components, wires, 'led');
  assert.equal(result.components.length, 1);
  assert.equal(result.wires.length, 0);
});

test('buildCircuitSummary lists components and wire endpoints accurately', () => {
  const summary = buildCircuitSummary(
    [
      { id: 'uno', kind: 'arduino-uno', label: 'UNO1', x: 0, y: 0 },
      { id: 'r1', kind: 'resistor', label: 'R1', x: 100, y: 0 },
    ],
    [{ id: 'w1', fromComponentId: 'uno', fromPinId: 'D13', toComponentId: 'r1', toPinId: 'P1', color: '#22d3ee' }]
  );
  assert.match(summary, /UNO1\.D13 <-> R1\.1/);
});
