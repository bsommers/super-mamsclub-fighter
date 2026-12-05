// CPU opponent (ARCHITECTURE.md §4.6). createCpu({ level: 1..8, seed }) -> { next(snapshot, me) -> input }.
// Deterministic: its own mulberry32 state; no Math.random. It reads only the public snapshot (§4.3) plus the static roster data,
// perceives the opponent through a reaction delay of (9 - level) * 3 frames, and types every special out as a motion, frame by
// frame, so it goes through exactly the same input parser as a human. All state is plain JSON (getState / setState for clones).
import { ROSTER } from '../data/roster.js';
import { BUTTONS, parseCommand, moveTotal, TUNE } from '../lib/fighter2d.js';

const NEUTRAL = Object.freeze({ x: 0, y: 0, lp: false, mp: false, hp: false, lk: false, mk: false, hk: false });

/** Difficulty knobs per level (1..8). `bot` is the autopilot's superhuman profile. */
export function cpuProfile(level) {
  if (level === 'bot') return { delay: 1, block: 1, antiAir: 0.97, punish: 1, confirm: 1, tech: 0.9, aggression: 0.55, mistakes: 0, superUse: 1 };
  const L = Math.max(1, Math.min(8, Math.round(level)));
  return {
    delay: (9 - L) * 3, block: 0.12 + L * 0.095, antiAir: 0.05 + L * 0.1, punish: 0.1 + L * 0.1, confirm: 0.05 + L * 0.11,
    tech: L >= 3 ? (L - 2) * 0.1 : 0, aggression: 0.35 + L * 0.03, mistakes: Math.max(0, 0.25 - L * 0.03), superUse: 0.2 + L * 0.1,
  };
}

// ---------- static analysis of a fighter def (cached) ----------
const CACHE = new Map();
const DIGITS = { '236': [2, 3, 6], '214': [2, 1, 4], '623': [6, 2, 3], '41236': [4, 1, 2, 3, 6], '63214': [6, 3, 2, 1, 4], '22': [2, 5, 2], '236236': [2, 3, 6, 2, 3, 6] };
export function analyse(def) {
  if (CACHE.has(def.id)) return CACHE.get(def.id);
  const moves = [];
  const add = (key, mv, extra = {}) => moves.push({ key, mv, total: moveTotal(mv), reach: mv.hitbox ? mv.hitbox.x + mv.hitbox.w : 0, ...extra });
  for (const g of ['stand', 'crouch', 'air']) for (const b of BUTTONS) add(`n.${g}.${b}`, def.normals[g][b], { group: g, button: b });
  def.specials.forEach((s, i) => add(`s.${i}`, s.move, { cmd: parseCommand(s.command), special: true }));
  if (def.super) add('super', def.super.move, { cmd: parseCommand(def.super.command), isSuper: true });
  for (const m of moves) {
    const mv = m.mv, travel = (mv.motion ?? []).reduce((a, s) => a + Math.max(0, (s.vx ?? 0)) * (Math.min(s.to, mv.startup + mv.active) - s.from + 1), 0);
    m.reach += travel * 0.8;
    m.role = mv.grab ? 'grab' : mv.projectile ? ((mv.projectile.vy ?? 0) > 2 ? 'antiAir' : 'projectile') : mv.air ? 'air' : (mv.invuln && (mv.motion ?? []).some((s) => s.vy > 0)) ? 'antiAir'
      : (mv.motion ?? []).some((s) => (s.vx ?? 0) > 4) ? 'dash' : (mv.motion ?? []).some((s) => s.vy > 0) ? 'hop' : 'strike';
    if (mv.projectile) m.reach = m.role === 'projectile' ? 2000 : 160;
    if (m.role === 'grab') m.reach = mv.grab.range;
  }
  const byAnim = new Map();
  for (const m of moves) { const k = `${m.mv.pose}|${m.total}`; if (!byAnim.has(k)) byAnim.set(k, []); byAnim.get(k).push(m); }
  const projLevel = {};
  for (const m of moves) if (m.mv.projectile) projLevel[m.mv.projectile.kind] = m.mv.level;
  const a = { def, moves, byAnim, projLevel, half: def.pushbox.w / 2, specials: moves.filter((m) => m.special), sup: moves.find((m) => m.isSuper) };
  CACHE.set(def.id, a);
  return a;
}

