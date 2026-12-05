import test from 'node:test';
import assert from 'node:assert/strict';
import { frameFighters, visibleHalfWidth, shakeOffset, CAMERA_DEFAULTS as C } from '../../src/render/camera.js';

test('both fighters stay inside the frame with margin, up to maxGap (5.2 m)', () => {
  for (const [a, b] of [[-1.5, 1.5], [-0.3, 0.3], [-2.6, 2.6], [1, 6.2], [-6.9, -1.7]]) {
    const f = frameFighters({ xs: [a, b], halfWidth: 7, aspect: 16 / 9 });
    const half = visibleHalfWidth(f.dist, 16 / 9);
    assert.ok(Math.abs(half - f.width / 2) < 1e-9);
    assert.ok(Math.min(a, b) - 0.5 >= f.x - half - 1e-9 && Math.max(a, b) + 0.5 <= f.x + half + 1e-9, `${a},${b}`);
  }
});

test('zoom follows the gap within limits', () => {
  const near = frameFighters({ xs: [-0.4, 0.4] }), mid = frameFighters({ xs: [-2, 2] }), far = frameFighters({ xs: [-6, 6] });
  assert.equal(near.width, C.minWidth); assert.ok(mid.dist > near.dist); assert.equal(far.width, C.maxWidth);
});

test('clamped to the stage walls', () => {
  const f = frameFighters({ xs: [5.5, 6.8], halfWidth: 7, aspect: 16 / 9 });
  assert.ok(f.x + f.width / 2 <= 7 + C.pad + 1e-9);
  const g = frameFighters({ xs: [-6.8, -5.5], halfWidth: 7 });
  assert.ok(g.x - g.width / 2 >= -7 - C.pad - 1e-9);
  assert.equal(frameFighters({ xs: [-1, 1], halfWidth: 1 }).x, 0);
});

test('camera rises with airborne fighters; shake is deterministic and bounded', () => {
  assert.ok(frameFighters({ xs: [0, 1], ys: [0, 2] }).targetY > frameFighters({ xs: [0, 1], ys: [0, 0] }).targetY);
  assert.deepEqual(shakeOffset(1.234, 0.1), shakeOffset(1.234, 0.1));
  assert.deepEqual(shakeOffset(1, 0), [0, 0]);
  for (let t = 0; t < 3; t += 0.07) { const [x, y] = shakeOffset(t, 0.1); assert.ok(Math.abs(x) <= 0.1 + 1e-9 && Math.abs(y) <= 0.1 + 1e-9); }
});
