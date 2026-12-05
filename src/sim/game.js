// Game wrapper (ARCHITECTURE.md §4.5) over the generic engine src/lib/fighter2d.js, keeping the factory BOTPLAY contract
// (docs/BOTPLAY.md): createGame({seed, level, bus}) -> { update(dt, input), snapshot(), clone(), t, ticks, score, outcome }.
// level = a ladder entry { id, p1, p2, stage, cpuLevel, rounds, roundTime, p2human? } (src/data/ladder.js, src/levels/*.json).
// `input` is P1's held input (with level.p2human: [inP1, inP2]); P2 is driven by src/sim/cpu.js. outcome = {win: P1 won, reason}.
// Pure, deterministic, DOM-free.
import { createMatch } from '../lib/fighter2d.js';
import { getFighter } from '../data/roster.js';
import { getStage } from '../data/stages.js';
import { LADDER } from '../data/ladder.js';
import { createCpu } from './cpu.js';

/** The first arcade match (the browser default; same data as src/levels/arcade-01-*.json). */
export const DEFAULT_LEVEL = Object.freeze({ ...LADDER[0] });
const DIFF_SHIFT = { easy: -2, medium: 0, hard: 1, insane: 2 };
export const cpuLevelFor = (level) => Math.max(1, Math.min(8, (level.cpuLevel ?? 4) + (DIFF_SHIFT[level.difficulty] ?? 0)));

/**
 * Versus / arcade session for the shell. cpu: [null|level, null|level] (null = human side, fed through update's inputs).
 * Returns { update(dt, [inA, inB]), snapshot(), clone(), t, ticks, outcome (engine {winner, reason}), match, cpuLevels }.
 */
export function createMatchFromSelection({ seed = 1, p1 = 'ned', p2 = 'pete', stage, cpu = [null, 4], rounds = 2, roundTime = 99, introFrames = 90, bus = null, training = null } = {}) {
  const st = getStage(stage ?? getFighter(p2).home);
  const match = createMatch({ seed, fighters: [getFighter(p1), getFighter(p2)], stage: { halfWidth: st.halfWidth, maxGap: st.maxGap }, rounds, roundTime, introFrames, bus });
  const cpus = cpu.map((lvl, i) => (lvl == null ? null : createCpu({ level: lvl, seed: (seed * 31 + i * 7919 + 1) >>> 0 })));
  return wrapSession(match, cpus, { seed, p1, p2, stage: st.id, cpu: [...cpu], training: training ? { ...training } : null });
}
// Training dummy for P2 (when P2 is not a CPU): 'stand' | 'crouch' | 'jump' | 'block' (stand guard) | 'crouchBlock'.
function dummyInput(mode, f) {
  switch (mode) {
    case 'crouch': return { x: 0, y: -1 };
    case 'jump': return { x: 0, y: 1 };
    case 'block': return { x: -f.face, y: 0 };
    case 'crouchBlock': return { x: -f.face, y: -1 };
    default: return { x: 0, y: 0 };
  }
}
const BUSY = new Set(['hitstun', 'knockdown', 'thrown', 'dizzy', 'ko']);
/** Training refills (mutates the match state between ticks, never inside the engine step). */
function applyTraining(match, tr) {
  const st = match.state;
  if (st.phase === 'fight' && st.timer > 0) st.timer = Math.max(st.timer, 60 * 60);
  for (const f of st.fighters) {
    if (tr.infiniteMeter) f.meter = 1000;
    if (tr.infiniteHealth && f.hp > 0 && (!BUSY.has(f.state) || f.hp < f.maxHp * 0.4)) f.hp = f.maxHp;
  }
}
function wrapSession(match, cpus, info) {
  const tr = info.training;
  return {
    info,
    update(dt, inputs = []) {
      const snap = cpus.some(Boolean) || tr?.dummy ? match.snapshot() : null;
      const ins = [0, 1].map((i) => (cpus[i] ? cpus[i].next(snap, i) : i === 1 && tr?.dummy && tr.dummy !== 'human' ? dummyInput(tr.dummy, snap.fighters[1]) : inputs[i] ?? null));
      match.update(dt, ins);
      if (tr) applyTraining(match, tr);
    },
    snapshot: () => match.snapshot(),
    clone: () => wrapSession(match.clone(), cpus.map((c) => (c ? createCpu({ level: c.level, state: c.getState() }) : null)), info),
    get t() { return match.t; }, get ticks() { return match.ticks; }, get outcome() { return match.outcome; },
    get match() { return match; }, cpuLevels: cpus.map((c) => c?.level ?? null),
  };
}

export function createGame({ seed = 1, level = DEFAULT_LEVEL, bus = null } = {}) {
  const lv = { ...DEFAULT_LEVEL, ...level };
  const session = createMatchFromSelection({
    seed, p1: lv.p1, p2: lv.p2, stage: lv.stage, cpu: [null, lv.p2human ? null : cpuLevelFor(lv)],
    rounds: lv.rounds ?? 2, roundTime: lv.roundTime ?? 99, introFrames: lv.introFrames ?? 90, bus,
  });
  return wrapGame(session, lv);
}
function wrapGame(session, lv) {
  const outcome = () => { const o = session.outcome; return o ? { win: o.winner === 0, reason: o.reason } : null; };
  return {
    level: lv,
    update(dt, input) { session.update(dt, lv.p2human && Array.isArray(input) ? input : [input ?? null, null]); },
    snapshot() {
      const s = session.snapshot(), p = s.fighters[0];
      return { ...s, level: lv.id, player: { x: p.x, y: p.y, hp: p.hp } };
    },
    clone: () => wrapGame(session.clone(), lv),
    get t() { return session.t; }, get ticks() { return session.ticks; }, get outcome() { return outcome(); },
    get score() {
      const s = session.snapshot(), p = s.fighters[0];
      return s.wins[0] * 1000 + Math.round((p.hp / p.maxHp) * 1000) + (s.outcome?.winner === 0 ? Math.max(0, 600 - Math.round(s.t * 2)) : 0);
    },
    get session() { return session; },
  };
}
