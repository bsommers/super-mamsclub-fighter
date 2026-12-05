// Keyboard mapping for two players (ARCHITECTURE.md §7). Pure: no DOM, unit-tested in node (test/input/keymap.test.mjs).
// Keys are KeyboardEvent.code values (layout independent). An input is the engine's held state (§4.2):
//   { x: -1|0|1 (screen right = +1), y: -1|0|1 (+1 = up), lp, mp, hp, lk, mk, hk }
import { GAME_ID } from '../core/config.js';

export const BUTTONS = Object.freeze(['lp', 'mp', 'hp', 'lk', 'mk', 'hk']);
export const DIRS = Object.freeze(['up', 'down', 'left', 'right']);
export const ACTIONS = Object.freeze([...DIRS, ...BUTTONS]);
export const ACTION_LABELS = Object.freeze({
  up: 'Up / Jump', down: 'Down / Crouch', left: 'Left', right: 'Right',
  lp: 'Light Punch', mp: 'Medium Punch', hp: 'Heavy Punch', lk: 'Light Kick', mk: 'Medium Kick', hk: 'Heavy Kick',
});
export const KEYMAP_KEY = `${GAME_ID}.keymap`;

const freezeMap = (m) => Object.freeze(Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Object.freeze(v)])));
export const DEFAULT_KEYMAP = Object.freeze({
  p1: freezeMap({
    up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
    lp: ['KeyU'], mp: ['KeyI'], hp: ['KeyO'], lk: ['KeyJ'], mk: ['KeyK'], hk: ['KeyL'],
  }),
  p2: freezeMap({
    up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
    lp: ['Numpad7'], mp: ['Numpad8'], hp: ['Numpad9'], lk: ['Numpad4'], mk: ['Numpad5'], hk: ['Numpad6'],
  }),
});

export const neutralInput = () => ({ x: 0, y: 0, lp: false, mp: false, hp: false, lk: false, mk: false, hk: false });

/** Deep copy of a keymap, filling any missing action from the defaults. */
export function cloneKeymap(map = DEFAULT_KEYMAP) {
  const out = {};
  for (const p of ['p1', 'p2']) {
    out[p] = {};
    for (const a of ACTIONS) {
      const v = map?.[p]?.[a];
      out[p][a] = Array.isArray(v) ? v.filter((c) => typeof c === 'string' && c).slice(0, 3) : [...DEFAULT_KEYMAP[p][a]];
    }
  }
  return out;
}

/** Held key codes (Set or array) -> engine input. SOCD: left+right = neutral, up+down = up. */
export function keysToInput(held, pmap) {
  const has = held instanceof Set ? (c) => held.has(c) : (c) => held.includes(c);
  const any = (a) => (pmap[a] ?? []).some(has);
  const L = any('left'), R = any('right'), U = any('up'), D = any('down');
  const out = neutralInput();
  out.x = L === R ? 0 : R ? 1 : -1;
  out.y = U ? 1 : D ? -1 : 0;
  for (const b of BUTTONS) out[b] = any(b);
  return out;
}

/** Merge several inputs (keyboard + pad + touch): directions from the first non-neutral source, buttons OR-ed. */
export function mergeInputs(...inputs) {
  const out = neutralInput();
  for (const i of inputs) {
    if (!i) continue;
    if (out.x === 0 && i.x) out.x = Math.sign(i.x);
    if (out.y === 0 && i.y) out.y = Math.sign(i.y);
    for (const b of BUTTONS) out[b] = out[b] || !!i[b];
  }
  return out;
}

/** Which (player, action) a code is bound to, or null. */
export function findBinding(map, code) {
  for (const p of ['p1', 'p2']) for (const a of ACTIONS) if (map[p][a].includes(code)) return { player: p, action: a };
  return null;
}

/** Rebind: the code becomes the only key for (player, action); it is removed from every other binding (no double binds). */
export function rebind(map, player, action, code) {
  if (!['p1', 'p2'].includes(player) || !ACTIONS.includes(action) || typeof code !== 'string' || !code) throw new Error('rebind: bad args');
  if (RESERVED.has(code)) throw new Error(`rebind: ${code} is reserved`);
  const out = cloneKeymap(map);
  for (const p of ['p1', 'p2']) for (const a of ACTIONS) out[p][a] = out[p][a].filter((c) => c !== code);
  out[player][action] = [code];
  return out;
}
/** Keys the shell keeps for itself (pause, menus). */
export const RESERVED = new Set(['Escape', 'Enter', 'Tab', 'KeyP', 'F1', 'F5', 'F11', 'F12']);

export function loadKeymap(storage) {
  try {
    const s = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    const raw = s?.getItem(KEYMAP_KEY);
    return cloneKeymap(raw ? JSON.parse(raw) : DEFAULT_KEYMAP);
  } catch { return cloneKeymap(DEFAULT_KEYMAP); }
}
export function saveKeymap(map, storage) {
  try {
    const s = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!s) return false;
    s.setItem(KEYMAP_KEY, JSON.stringify(cloneKeymap(map)));
    return true;
  } catch { return false; }
}

const NAMED = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter',
  ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift', ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'L-Alt', AltRight: 'R-Alt',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=',
  Backquote: '`', Backspace: 'Bksp', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /',
  NumpadEnter: 'Num Enter', NumpadDecimal: 'Num .',
};
/** KeyboardEvent.code -> short label ("KeyW" -> "W", "Numpad7" -> "Num 7", "ArrowUp" -> "↑"). */
export function keyLabel(code) {
  if (!code) return '-';
  if (NAMED[code]) return NAMED[code];
  let m;
  if ((m = /^Key([A-Z])$/.exec(code))) return m[1];
  if ((m = /^Digit(\d)$/.exec(code))) return m[1];
  if ((m = /^Numpad(\d)$/.exec(code))) return 'Num ' + m[1];
  return code;
}
/** "W A S D" style summary for one player's movement + buttons, for the Controls screen. */
export function describeKeymap(pmap) {
  const k = (a) => pmap[a].map(keyLabel).join('/') || '-';
  return {
    move: `${k('up')} ${k('left')} ${k('down')} ${k('right')}`,
    punches: `${k('lp')} ${k('mp')} ${k('hp')}`,
    kicks: `${k('lk')} ${k('mk')} ${k('hk')}`,
  };
}
