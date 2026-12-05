// Pure HUD logic (no DOM): timer text, health with delayed red drain, super meter levels, combo text, round pips,
// announcer lines. Tested in test/ui/hud-format.test.mjs; drawn by src/ui/hud.js.

export const clamp01 = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

/** Snapshot timer (whole seconds) -> two-digit text; non-finite / negative-infinite (training) -> "∞". */
export function formatTimer(t) {
  if (t == null || !Number.isFinite(t)) return '∞';
  return String(Math.max(0, Math.ceil(t))).padStart(2, '0');
}
export const hpFraction = (hp, maxHp) => clamp01(maxHp > 0 ? hp / maxHp : 0);

/**
 * Delayed drain: the red "damage" bar holds for `hold` s after damage, then slides down to the health at `rate` per second.
 * Health going up (new round, training refill) snaps both. state = { shown, red, holdT } (fractions).
 */
export function createDrain() { return { shown: 1, red: 1, holdT: 0 }; }
export function stepDrain(st, frac, dt, { hold = 0.55, rate = 0.55 } = {}) {
  frac = clamp01(frac);
  if (frac > st.shown + 1e-6) { st.shown = frac; st.red = Math.max(st.red, frac); if (frac >= st.red) st.red = frac; st.holdT = 0; return st; }
  if (frac < st.shown - 1e-6) { st.shown = frac; st.holdT = hold; }
  if (st.holdT > 0) st.holdT = Math.max(0, st.holdT - dt);
  else if (st.red > st.shown) st.red = Math.max(st.shown, st.red - rate * dt);
  if (st.red < st.shown) st.red = st.shown;
  return st;
}

/** Super meter: {frac of the current level, level (stocks), full} for meter 0..max, one stock per `per`. */
export function meterInfo(meter, max = 1000, per = 1000) {
  const m = Math.max(0, Math.min(max, Number.isFinite(meter) ? meter : 0));
  const level = Math.floor(m / per + 1e-9);
  const rest = m - level * per;
  const full = m >= max;
  return { level, frac: full ? 1 : clamp01(rest / per), full };
}

export const comboText = (n) => (Number.isFinite(n) && n >= 2 ? `${n} HITS` : '');

/** Round pips for one side: `rounds` slots (wins needed), filled = won. */
export const roundPips = (wins, rounds) => Array.from({ length: Math.max(1, rounds | 0) }, (_, i) => i < (wins | 0));

/** Short display name for the HUD: "Ned the Pharmacist" -> "NED THE PHARMACIST" (trimmed to max chars at a word). */
export function hudName(name, max = 18) {
  const s = String(name ?? '').toUpperCase().trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max + 1).lastIndexOf(' ');
  return (cut > 4 ? s.slice(0, cut) : s.slice(0, max)).trim();
}

/**
 * Bus event -> announcer line { text, cls, ms } or null. Lines are original (§7).
 * ctx = { rounds (wins needed), wins:[a,b], names:[a,b], hp:[fracA, fracB] }.
 */
export function announce(type, p = {}, ctx = {}) {
  const rounds = ctx.rounds ?? 2, wins = ctx.wins ?? [0, 0];
  switch (type) {
    case 'roundStart': {
      const last = wins[0] === rounds - 1 && wins[1] === rounds - 1 && rounds > 1;
      return { text: last ? 'FINAL ROUND' : `ROUND ${p.round ?? 1}`, cls: 'round', ms: 1300 };
    }
    case 'fight': return { text: 'GO!', cls: 'go', ms: 800 };
    case 'ko': return { text: 'K.O.', cls: 'ko', ms: 1600 };
    case 'timeUp': return { text: 'TIME!', cls: 'time', ms: 1400 };
    case 'roundEnd': {
      if (p.winner == null) return { text: 'DRAW', cls: 'draw', ms: 1400 };
      const hp = ctx.hp?.[p.winner];
      if (p.reason === 'ko' && hp >= 0.999) return { text: 'CLEAN SWEEP!', cls: 'perfect', ms: 1500 };
      return null;
    }
    case 'matchEnd': {
      if (p.winner == null) return { text: 'DRAW GAME', cls: 'win', ms: 2200 };
      const nm = ctx.names?.[p.winner];
      return { text: nm ? `${hudName(nm, 14)} WINS` : `PLAYER ${p.winner + 1} WINS`, cls: 'win', ms: 2400 };
    }
    case 'dizzy': return { text: 'SEEING STARS', cls: 'small', ms: 900 };
    case 'tech': return { text: 'ESCAPE!', cls: 'small', ms: 700 };
    default: return null;
  }
}

/** Damage scaling preview not needed; combo label shown on the attacker's side: returns { side, text } for a hit event. */
export function comboFromHit(p) {
  if (!p || p.blocked) return null;
  const t = comboText(p.combo);
  return t ? { side: p.attacker === 1 ? 1 : 0, text: t, n: p.combo } : null;
}
