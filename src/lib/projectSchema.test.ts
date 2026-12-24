import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createProject,
  createSampleProjects,
  serializeProjectForExport,
  validateAndParseProjectJson,
} from './projectSchema';

test('project export/import round-trips board, files, components, and wires', () => {
  const created = createProject({
    name: 'Bench Sensor Test',
    boardId: 'esp32',
    templateId: 'sensor-reading',
  });
  const exported = serializeProjectForExport(created);
  const parsed = validateAndParseProjectJson(exported);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.project?.name, 'Bench Sensor Test');
  assert.equal(parsed.project?.boardId, 'esp32');
  assert.equal(parsed.project?.files.length, 2);
  assert.equal(parsed.project?.circuit.wires.length, 3);
});

test('validateAndParseProjectJson rejects malformed JSON and unsupported boards', () => {
  assert.equal(validateAndParseProjectJson('{not-json').ok, false);
  assert.equal(validateAndParseProjectJson('').ok, false);
  assert.equal(
    validateAndParseProjectJson(
      JSON.stringify({
        name: 'Bad Board',
        boardId: 'unknown-mcu',
        files: [{ id: '1', name: 'main.ino', language: 'cpp', content: 'void setup(){}' }],
      })
    ).ok,
    false
  );
});

test('createSampleProjects includes Uno, ESP32, Raspberry Pi Pico, and Raspberry Pi 5 starters', () => {
  const samples = createSampleProjects();
  assert.equal(samples.length, 4);
  const boards = new Set(samples.map((p) => p.boardId));
  assert.ok(boards.has('arduino-uno'));
  assert.ok(boards.has('esp32'));
  assert.ok(boards.has('rpi-pico'));
  assert.ok(boards.has('raspberry-pi-5'));
  const pi5 = samples.find((p) => p.boardId === 'raspberry-pi-5');
  assert.equal(pi5?.files[0]?.language, 'py');
  assert.ok((pi5?.circuit.wires.length ?? 0) >= 4);
});
