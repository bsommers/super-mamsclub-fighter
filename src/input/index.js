// Input manager: keyboard (two remappable players), Gamepad API (pad 0 = P1, pad 1 = P2), touch (P1).
// sample(player) -> engine input; menu events {player, action, source} for screens; capture() for remapping.
import { DEFAULT_KEYMAP, keysToInput, mergeInputs, loadKeymap, saveKeymap, findBinding, RESERVED, neutralInput, cloneKeymap } from './keymap.js';
import { padToInput, padMenuState, createEdges, listPads, loadPadmap, savePadmap, PAD } from './gamepad.js';
import { createTouchPad } from './touch.js';

/** Pure: key code -> menu action for a keymap (directions, punches = confirm, HK = back) or null. */
export function keyMenuAction(map, code) {
  if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') return { player: 0, action: 'confirm' };
  if (code === 'Escape' || code === 'Backspace') return { player: 0, action: 'back' };
  const b = findBinding(map, code);
  if (!b) return null;
  const player = b.player === 'p1' ? 0 : 1;
  const A = { up: 'up', down: 'down', left: 'left', right: 'right', lp: 'confirm', mp: 'confirm', hp: 'confirm', hk: 'back', lk: 'alt', mk: 'alt' };
  return { player, action: A[b.action] };
}

export function createInput({ target = globalThis, storage, touchParent } = {}) {
  let keymap = loadKeymap(storage);
  let padmap = loadPadmap(storage);
  const held = new Set();
  const menuFns = new Set();
  let capture = null;
  const padEdges = [createEdges(), createEdges(), createEdges(), createEdges()];
  const padPrev = [[], [], [], []];
  const touch = createTouchPad({ parent: touchParent });
  const emit = (ev) => { for (const fn of [...menuFns]) fn(ev); };

  const onDown = (e) => {
    if (capture) {
      if (e.code === 'Escape') { const c = capture; capture = null; c.fn(null); e.preventDefault?.(); return; }
      if (RESERVED.has(e.code)) return;
      const c = capture; capture = null; c.fn({ kind: 'key', code: e.code }); e.preventDefault?.(); return;
    }
    if (findBinding(keymap, e.code) && e.preventDefault) e.preventDefault(); // arrows/space must not scroll the page
    if (!e.repeat) { const a = keyMenuAction(keymap, e.code); if (a) emit({ ...a, source: 'key', code: e.code }); }
    held.add(e.code);
  };
  const onUp = (e) => held.delete(e.code);
  const onBlur = () => held.clear();
  if (target?.addEventListener) {
    target.addEventListener('keydown', onDown);
    target.addEventListener('keyup', onUp);
    target.addEventListener('blur', onBlur);
  }

  let pads = [];
  const api = {
    get keymap() { return keymap; },
    get padmap() { return padmap; },
    held,
    touch,
    setKeymap(m) { keymap = cloneKeymap(m); saveKeymap(keymap, storage); },
    resetKeymap() { api.setKeymap(DEFAULT_KEYMAP); },
    setPadmap(m) { padmap = { ...m }; savePadmap(padmap, storage); },
    /** Read pads once per animation frame; emits pad menu events (and feeds capture). */
    poll() {
      pads = listPads();
      pads.forEach((p, i) => {
        if (i > 3) return;
        const now = p.buttons.map((b) => !!(b.pressed || b.value > 0.5));
        if (capture && capture.pads) {
          const idx = now.findIndex((v, j) => v && !padPrev[i][j]);
          if (idx >= 0 && idx !== PAD.START) { const c = capture; capture = null; c.fn({ kind: 'pad', button: idx, pad: i }); }
        }
        padPrev[i] = now;
        const edges = padEdges[i](padMenuState(p));
        for (const action of Object.keys(edges)) emit({ player: Math.min(i, 1), action, source: 'pad', pad: i });
      });
    },
    padCount: () => pads.length,
    /** Engine input for player 0|1. mergeOther: P1 also accepts P2's keys (single-player convenience). */
    sample(player, { mergeOther = false, touch: useTouch = player === 0 } = {}) {
      if (capture) return neutralInput();
      const own = keysToInput(held, player === 0 ? keymap.p1 : keymap.p2);
      const other = mergeOther ? keysToInput(held, player === 0 ? keymap.p2 : keymap.p1) : null;
      const pad = pads[player] ? padToInput(pads[player], padmap) : null;
      const extraPad = mergeOther && pads[1 - player] ? padToInput(pads[1 - player], padmap) : null;
      return mergeInputs(own, pad, useTouch ? touch.sample() : null, other, extraPad);
    },
    onMenu(fn) { menuFns.add(fn); return () => menuFns.delete(fn); },
    /** Next key (or pad button when pads=true) goes to fn({kind, code|button}) instead of the game; Esc cancels -> fn(null). */
    capture(fn, { pads: wantPads = false } = {}) { capture = { fn, pads: wantPads }; return () => { if (capture?.fn === fn) capture = null; }; },
    get capturing() { return !!capture; },
    dispose() {
      target?.removeEventListener?.('keydown', onDown); target?.removeEventListener?.('keyup', onUp); target?.removeEventListener?.('blur', onBlur);
      touch.dispose();
    },
  };
  return api;
}
