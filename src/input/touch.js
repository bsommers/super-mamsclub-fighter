// Touch controls for P1: a floating stick on the left half of the screen + 6 held attack buttons (LP MP HP / LK MK HK).
// The DOM layer is thin; the mapping (stickDir, buttons) is pure and tested. Only shown on touch devices while fighting.
import { BUTTONS, neutralInput } from './keymap.js';
import { stickDir } from './gamepad.js';

export const TOUCH_LAYOUT = Object.freeze([
  ['lp', 'LP'], ['mp', 'MP'], ['hp', 'HP'],
  ['lk', 'LK'], ['mk', 'MK'], ['hk', 'HK'],
]);

/** Pure: stick offset in px from its origin -> {x, y}. */
export function touchStick(dx, dy, radius = 56) {
  return stickDir(dx / radius, dy / radius, 0.35);
}

export const isTouchDevice = () => typeof window !== 'undefined' && ('ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0);

/**
 * createTouchPad(parent?) -> { sample() -> input, show(bool), active, dispose() }.
 * Without a DOM (node) it returns a neutral pad.
 */
export function createTouchPad({ parent, radius = 56, force = false } = {}) {
  const held = new Set();
  let stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  let used = false;
  const pad = {
    sample() {
      const out = neutralInput();
      if (stick.id !== null) { const d = touchStick(stick.x - stick.ox, stick.y - stick.oy, radius); out.x = d.x; out.y = d.y; }
      for (const b of BUTTONS) out[b] = held.has(b);
      return out;
    },
    get active() { return used; },
    show() {}, dispose() {},
  };
  if (typeof document === 'undefined' || (!force && !isTouchDevice())) return pad;

  const root = document.createElement('div');
  root.id = 'touchpad'; root.hidden = true;
  const zone = document.createElement('div'); zone.className = 'tp-zone';
  const knobBase = document.createElement('div'); knobBase.className = 'tp-base'; knobBase.hidden = true;
  const knob = document.createElement('div'); knob.className = 'tp-knob'; knobBase.appendChild(knob);
  const grid = document.createElement('div'); grid.className = 'tp-buttons';
  root.append(zone, knobBase, grid);
  for (const [id, label] of TOUCH_LAYOUT) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tp-btn tp-' + id; b.textContent = label; b.setAttribute('aria-label', label);
    const down = (e) => { e.preventDefault(); held.add(id); used = true; b.classList.add('on'); };
    const up = (e) => { e.preventDefault(); held.delete(id); b.classList.remove('on'); };
    b.addEventListener('touchstart', down, { passive: false });
    b.addEventListener('touchend', up, { passive: false });
    b.addEventListener('touchcancel', up, { passive: false });
    grid.appendChild(b);
  }
  const place = () => {
    knobBase.style.left = stick.ox + 'px'; knobBase.style.top = stick.oy + 'px';
    const dx = Math.max(-radius, Math.min(radius, stick.x - stick.ox)), dy = Math.max(-radius, Math.min(radius, stick.y - stick.oy));
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  zone.addEventListener('touchstart', (e) => {
    e.preventDefault(); used = true;
    const t = e.changedTouches[0];
    if (stick.id === null) { stick = { id: t.identifier, ox: t.clientX, oy: t.clientY, x: t.clientX, y: t.clientY }; knobBase.hidden = false; place(); }
  }, { passive: false });
  zone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === stick.id) { stick.x = t.clientX; stick.y = t.clientY; place(); }
  }, { passive: false });
  const end = (e) => {
    for (const t of e.changedTouches) if (t.identifier === stick.id) { stick.id = null; knobBase.hidden = true; }
  };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
  (parent ?? document.body).appendChild(root);
  pad.show = (v) => { root.hidden = !v; if (!v) { held.clear(); stick.id = null; knobBase.hidden = true; } };
  pad.dispose = () => root.remove();
  return pad;
}
