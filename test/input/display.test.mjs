import test from 'node:test';
import assert from 'node:assert/strict';
import { toNumpad, notation, createInputHistory } from '../../src/input/display.js';
import { neutralInput } from '../../src/input/keymap.js';

const I = (o) => ({ ...neutralInput(), ...o });
test('toNumpad is relative to facing', () => {
  assert.equal(toNumpad(I({})), 5);
  assert.equal(toNumpad(I({ x: 1 }), 1), 6);
  assert.equal(toNumpad(I({ x: 1 }), -1), 4);
  assert.equal(toNumpad(I({ x: 1, y: -1 }), 1), 3);
  assert.equal(toNumpad(I({ x: -1, y: 1 }), 1), 7);
  assert.equal(toNumpad(I({ y: 1 }), -1), 8);
  assert.equal(toNumpad(I({ x: -1, y: -1 }), -1), 3);
});
test('notation shows direction + buttons', () => {
  assert.equal(notation(I({ x: 1, lp: true, mk: true })), '6 LP+MK');
  assert.equal(notation(I({ y: -1 })), '2');
});
test('history collapses held inputs and caps length', () => {
  const h = createInputHistory(3);
  h.push(I({ y: -1 })); h.push(I({ y: -1 })); h.push(I({ x: 1, y: -1 })); h.push(I({ x: 1, lp: true }));
  const e = h.entries();
  assert.deepEqual(e.map((x) => [x.dir, x.buttons.join(), x.frames]), [[6, 'lp', 1], [3, '', 1], [2, '', 2]]);
  h.push(I({})); assert.equal(h.entries().length, 3);
  h.clear(); assert.equal(h.entries().length, 0);
});
