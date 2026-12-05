import test from 'node:test';
import assert from 'node:assert/strict';
import { padToInput, stickDir, padMenuState, createEdges, rebindPad, sanitizePadmap, loadPadmap, savePadmap, DEFAULT_PADMAP, PAD } from '../../src/input/gamepad.js';
import { touchStick } from '../../src/input/touch.js';
import { createInput } from '../../src/input/index.js';

const pad = (down = [], axes = [0, 0]) => ({ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })) });

test('stickDir: 8 directions, deadzone, up = +1', () => {
  assert.deepEqual(stickDir(0.1, 0.1), { x: 0, y: 0 });
  assert.deepEqual(stickDir(1, 0), { x: 1, y: 0 });
  assert.deepEqual(stickDir(0, -1), { x: 0, y: 1 });
  assert.deepEqual(stickDir(0, 1), { x: 0, y: -1 });
  assert.deepEqual(stickDir(-0.7, 0.7), { x: -1, y: -1 });
  assert.deepEqual(stickDir(-1, 0), { x: -1, y: 0 });
  assert.deepEqual(stickDir(0.7, -0.7), { x: 1, y: 1 });
  assert.deepEqual(stickDir(NaN, 0), { x: 0, y: 0 });
});
test('padToInput: d-pad overrides stick, standard face layout', () => {
  assert.deepEqual(padToInput(pad([PAD.X, PAD.A])), { x: 0, y: 0, lp: true, mp: false, hp: false, lk: true, mk: false, hk: false });
  assert.equal(padToInput(pad([PAD.LEFT], [1, 0])).x, -1);
  assert.equal(padToInput(pad([], [1, 0])).x, 1);
  assert.equal(padToInput(pad([PAD.DOWN])).y, -1);
  const i = padToInput(pad([PAD.RB, PAD.RT, PAD.Y, PAD.B]));
  assert.ok(i.hp && i.hk && i.mp && i.mk);
});
test('padToInput: LB = LP+LK, LT = MP+MK shortcuts; analog trigger counts above 0.5', () => {
  const lb = padToInput(pad([PAD.LB])); assert.ok(lb.lp && lb.lk && !lb.mp);
  const p = pad(); p.buttons[PAD.LT] = { pressed: false, value: 0.8 };
  const lt = padToInput(p); assert.ok(lt.mp && lt.mk);
});
test('padToInput: null / disconnected pad is neutral', () => {
  assert.equal(padToInput(null).lp, false);
  assert.equal(padToInput({ ...pad([PAD.X]), connected: false }).lp, false);
});
test('rebindPad swaps; sanitize rejects Start and junk', () => {
  const m = rebindPad(DEFAULT_PADMAP, 'lp', PAD.A);
  assert.equal(m.lp, PAD.A); assert.equal(m.lk, DEFAULT_PADMAP.lp);
  assert.equal(rebindPad(DEFAULT_PADMAP, 'lp', PAD.START).lp, DEFAULT_PADMAP.lp);
  assert.deepEqual(sanitizePadmap({ lp: 'x', mp: 99 }), { ...DEFAULT_PADMAP });
  const mem = new Map(), s = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  savePadmap(m, s); assert.deepEqual(loadPadmap(s), m);
});
test('menu state + edges fire once per press', () => {
  const e = createEdges();
  assert.deepEqual(e(padMenuState(pad([PAD.A]))), { confirm: true });
  assert.deepEqual(e(padMenuState(pad([PAD.A]))), {});
  assert.deepEqual(e(padMenuState(pad([]))), {});
  assert.deepEqual(e(padMenuState(pad([], [0, -1]))), { up: true });
});
test('touch stick maps px offsets to 8 directions', () => {
  assert.deepEqual(touchStick(0, 0), { x: 0, y: 0 });
  assert.deepEqual(touchStick(50, 0), { x: 1, y: 0 });
  assert.deepEqual(touchStick(0, 50), { x: 0, y: -1 });
  assert.deepEqual(touchStick(-40, -40), { x: -1, y: 1 });
});
test('createInput: keyboard events -> sample(), menu events, capture for remap', () => {
  const handlers = {};
  const target = { addEventListener: (t, f) => (handlers[t] = f), removeEventListener() {} };
  const mem = new Map(), storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const inp = createInput({ target, storage });
  const menu = [];
  inp.onMenu((e) => menu.push(e));
  handlers.keydown({ code: 'KeyD' }); handlers.keydown({ code: 'KeyU' }); handlers.keydown({ code: 'ArrowLeft' });
  assert.equal(inp.sample(0).x, 1); assert.equal(inp.sample(0).lp, true);
  assert.equal(inp.sample(1).x, -1);
  assert.equal(inp.sample(0, { mergeOther: true }).x, 1);
  assert.deepEqual(menu.map((e) => [e.player, e.action]), [[0, 'right'], [0, 'confirm'], [1, 'left']]);
  handlers.keyup({ code: 'KeyD' });
  assert.equal(inp.sample(0).x, 0);
  let got;
  inp.capture((r) => { got = r; });
  assert.equal(inp.sample(0).lp, false); // capture freezes game input
  handlers.keydown({ code: 'KeyQ' });
  assert.deepEqual(got, { kind: 'key', code: 'KeyQ' });
  assert.equal(inp.capturing, false);
  inp.capture((r) => { got = r; }); handlers.keydown({ code: 'Escape' });
  assert.equal(got, null);
});
