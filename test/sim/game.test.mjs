// Game wrapper + CPU (ARCHITECTURE.md §4.5, §4.6): BOTPLAY contract shape, determinism + clone, CPU determinism and that the CPU
// drives specials through the motion parser, versus sessions, and a full arcade match finishing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, createMatchFromSelection, DEFAULT_LEVEL, cpuLevelFor } from '../../src/sim/game.js';
import { createCpu, cpuProfile } from '../../src/sim/cpu.js';
import { createBot } from '../../src/sim/autopilot.js';
import { LADDER } from '../../src/data/ladder.js';
import { createBus } from '../../src/core/events.js';
import { DT } from '../../src/core/defs.js';

const idle = { x: 0, y: 0 };
test('createGame keeps the BOTPLAY contract', () => {
  const g = createGame({ seed: 3, level: LADDER[0], bus: createBus() });
  for (const k of ['update', 'snapshot', 'clone']) assert.equal(typeof g[k], 'function');
  assert.equal(g.outcome, null); assert.equal(g.t, 0); assert.equal(typeof g.score, 'number');
  g.update(DT, idle);
  const s = g.snapshot();
  assert.ok(Number.isFinite(s.player.x) && Number.isFinite(s.player.y));
  assert.equal(s.fighters[0].id, 'ned'); assert.equal(s.fighters[1].id, 'pete');
  assert.deepEqual(DEFAULT_LEVEL, LADDER[0]);
});
test('game: same seed + inputs -> identical snapshots; clone replays identically and leaves the original alone', () => {
  const mk = () => createGame({ seed: 11, level: LADDER[5] });
  const a = mk(), b = mk(), inp = (i) => ({ x: i % 50 < 25 ? 1 : -1, y: i % 90 < 10 ? -1 : 0, lp: i % 17 === 0, hk: i % 41 === 0 });
  for (let i = 0; i < 1200; i++) { a.update(DT, inp(i)); b.update(DT, inp(i)); }
  assert.deepEqual(a.snapshot(), b.snapshot());
  const c = a.clone(), t = a.t;
  assert.deepEqual(c.snapshot(), a.snapshot());
  for (let i = 0; i < 600; i++) c.update(DT, inp(i));
  assert.equal(a.t, t);
  for (let i = 0; i < 600; i++) a.update(DT, inp(i));
  assert.deepEqual(c.snapshot(), a.snapshot(), 'clone (with its CPU state) replays like the original');
});
test('CPU is deterministic per seed and differs across seeds; profiles scale with level', () => {
  const play = (seed) => { const g = createMatchFromSelection({ seed, p1: 'cujo', p2: 'fatniss', cpu: [5, 5] }); for (let i = 0; i < 1500; i++) g.update(DT, []); return JSON.stringify(g.snapshot()); };
  assert.equal(play(4), play(4));
  assert.notEqual(play(4), play(5));
  assert.equal(cpuProfile(1).delay, 24); assert.equal(cpuProfile(8).delay, 3);
  assert.ok(cpuProfile(8).block > cpuProfile(1).block);
  const a = createCpu({ level: 6, seed: 2 }), b = createCpu({ level: 6, seed: 2 });
  const g = createMatchFromSelection({ seed: 1, p1: 'ned', p2: 'pete', cpu: [null, null] });
  for (let i = 0; i < 400; i++) { const s = g.snapshot(); const x = a.next(s, 0), y = b.next(s, 0); assert.deepEqual(x, y); g.update(DT, [x, { x: 0, y: 0 }]); }
});
test('the CPU performs specials and supers through the motion parser (it only emits held inputs)', () => {
  const bus = createBus(), sp = [], keys = new Set();
  bus.on('special', (e) => sp.push(e)); bus.on('super', (e) => sp.push({ ...e, sup: true }));
  const g = createMatchFromSelection({ seed: 2, p1: 'tripper-dipper', p2: 'toilet-hat', cpu: [7, 7], bus });
  const cpu = createCpu({ level: 7, seed: 9 });
  for (let i = 0; i < 6000 && !g.outcome; i++) { const inp = cpu.next(g.snapshot(), 0); Object.keys(inp).forEach((k) => keys.add(k)); g.update(DT, [inp, null]); }
  assert.ok(sp.filter((e) => e.fighter === 1).length > 3, 'P2 CPU used specials');
  assert.deepEqual([...keys].sort(), ['hk', 'hp', 'lk', 'lp', 'mk', 'mp', 'x', 'y']);
});
test('versus session: human sides take inputs; CPU sides ignore them', () => {
  const g = createMatchFromSelection({ seed: 1, p1: 'ned', p2: 'kujo', stage: 'tire-shop', cpu: [null, null], rounds: 1, roundTime: 30 });
  for (let i = 0; i < 200; i++) g.update(DT, [{ x: 1, y: 0 }, { x: 0, y: 0 }]);
  const s = g.snapshot();
  assert.ok(s.fighters[0].x > -150, 'P1 walked forward');
  assert.equal(g.info.stage, 'tire-shop');
  assert.throws(() => createMatchFromSelection({ p1: 'nobody' }));
});
test('difficulty shifts the CPU level (botplay --diff)', () => {
  assert.equal(cpuLevelFor({ cpuLevel: 4 }), 4);
  assert.equal(cpuLevelFor({ cpuLevel: 4, difficulty: 'easy' }), 2);
  assert.equal(cpuLevelFor({ cpuLevel: 8, difficulty: 'insane' }), 8);
});
test('a full arcade match ends with an outcome; the bot beats the first opponent; outcomes carry win + reason', () => {
  const bus = createBus(), seen = new Set();
  for (const e of ['roundStart', 'fight', 'hit', 'ko', 'roundEnd', 'matchEnd', 'jump', 'land']) bus.on(e, () => seen.add(e));
  const g = createGame({ seed: 1, level: LADDER[0], bus }), bot = createBot({ skill: 1, seed: 1 });
  for (let i = 0; i < 180 / DT && !g.outcome; i++) g.update(DT, bot.decide(g));
  assert.deepEqual(g.outcome, { win: true, reason: g.outcome.reason });
  assert.ok(['ko', 'time', 'draw'].includes(g.outcome.reason));
  for (const e of ['roundStart', 'fight', 'hit', 'roundEnd', 'matchEnd']) assert.ok(seen.has(e), e);
  assert.ok(g.score > 2000);
});
test('a novice bot (skill 0) does not beat the final boss every time', () => {
  let wins = 0;
  for (const seed of [1, 2, 3]) {
    const g = createGame({ seed, level: LADDER[9] }), bot = createBot({ skill: 0, seed });
    for (let i = 0; i < 180 / DT && !g.outcome; i++) g.update(DT, bot.decide(g));
    if (g.outcome?.win) wins++;
  }
  assert.ok(wins < 3);
});
test('training: infinite health / meter refill, dummy guards', () => {
  const g = createMatchFromSelection({ seed: 1, p1: 'ned', p2: 'pete', cpu: [null, null], training: { infiniteHealth: true, infiniteMeter: true, dummy: 'block' } });
  const st = g.match.state;
  for (let i = 0; i < 100; i++) g.update(DT, [{ x: 1, y: 0 }]);
  st.fighters[0].x = st.fighters[1].x - 90;
  let blocked = 0;
  for (let i = 0; i < 600; i++) { g.update(DT, [{ x: 0, y: 0, lk: i % 30 === 0 }]); if (g.snapshot().fighters[1].state === 'block') blocked++; }
  const s = g.snapshot();
  assert.ok(blocked > 0, 'dummy guards');
  assert.equal(s.fighters[0].meter, 1000);
  assert.equal(s.phase, 'fight');
  st.fighters[1].hp = 300; g.update(DT, [{ x: 0, y: 0 }]);
  assert.equal(g.snapshot().fighters[1].hp, s.fighters[1].maxHp);
});
