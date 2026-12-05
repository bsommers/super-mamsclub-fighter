// Autopilot (docs/BOTPLAY.md, ARCHITECTURE.md §4.6): createBot({skill, seed}) -> { decide(game) -> P1 input }.
// A strong CPU for P1 so botplay proves every ladder match is winnable. skill 0 = novice (a level-1 CPU), 0<skill<1 interpolates
// the CPU level, skill >= 1 = the 'bot' profile (1-frame reactions, near-perfect guard) plus a look-ahead safety check:
// before trusting the CPU's plan it simulates the CLONED game a few dozen frames ahead (the opponent CPU is deterministic, so
// the clone is exact) and, if the plan gets it hit, tries guarding / jumping out instead and keeps the best. Deterministic, and it
// never stalls: the CPU's neutral game always ends in an approach, and the look-ahead only overrides it for a few frames.
import { createCpu } from './cpu.js';

const NEUTRAL = { x: 0, y: 0, lp: false, mp: false, hp: false, lk: false, mk: false, hk: false };
const ACTIONABLE = new Set(['idle', 'walkF', 'walkB', 'crouch', 'block']);

export function createBot({ skill = 1, seed = 1 } = {}) {
  const level = skill >= 1 ? 'bot' : Math.max(1, Math.min(8, 1 + Math.round(skill * 7)));
  const cpu = createCpu({ level, seed: (seed * 7 + 3) >>> 0 });
  const horizon = skill >= 1 ? Math.round(22 + 6 * Math.min(skill, 3)) : 0;
  let hold = null; // [input, framesLeft]

  function hpDelta(g0, g) { const a = g0.fighters, b = g.snapshot().fighters; return { dealt: a[1].hp - b[1].hp, taken: a[0].hp - b[0].hp }; }
  function simulate(game, first, plan) {
    const g = game.clone(), s0 = game.snapshot(), c = plan === 'cpu' ? createCpu({ level, state: cpu.getState() }) : null;
    for (let i = 0; i < horizon && !g.outcome; i++) {
      const s = g.snapshot();
      const inp = plan === 'cpu' ? c.next(s, 0) : i < first.frames ? first.input(s) : (s.fighters[0].state === 'block' ? first.input(s) : NEUTRAL);
      g.update(1 / 60, inp);
    }
    const d = hpDelta(s0, g);
    if (g.outcome) return g.outcome.winner === 0 ? 1e6 : -1e6;
    return d.dealt - d.taken * 1.3;
  }
  const back = (crouch) => (s) => ({ ...NEUTRAL, x: -s.fighters[0].face, y: crouch ? -1 : 0 });
  const ALTS = [
    { name: 'guardLow', frames: 99, input: back(true) },
    { name: 'guardHigh', frames: 99, input: back(false) },
    { name: 'jumpBack', frames: 2, input: (s) => ({ ...NEUTRAL, x: -s.fighters[0].face, y: 1 }) },
    { name: 'jab', frames: 1, input: () => ({ ...NEUTRAL, lp: true }) },
  ];

  return {
    skill,
    decide(game) {
      const s = game.snapshot();
      if (horizon > 0 && s.phase === 'fight') {
        if (hold && hold[1] > 0) { hold[1]--; return hold[0](game.snapshot()); }
        const me = s.fighters[0], op = s.fighters[1];
        const danger = Math.abs(op.x - me.x) < 300 || s.projectiles.some((p) => p.owner === 1);
        if (danger && ACTIONABLE.has(me.state) && !(me.state === 'block' && me.animLen > me.animFrame)) {
          const base = simulate(game, null, 'cpu');
          if (base < 0) {
            let best = null, bestV = base;
            for (const alt of ALTS) { const v = simulate(game, alt, 'alt'); if (v > bestV + 1) { bestV = v; best = alt; } }
            if (best) { cpu.clearPlan(); hold = [best.input, Math.min(best.frames, 3) - 1]; return best.input(s); }
          }
        }
      }
      return cpu.next(s, 0);
    },
  };
}
