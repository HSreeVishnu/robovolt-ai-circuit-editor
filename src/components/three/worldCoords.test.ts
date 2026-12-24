import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANVAS_2D_HEIGHT,
  CANVAS_2D_WIDTH,
  canvasToWorldXZ,
  getPinWorldPosition,
  worldToCanvasXY,
} from './worldCoords';

test('canvasToWorldXZ and worldToCanvasXY round-trip cleanly', () => {
  const world = canvasToWorldXZ(120, 260);
  const back = worldToCanvasXY(world.x, world.z);
  assert.ok(Math.abs(back.x - 120) < 1e-6);
  assert.ok(Math.abs(back.y - 260) < 1e-6);

  const center = canvasToWorldXZ(CANVAS_2D_WIDTH / 2, CANVAS_2D_HEIGHT / 2);
  assert.equal(center.x, 0);
  assert.equal(center.z, 0);
});

test('getPinWorldPosition returns elevated pin socket height matching component kind', () => {
  const unoPos = getPinWorldPosition(
    { id: 'u1', kind: 'arduino-uno', label: 'UNO1', x: 80, y: 120 },
    'D13'
  );
  assert.ok(unoPos);
  assert.ok(unoPos!.y > 0.4);

  const missing = getPinWorldPosition(
    { id: 'u1', kind: 'arduino-uno', label: 'UNO1', x: 80, y: 120 },
    'NO_SUCH_PIN'
  );
  assert.equal(missing, null);
});
