// Arcade progress in localStorage: boss unlock flag (jesse + kujo, set when arcade is cleared) and the fighters who cleared it.
// Pure over an injectable storage; `?unlock=1` (dev) unlocks without touching storage.
import { GAME_ID } from '../core/config.js';

export const PROGRESS_KEY = `${GAME_ID}.progress`;
const store = (s) => { try { return s ?? (typeof localStorage !== 'undefined' ? localStorage : null); } catch { return null; } };

export function loadProgress(storage) {
  try {
    const o = JSON.parse(store(storage)?.getItem(PROGRESS_KEY) ?? 'null');
    return { unlocked: o?.unlocked === true, cleared: Array.isArray(o?.cleared) ? o.cleared.filter((x) => typeof x === 'string') : [] };
  } catch { return { unlocked: false, cleared: [] }; }
}
export function saveProgress(p, storage) {
  try { store(storage)?.setItem(PROGRESS_KEY, JSON.stringify({ unlocked: !!p.unlocked, cleared: [...new Set(p.cleared ?? [])] })); return true; } catch { return false; }
}
/** Record an arcade clear: unlocks the bosses. Returns the new progress. */
export function recordClear(fighterId, storage) {
  const p = loadProgress(storage);
  p.unlocked = true;
  if (fighterId && !p.cleared.includes(fighterId)) p.cleared.push(fighterId);
  saveProgress(p, storage);
  return p;
}
/** Is this roster entry selectable? Boss entries (unlock:'boss') need the flag or ?unlock=1. */
export function isSelectable(entry, { unlocked = false, devUnlock = false } = {}) {
  if (!entry) return false;
  return !entry.unlock || unlocked || devUnlock;
}