// ---------- rng ----------
function rand(S) {
  S.rng = (S.rng + 0x6d2b79f5) >>> 0;
  let t = S.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (S, arr) => arr[Math.floor(rand(S) * arr.length)];
function weighted(S, opts) {
  const tot = opts.reduce((a, o) => a + Math.max(0, o[1]), 0);
  if (tot <= 0) return null;
  let r = rand(S) * tot;
  for (const [v, w] of opts) { r -= Math.max(0, w); if (r <= 0) return v; }
  return opts[opts.length - 1][0];
}

// ---------- input helpers ----------
const dirInput = (d, face, extra = {}) => { const col = (d - 1) % 3, row = Math.floor((d - 1) / 3); return { ...NEUTRAL, x: (col - 1) * face, y: row - 1, ...extra }; };
const BTN = (cmd) => ({ P: 'mp', K: 'mk', LP: 'lp', MP: 'mp', HP: 'hp', LK: 'lk', MK: 'mk', HK: 'hk' }[cmd.button]);
function typeCommand(cmd, face) {
  const b = { [BTN(cmd)]: true };
  if (cmd.motion === '[4]6') return [dirInput(6, face, b)];
  if (cmd.motion === '[2]8') return [dirInput(8, face, b)];
  const ds = DIGITS[cmd.motion], out = [NEUTRAL];
  ds.forEach((d, i) => out.push(dirInput(d, face, i === ds.length - 1 ? b : {})));
  return out;
}

// ---------- reading the opponent ----------
function readMove(an, f) {
  if (f.state !== 'attack') return null;
  const c = an.byAnim.get(`${f.anim}|${f.animLen}`);
  if (!c || !c.length) return null;
  const m = c[0], mv = m.mv;
  const level = c.some((x) => x.mv.level === 'overhead' || x.group === 'air') ? 'overhead' : c.some((x) => x.mv.level === 'low') ? 'low' : 'mid';
  const phase = f.animFrame <= mv.startup ? 'startup' : f.animFrame <= mv.startup + mv.active ? 'active' : 'recovery';
  return { m, mv, level, phase, left: m.total - f.animFrame, grab: c.some((x) => x.mv.grab) };
}
function hurtTop(an, f) { const h = an.def.pushbox; return f.crouching ? h.crouchH : h.h; }
function canReach(myA, m, opA, op, dist) {
  if (m.role === 'projectile') return true;
  if (m.role === 'grab') return dist - myA.half - opA.half <= m.mv.grab.range - 4;
  const hb = m.mv.hitbox; if (!hb) return false;
  if (dist - opA.half > m.reach - 4) return false;
  if (op.airborne) return true;
  const top = hurtTop(opA, op);
  return hb.y < top - 4;
}

// ---------- the CPU ----------
export function createCpu({ level = 4, seed = 1, state = null } = {}) {
  const P = cpuProfile(level);
  const S = state ? structuredClone(state) : {
    rng: ((seed * 2654435761) >>> 0) || 7, level, obs: [], queue: [], planT: 0, threatKey: null, blockOk: false, aaOk: false,
    chargeB: 0, chargeD: 0, lastFace: 1, confirmKey: null, punishKey: null, holdBack: 0, airPressed: false, prevOpState: null,
  };

  function out(inp, face) {
    // charge bookkeeping (what the engine will see)
    if (inp.x === -face) S.chargeB++; else S.chargeB = 0;
    if (inp.y < 0) S.chargeD++; else S.chargeD = 0;
    return inp;
  }
  const charged = (cmd) => (cmd.motion === '[4]6' ? S.chargeB >= TUNE.chargeFrames + 1 : cmd.motion === '[2]8' ? S.chargeD >= TUNE.chargeFrames + 1 : true);
  const usable = (m, meter, snap, me) => {
    if (m.isSuper && meter < TUNE.superCost) return false;
    if (m.mv.projectile && snap.projectiles.some((p) => p.owner === me)) return false;
    return !m.cmd || charged(m.cmd);
  };
  function doMove(m, face) {
    if (m.cmd) S.queue = typeCommand(m.cmd, face);
    else if (m.group === 'crouch') S.queue = [dirInput(2, face, { [m.button]: true })];
    else S.queue = [{ ...NEUTRAL, [m.button]: true }];
    return S.queue.shift();
  }

  function next(snap, me) {
    const my = snap.fighters[me], op = snap.fighters[1 - me], face = my.face;
    const myA = analyse(ROSTER[my.id]), opA = analyse(ROSTER[op.id]);
    S.obs.push({ f: op, proj: snap.projectiles.filter((p) => p.owner !== me) });
    if (S.obs.length > 32) S.obs.shift();
    if (snap.phase !== 'fight') { S.queue = []; return out(NEUTRAL, face); }
    const seen = S.obs[Math.max(0, S.obs.length - 1 - P.delay)];
    const so = seen.f, dist = Math.abs(op.x - my.x), sdist = Math.abs(so.x - my.x);
    const back = (crouch) => dirInput(crouch ? 1 : 4, face);

    // --- not actionable: keep guarding, tech throws ---
    if (my.state === 'thrown') {
      S.queue = [];
      if (S.techKey !== snap.ticks - my.animFrame) { S.techKey = snap.ticks - my.animFrame; S.techOk = rand(S) < P.tech; }
      const at = Math.min(P.delay, 4) + 1; // a throw is read from its start-up pose: a late reaction still fits the window
      return out(S.techOk && my.animFrame === at ? { ...NEUTRAL, lp: true, lk: true } : NEUTRAL, face);
    }
    if (['hitstun', 'knockdown', 'getup', 'dizzy', 'ko', 'win', 'lose', 'throw', 'intro'].includes(my.state)) {
      S.queue = [];
      const r = readMove(opA, so);
      return out(back(!(r && r.level === 'overhead') && !so.airborne), face);
    }
    if (my.state === 'block' && my.animLen - my.animFrame > 0) { // still in blockstun: keep the guard up
      S.queue = [];
      const r = readMove(opA, so);
      return out(back(r ? r.level !== 'overhead' && !so.airborne : my.crouching), face);
    }
    // --- my attack in progress: hit-confirm into a special / super ---
    if (my.state === 'attack') {
      if (!S.queue.length && (op.state === 'hitstun' || op.state === 'block') && op.flash <= 3) {
        const key = snap.ticks - op.flash;
        if (S.confirmKey !== key) {
          S.confirmKey = key;
          const cur = myA.moves.find((m) => `${m.mv.pose}|${m.total}` === `${my.anim}|${my.animLen}`);
          if (cur && cur.mv.cancel && rand(S) < P.confirm) {
            const hit = op.state === 'hitstun';
            const opts = myA.specials.concat(myA.sup ? [myA.sup] : []).filter((m) => usable(m, my.meter, snap, me) && m.role !== 'air' && m.role !== 'grab'
              && (cur.mv.cancel === 'special' || m.isSuper) && (m.isSuper ? hit && rand(S) < P.superUse : true) && canReach(myA, m, opA, op, dist + 30));
            const best = opts.sort((a, b) => (b.isSuper - a.isSuper) || (b.mv.damage * (b.mv.hits ?? 1) - a.mv.damage * (a.mv.hits ?? 1)))[0];
            if (best && (hit || best.role === 'projectile' || best.isSuper || rand(S) < 0.4)) return out(doMove(best, face), face);
          }
        }
      }
      if (S.queue.length) return out(S.queue.shift(), face);
      return out(NEUTRAL, face);
    }
    if (S.queue.length && my.state !== 'air') return out(S.queue.shift(), face);
    // --- airborne: time a jump attack ---
    if (my.state === 'air' || my.state === 'jumpSquat') {
      if (S.queue.length) return out(S.queue.shift(), face);
      if (my.state === 'air' && !S.airPressed && my.vy < 2 && dist < 150 && my.y < 150 && my.y > 20) {
        S.airPressed = true;
        const airSp = myA.specials.find((m) => m.role === 'air' && usable(m, my.meter, snap, me));
        if (airSp && rand(S) < 0.4) return out(doMove(airSp, face), face);
        return out({ ...NEUTRAL, [pick(S, ['hk', 'mk', 'hp', 'mp'])]: true }, face);
      }
      return out(NEUTRAL, face);
    }
    S.airPressed = false;

    // --- grounded and actionable ---
    // threats: an attack coming (delayed view), a jump-in, a projectile
    const r = readMove(opA, so);
    const projThreat = seen.proj.find((p) => (p.x - my.x) * -p.face > -40 && Math.abs(p.x - my.x) < 90 + 8 * (P.delay + 6));
    let threat = null;
    if (r && r.phase !== 'recovery' && !r.grab && (r.m.reach + opA.half + 40 >= sdist || r.m.role === 'dash')) threat = { kind: 'attack', level: r.level, key: 'a' + (snap.ticks - so.animFrame - P.delay) };
    else if (so.airborne && sdist < 260 && so.state !== 'hitstun' && so.state !== 'ko' && (so.x - my.x) * so.vx <= 0.5) threat = { kind: 'air', level: 'overhead', key: 'j' + Math.round(so.x / 400) + (so.vy > 0 ? 'u' : 'd') };
    else if (projThreat) threat = { kind: 'proj', level: opA.projLevel[projThreat.kind] ?? 'mid', key: 'p' + (snap.ticks - projThreat.age) };
    if (threat) {
      const tk = threat.kind === 'air' ? threat.kind + Math.floor(snap.ticks / 60) : threat.key;
      if (S.threatKey !== tk) { S.threatKey = tk; S.blockOk = rand(S) < P.block; S.aaOk = rand(S) < P.antiAir; }
      if (threat.kind === 'air') {
        if (S.aaOk && so.vy < 3 && op.y < 190 && op.y > 20 && dist < 150) {
          const aa = myA.specials.find((m) => m.role === 'antiAir' && usable(m, my.meter, snap, me))
            ?? myA.moves.find((m) => m.key === 'n.crouch.hp');
          return out(doMove(aa, face), face);
        }
        if (S.blockOk) return out(back(false), face);
      } else if (threat.kind === 'proj' && S.blockOk) {
        // sometimes answer a fireball with your own, or jump it when far
        const mine = myA.specials.find((m) => m.role === 'projectile' && !m.isSuper && usable(m, my.meter, snap, me));
        if (mine && dist > 250 && rand(S) < 0.25) return out(doMove(mine, face), face);
        return out(back(threat.level !== 'overhead'), face);
      } else if (S.blockOk) return out(back(threat.level !== 'overhead'), face);
    }
    // punish a whiff / blocked move in recovery
    if (r && r.phase === 'recovery' && r.left >= 4) {
      const pk = 'p' + (snap.ticks - so.animFrame);
      if (S.punishKey !== pk) {
        S.punishKey = pk;
        if (rand(S) < P.punish) {
          const ms = myA.moves.filter((m) => m.group !== 'air' && m.role !== 'air' && usable(m, my.meter, snap, me) && m.role !== 'projectile'
            && m.mv.startup + (m.cmd ? 4 : 0) <= r.left + 1 - P.delay * 0 && canReach(myA, m, opA, op, dist) && (!m.isSuper || rand(S) < P.superUse));
          const best = ms.sort((a, b) => b.mv.damage * (b.mv.hits ?? 1) - a.mv.damage * (a.mv.hits ?? 1))[0];
          if (best) return out(doMove(best, face), face);
        }
      }
    }
    // --- neutral game ---
    if (S.planT > 0 && S.plan) { S.planT--; return out(planInput(S.plan, face, my), face); }
    const style = ROSTER[my.id].style;
    const thr = analyse(ROSTER[my.id]).def.throw;
    const close = dist - myA.half - opA.half <= thr.range - 4;
    const pokes = myA.moves.filter((m) => (m.group === 'stand' || m.group === 'crouch') && canReach(myA, m, opA, op, dist) && m.mv.startup <= 11);
    const sp = (role) => myA.specials.filter((m) => m.role === role && usable(m, my.meter, snap, me) && canReach(myA, m, opA, op, dist));
    const proj = sp('projectile'), dashes = sp('dash'), hops = sp('hop'), grabs = sp('grab');
    const sup = myA.sup && usable(myA.sup, my.meter, snap, me) && canReach(myA, myA.sup, opA, op, dist) ? myA.sup : null;
    const zoner = ['zoner', 'archer', 'charge'].includes(style), A = P.aggression;
    const opDown = ['knockdown', 'getup'].includes(op.state);
    const choice = weighted(S, [
      ['approach', opDown ? 2 : (zoner ? 0.6 : 1.4) * (dist > 140 ? 1 : 0.3) * A * 2],
      ['retreat', (zoner ? 1.0 : 0.25) * (style === 'charge' ? 1.5 : 1) * (dist < 330 ? 1 : 0.2)],
      ['wait', 0.45 * (1.2 - A)],
      ['poke', pokes.length && !opDown ? 1.6 * A * 2 : 0],
      ['projectile', proj.length && !opDown ? (zoner ? 2.2 : 0.7) * (dist > 200 ? 1.5 : 0.4) : 0],
      ['dash', dashes.length && !opDown ? 0.6 * A : 0],
      ['hop', hops.length && !opDown && dist < 200 ? 0.35 : 0],
      ['grab', grabs.length && !opDown ? (style === 'grappler' ? 1.6 : 0.8) : 0],
      ['throw', close && !opDown && !op.airborne ? (style === 'grappler' ? 1.5 : 0.8) : 0],
      ['jump', dist > 150 && dist < 330 && !opDown ? (style === 'aerial' ? 0.9 : style === 'unpredictable' ? 0.5 : 0.25) * A * 2 : 0],
      ['super', sup && !opDown ? P.superUse * (sup.role === 'projectile' ? 1.2 : 0.4) : 0],
    ]) ?? 'approach';
    if (rand(S) < P.mistakes) { S.plan = { kind: pick(S, ['wait', 'jumpBack', 'approach']) }; S.planT = 10; return out(planInput(S.plan, face, my), face); }
    switch (choice) {
      case 'poke': { const m = pick(S, pokes); return out(doMove(m, face), face); }
      case 'projectile': return out(doMove(pick(S, proj), face), face);
      case 'dash': return out(doMove(pick(S, dashes), face), face);
      case 'hop': return out(doMove(pick(S, hops), face), face);
      case 'grab': return out(doMove(pick(S, grabs), face), face);
      case 'super': return out(doMove(sup, face), face);
      case 'throw': S.queue = [{ ...NEUTRAL, x: face }]; return out({ ...NEUTRAL, x: face, hp: true }, face);
      case 'jump': S.queue = [dirInput(9, face), NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]; return out(dirInput(9, face), face);
      default:
        S.plan = { kind: choice }; S.planT = 4 + Math.floor(rand(S) * (choice === 'retreat' && style === 'charge' ? 40 : 16));
        return out(planInput(S.plan, face, my), face);
    }
  }
  function planInput(plan, face) {
    switch (plan.kind) {
      case 'approach': return dirInput(6, face);
      case 'retreat': return dirInput(S.chargeD > 0 || rand(S) < 0.3 ? 1 : 4, face);
      case 'jumpBack': return dirInput(7, face);
      default: return dirInput(rand(S) < 0.5 ? 1 : 5, face);
    }
  }
  return { next, level, getState: () => structuredClone(S), profile: P, clearPlan() { S.queue = []; S.plan = null; S.planT = 0; } };
}
