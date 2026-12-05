// Input display (training mode): numpad notation relative to facing + pressed buttons, with run-length history. Pure.
import { BUTTONS } from './keymap.js';

/** Engine input + facing (±1) -> numpad digit 1..9 (6 = forward). */
export function toNumpad(input, face = 1) {
  const xr = Math.sign(input?.x ?? 0) * (face < 0 ? -1 : 1), y = Math.sign(input?.y ?? 0);
  return 5 + xr + 3 * y;
}
export const NUMPAD_ARROWS = Object.freeze({ 1: '↙', 2: '↓', 3: '↘', 4: '←', 5: '·', 6: '→', 7: '↖', 8: '↑', 9: '↗' });
export const BUTTON_SHORT = Object.freeze({ lp: 'LP', mp: 'MP', hp: 'HP', lk: 'LK', mk: 'MK', hk: 'HK' });

export const pressedButtons = (input) => BUTTONS.filter((b) => input?.[b]);
/** "6 LP+MK" style label. */
export function notation(input, face = 1) {
  const btn = pressedButtons(input).map((b) => BUTTON_SHORT[b]).join('+');
  return btn ? `${toNumpad(input, face)} ${btn}` : String(toNumpad(input, face));
}

/** Run-length input history: push(input, face) once per sim frame; entries() newest first [{dir, arrow, buttons, frames}]. */
export function createInputHistory(max = 14) {
  let list = [];
  return {
    push(input, face = 1) {
      const dir = toNumpad(input, face), buttons = pressedButtons(input);
      const key = dir + ':' + buttons.join(',');
      const top = list[0];
      if (top && top.key === key) { top.frames = Math.min(top.frames + 1, 999); return; }
      list.unshift({ key, dir, arrow: NUMPAD_ARROWS[dir], buttons, frames: 1 });
      if (list.length > max) list.length = max;
    },
    entries: () => list.map(({ key, ...e }) => e),
    clear() { list = []; },
  };
}
