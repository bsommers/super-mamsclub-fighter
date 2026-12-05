// Pure helpers over the sim's data (ROSTER / STAGES / LADDER may be arrays or id-keyed objects): lists, grid navigation,
// fallback portrait silhouettes (SVG data URLs), arcade ladder stepping. No DOM; tested in test/ui/roster-view.test.mjs.

export const BOSS_IDS = Object.freeze(['jesse', 'kujo']);
export const GRID_COLS = 6;

/** Array of entries with `id` from an array or an {id: entry} object. */
export function asList(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data.filter((e) => e && e.id);
  return Object.entries(data).map(([id, e]) => ({ id, ...e }));
}
export const byId = (list, id) => list.find((e) => e.id === id) ?? null;

/** Grid cursor move (wraps per row/column) over `n` slots in `cols` columns. */
export function gridMove(i, dir, n, cols = GRID_COLS) {
  if (n <= 0) return 0;
  const rows = Math.ceil(n / cols);
  let r = Math.floor(i / cols), c = i % cols;
  if (dir === 'left') c = (c - 1 + cols) % cols;
  else if (dir === 'right') c = (c + 1) % cols;
  else if (dir === 'up') r = (r - 1 + rows) % rows;
  else if (dir === 'down') r = (r + 1) % rows;
  let j = r * cols + c;
  if (j >= n) j = dir === 'right' ? r * cols : dir === 'left' ? n - 1 : Math.min(n - 1, c);
  return j;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Fallback portrait: coloured silhouette bust with initials on a navy card, as an SVG data URL. */
export function silhouetteURL(entry, { locked = false } = {}) {
  const color = locked ? '#20263f' : (/^#[0-9a-f]{3,8}$/i.test(entry?.color ?? '') ? entry.color : '#c8102e');
  const initials = locked ? '?' : String(entry?.name ?? entry?.id ?? '?').split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  const ears = /pete|colby|fatniss|tripper|jesse|ferret|bunny/.test(entry?.id ?? '') && !locked;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a5a"/><stop offset="1" stop-color="#0a1024"/></linearGradient></defs>`
    + `<rect width="120" height="120" fill="url(#g)"/>`
    + (ears ? `<path d="M38 40 L44 14 L56 36 Z M82 40 L76 14 L64 36 Z" fill="${color}"/>` : '')
    + `<circle cx="60" cy="50" r="24" fill="${color}"/>`
    + `<path d="M18 120 C20 88 40 76 60 76 C80 76 100 88 102 120 Z" fill="${color}"/>`
    + `<text x="60" y="58" font-family="Arial Black,Arial,sans-serif" font-size="20" font-weight="900" text-anchor="middle" fill="#fff" fill-opacity=".85">${esc(initials)}</text>`
    + `</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

/** Arcade: ladder entries -> matches for the player's fighter. The player's fighter replaces any `p1` in the entry. */
export function arcadeMatch(ladder, index, playerId, { difficulty = 4 } = {}) {
  const list = asList(ladder);
  const e = list[index];
  if (!e) return null;
  const shift = (difficulty | 0) - 4;
  const lvl = Math.max(1, Math.min(8, (e.cpuLevel ?? 4) + shift));
  return { ...e, index, p1: playerId, cpuLevel: lvl, last: index === list.length - 1, total: list.length };
}

/** Random pick (seeded by a function returning 0..1) among selectable ids. */
export function randomPick(ids, rnd = Math.random) {
  return ids.length ? ids[Math.floor(rnd() * ids.length) % ids.length] : null;
}
