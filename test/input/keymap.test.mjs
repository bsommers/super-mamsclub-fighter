import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_KEYMAP, keysToInput, mergeInputs, rebind, findBinding, cloneKeymap, loadKeymap, saveKeymap, keyLabel, describeKeymap, neutralInput, ACTIONS, KEYMAP_KEY } from '../../src/input/keymap.js';
import { keyMenuAction } from '../../src/input/index.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };

test('default P1 keys follow §7: WASD + U I O / J K L', () => {
  const p = DEFAULT_KEYMAP.p1;
  assert.deepEqual([p.up, p.left, p.down, p.right].flat(), ['KeyW', 'KeyA', 'KeyS', 'KeyD']);
  assert.deepEqual([p.lp, p.mp, p.hp, p.lk, p.mk, p.hk].flat(), ['KeyU', 'KeyI', 'KeyO', 'KeyJ', 'KeyK', 'KeyL']);
});
test('default P2 keys follow §7: arrows + numpad 7 8 9 / 4 5 6', () => {
  const p = DEFAULT_KEYMAP.p2;
  assert.deepEqual([p.up, p.down, p.left, p.right].flat(), ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  assert.deepEqual([p.lp, p.mp, p.hp, p.lk, p.mk, p.hk].flat(), ['Numpad7', 'Numpad8', 'Numpad9', 'Numpad4', 'Numpad5', 'Numpad6']);
});
test('no key is bound twice in the defaults', () => {
  const all = ['p1', 'p2'].flatMap((p) => ACTIONS.flatMap((a) => DEFAULT_KEYMAP[p][a]));
  assert.equal(new Set(all).size, all.length);
});
test('keysToInput: directions, up = +1, buttons', () => {
  const i = keysToInput(new Set(['KeyD', 'KeyW', 'KeyU', 'KeyL']), DEFAULT_KEYMAP.p1);
  assert.deepEqual(i, { x: 1, y: 1, lp: true, mp: false, hp: false, lk: false, mk: false, hk: true });
  assert.equal(keysToInput(['KeyS'], DEFAULT_KEYMAP.p1).y, -1);
  assert.equal(keysToInput(['KeyA'], DEFAULT_KEYMAP.p1).x, -1);
});
test('SOCD: left+right = neutral, up+down = up', () => {
  const i = keysToInput(new Set(['KeyA', 'KeyD', 'KeyW', 'KeyS']), DEFAULT_KEYMAP.p1);
  assert.equal(i.x, 0); assert.equal(i.y, 1);
});
test('P2 keys do not drive P1', () => {
  assert.deepEqual(keysToInput(new Set(['ArrowLeft', 'Numpad7']), DEFAULT_KEYMAP.p1), neutralInput());
  const p2 = keysToInput(new Set(['ArrowLeft', 'Numpad7']), DEFAULT_KEYMAP.p2);
  assert.equal(p2.x, -1); assert.equal(p2.lp, true);
});
test('mergeInputs: first non-neutral direction wins, buttons OR', () => {
  const a = { ...neutralInput(), x: 0, lp: true }, b = { ...neutralInput(), x: -1, y: -1, hk: true }, c = { ...neutralInput(), x: 1 };
  assert.deepEqual(mergeInputs(a, b, c, null), { x: -1, y: -1, lp: true, mp: false, hp: false, lk: false, mk: false, hk: true });
});
test('rebind moves the key away from its old binding (no double binds) and leaves defaults untouched', () => {
  const m = rebind(DEFAULT_KEYMAP, 'p1', 'lp', 'KeyK');
  assert.deepEqual(m.p1.lp, ['KeyK']);
  assert.deepEqual(m.p1.mk, []);
  assert.deepEqual(findBinding(m, 'KeyK'), { player: 'p1', action: 'lp' });
  assert.deepEqual(DEFAULT_KEYMAP.p1.lp, ['KeyU']);
  const cross = rebind(DEFAULT_KEYMAP, 'p2', 'hk', 'KeyU');
  assert.deepEqual(cross.p1.lp, []); assert.deepEqual(cross.p2.hk, ['KeyU']);
});
test('rebind rejects reserved keys and bad args', () => {
  assert.throws(() => rebind(DEFAULT_KEYMAP, 'p1', 'lp', 'Escape'));
  assert.throws(() => rebind(DEFAULT_KEYMAP, 'p3', 'lp', 'KeyQ'));
  assert.throws(() => rebind(DEFAULT_KEYMAP, 'p1', 'jump', 'KeyQ'));
});
test('save / load round-trip through storage; corrupt storage falls back to defaults', () => {
  const s = mem();
  const m = rebind(DEFAULT_KEYMAP, 'p2', 'up', 'KeyQ');
  assert.equal(saveKeymap(m, s), true);
  assert.deepEqual(loadKeymap(s).p2.up, ['KeyQ']);
  s.setItem(KEYMAP_KEY, '{not json');
  assert.deepEqual(loadKeymap(s), cloneKeymap(DEFAULT_KEYMAP));
  s.setItem(KEYMAP_KEY, JSON.stringify({ p1: { lp: 'oops' } }));
  assert.deepEqual(loadKeymap(s).p1.lp, ['KeyU']);
});
test('keyLabel / describeKeymap', () => {
  assert.equal(keyLabel('KeyW'), 'W'); assert.equal(keyLabel('Numpad7'), 'Num 7'); assert.equal(keyLabel('ArrowUp'), '↑'); assert.equal(keyLabel('Digit3'), '3');
  assert.deepEqual(describeKeymap(DEFAULT_KEYMAP.p1), { move: 'W A S D', punches: 'U I O', kicks: 'J K L' });
});
test('keyMenuAction: per-player menu actions from the keymap', () => {
  assert.deepEqual(keyMenuAction(DEFAULT_KEYMAP, 'KeyW'), { player: 0, action: 'up' });
  assert.deepEqual(keyMenuAction(DEFAULT_KEYMAP, 'ArrowRight'), { player: 1, action: 'right' });
  assert.deepEqual(keyMenuAction(DEFAULT_KEYMAP, 'Numpad8'), { player: 1, action: 'confirm' });
  assert.deepEqual(keyMenuAction(DEFAULT_KEYMAP, 'KeyL'), { player: 0, action: 'back' });
  assert.deepEqual(keyMenuAction(DEFAULT_KEYMAP, 'KeyJ'), { player: 0, action: 'alt' });
  assert.deepEqual(keyMenuAction(DEFAULT_KEYMAP, 'Enter'), { player: 0, action: 'confirm' });
  assert.deepEqual(keyMenuAction(DEFAULT_KEYMAP, 'Escape'), { player: 0, action: 'back' });
  assert.equal(keyMenuAction(DEFAULT_KEYMAP, 'KeyZ'), null);
});
