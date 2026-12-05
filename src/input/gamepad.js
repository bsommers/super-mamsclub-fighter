// Gamepad API, standard mapping (https://w3c.github.io/gamepad/#remapping). Pure functions take a Gamepad-like object
// { buttons:[{pressed, value}], axes:[...] } so they run in node tests.
//   face: 0 A/Cross, 1 B/Circle, 2 X/Square, 3 Y/Triangle; 4 LB, 5 RB, 6 LT, 7 RT; 8 Back, 9 Start; 12-15 d-pad up/down/left/right.
import { GAME_ID } from '../core/config.js';
import { BUTTONS, neutralInput } from './keymap.js';

export const PADMAP_KEY = `${GAME_ID}.padmap`;
/** Default layout: punches on the top row (X Y RB), kicks on the bottom row (A B RT). */
export const DEFAULT_PADMAP = Object.freeze({ lp: 2, mp: 3, hp: 5, lk: 0, mk: 1, hk: 7 });
export const PAD_BUTTON_NAMES = Object.freeze(['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Home']);
export const PAD = Object.freeze({ A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 });

export const isDown = (pad, i) => { const b = pad?.buttons?.[i]; return !!b && (b.pressed || (typeof b.value === 'number' && b.value > 0.5)); };

/** Stick vector (axes 0,1; +y = screen down) -> 8-way {x, y(+1 up)} with a radial deadzone. */
export function stickDir(ax, ay, dead = 0.45) {
  if (!Number.isFinite(ax) || !Number.isFinite(ay) || Math.hypot(ax, ay) < dead) return { x: 0, y: 0 };
  const ang = Math.atan2(-ay, ax), oct = Math.round(ang / (Math.PI / 4)); // 0 = right, 2 = up, -2 = down, ±4 = left
  const DIR = { 0: [1, 0], 1: [1, 1], 2: [0, 1], 3: [-1, 1], 4: [-1, 0], '-4': [-1, 0], '-3': [-1, -1], '-2': [0, -1], '-1': [1, -1] };
  const [x, y] = DIR[oct];
  return { x, y };
}

/** Gamepad -> engine input. LB = LP+LK, LT = MP+MK shortcuts unless remapped onto them. */
export function padToInput(pad, padmap = DEFAULT_PADMAP, dead = 0.45) {
  const out = neutralInput();
  if (!pad || !pad.connected && pad.connected !== undefined) return out;
  const st = stickDir(pad.axes?.[0] ?? 0, pad.axes?.[1] ?? 0, dead);
  const dl = isDown(pad, PAD.LEFT), dr = isDown(pad, PAD.RIGHT), du = isDown(pad, PAD.UP), dd = isDown(pad, PAD.DOWN);
  out.x = dl !== dr ? (dr ? 1 : -1) : st.x;
  out.y = du ? 1 : dd ? -1 : st.y;
  const used = new Set(Object.values(padmap));
  for (const b of BUTTONS) out[b] = isDown(pad, padmap[b]);
  if (!used.has(PAD.LB) && isDown(pad, PAD.LB)) { out.lp = true; out.lk = true; }
  if (!used.has(PAD.LT) && isDown(pad, PAD.LT)) { out.mp = true; out.mk = true; }
  return out;
}

/** Menu buttons of a pad as held booleans (edge-detect them with createEdges). */
export function padMenuState(pad) {
  const st = stickDir(pad?.axes?.[0] ?? 0, pad?.axes?.[1] ?? 0, 0.6);
  return {
    up: isDown(pad, PAD.UP) || st.y > 0, down: isDown(pad, PAD.DOWN) || st.y < 0,
    left: isDown(pad, PAD.LEFT) || st.x < 0, right: isDown(pad, PAD.RIGHT) || st.x > 0,
    confirm: isDown(pad, PAD.A), back: isDown(pad, PAD.B), start: isDown(pad, PAD.START),
  };
}

/** Rising-edge detector over boolean records: edges(state) -> { key: true } for keys that went false -> true. */
export function createEdges() {
  let prev = {};
  return (state) => {
    const out = {};
    for (const [k, v] of Object.entries(state)) if (v && !prev[k]) out[k] = true;
    prev = { ...state };
    return out;
  };
}

export function sanitizePadmap(m) {
  const out = { ...DEFAULT_PADMAP };
  for (const b of BUTTONS) if (Number.isInteger(m?.[b]) && m[b] >= 0 && m[b] < 17 && m[b] !== PAD.START) out[b] = m[b];
  return out;
}
export function loadPadmap(storage) {
  try { const s = storage ?? globalThis.localStorage; return sanitizePadmap(JSON.parse(s?.getItem(PADMAP_KEY) ?? 'null')); } catch { return { ...DEFAULT_PADMAP }; }
}
export function savePadmap(m, storage) {
  try { const s = storage ?? globalThis.localStorage; s?.setItem(PADMAP_KEY, JSON.stringify(sanitizePadmap(m))); return !!s; } catch { return false; }
}
/** Rebind a pad button to an action, swapping with whatever action held it. */
export function rebindPad(map, action, button) {
  const out = sanitizePadmap(map);
  if (!BUTTONS.includes(action) || !Number.isInteger(button) || button === PAD.START) return out;
  const prev = BUTTONS.find((b) => out[b] === button);
  if (prev && prev !== action) out[prev] = out[action];
  out[action] = button;
  return out;
}

/** Connected pads in index order (navigator.getGamepads() may contain nulls). */
export function listPads(nav = globalThis.navigator) {
  try { return [...(nav?.getGamepads?.() ?? [])].filter((p) => p && p.connected !== false); } catch { return []; }
}
