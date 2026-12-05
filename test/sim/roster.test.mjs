// Roster, stages and ladder data (ARCHITECTURE.md §2, §4.7): every def passes the engine validator, every pose is in the §6
// vocabulary, ids match §2, move names are original, the ladder and src/levels/*.json agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROSTER, ROSTER_IDS, REGULAR_IDS, BOSS_IDS } from '../../src/data/roster.js';
import { STAGES, STAGE_IDS } from '../../src/data/stages.js';
import { LADDER, ladderFor } from '../../src/data/ladder.js';
import { validateFighterDef, allMoves, POSES, parseCommand } from '../../src/lib/fighter2d.js';
import { loadLevel, listLevels } from '../../src/levels/load-node.js';

const SPEC_IDS = ['ned', 'pete', 'super-colby', 'lady-melanie', 'dumb-bunny', 'fatniss', 'toilet-hat', 'fencing-ferret', 'cujo', 'tripper-dipper', 'jesse', 'kujo'];
const VOCAB = ['jab', 'straight', 'hook', 'uppercut', 'lowKick', 'midKick', 'highKick', 'roundhouse', 'sweep', 'crouchJab', 'crouchPunch', 'crouchKick',
  'airPunch', 'airKick', 'divekick', 'projectile', 'spinAttack', 'risingAttack', 'dashAttack', 'headbutt', 'slam', 'grab', 'super', 'taunt'];

test('roster ids are exactly the §2 ids; bosses are jesse and kujo', () => {
  assert.deepEqual([...ROSTER_IDS].sort(), [...SPEC_IDS].sort());
  assert.deepEqual([...BOSS_IDS].sort(), ['jesse', 'kujo']);
  assert.equal(REGULAR_IDS.length, 10);
  for (const id of ROSTER_IDS) { assert.equal(ROSTER[id].id, id); assert.equal(ROSTER[id].model, id); }
});
test('the engine pose vocabulary is the §6 vocabulary', () => assert.deepEqual([...POSES].sort(), [...VOCAB].sort()));
test('every fighter def passes validateFighterDef with no warnings', () => {
  for (const id of ROSTER_IDS) {
    const v = validateFighterDef(ROSTER[id], { poses: VOCAB });
    assert.deepEqual(v.errors, [], id); assert.deepEqual(v.warnings, [], id);
  }
});
test('presentation fields: name, title, bio, home stage, colour, height (§2 heights)', () => {
  const H = { ned: 1.78, pete: 1.6, 'super-colby': 1.25, 'dumb-bunny': 1.1, fatniss: 1.15, 'fencing-ferret': 1.2, cujo: 1.9, kujo: 1.95, jesse: 2.6, 'lady-melanie': 1.6, 'toilet-hat': 1.8, 'tripper-dipper': 1.3 };
  for (const id of ROSTER_IDS) {
    const d = ROSTER[id];
    for (const k of ['name', 'title', 'bio']) assert.ok(typeof d[k] === 'string' && d[k].length > 3, `${id}.${k}`);
    assert.ok(STAGE_IDS.includes(d.home), `${id}.home`);
    assert.match(d.color, /^#[0-9a-f]{6}$/i);
    assert.equal(d.height, H[id], `${id}.height`);
  }
  assert.equal(ROSTER.jesse.unlock, 'boss'); assert.equal(ROSTER.kujo.unlock, 'boss');
});
test('move sets: full normals, 3-4 specials with varied motions, one super; charge and grappler archetypes', () => {
  const motions = new Set();
  for (const id of ROSTER_IDS) {
    const d = ROSTER[id];
    assert.ok(d.specials.length >= 3 && d.specials.length <= 4, `${id}: ${d.specials.length} specials`);
    assert.ok(d.super && parseCommand(d.super.command), id);
    for (const s of d.specials) motions.add(parseCommand(s.command).motion);
    for (const m of allMoves(d)) assert.ok(VOCAB.includes(m.pose), `${id} ${m.id} pose ${m.pose}`);
    assert.ok(VOCAB.includes(d.throw.pose));
  }
  for (const m of ['236', '214', '623', '41236', '63214', '22', '[4]6', '[2]8']) assert.ok(motions.has(m), `some fighter uses ${m}`);
  const td = ROSTER['tripper-dipper'].specials.map((s) => parseCommand(s.command).motion);
  assert.ok(td.includes('[4]6') && td.includes('[2]8'), 'tripper-dipper is the charge character');
  const th = ROSTER['toilet-hat'].specials.find((s) => s.command === '63214P');
  assert.ok(th?.move.grab, 'toilet-hat has a 63214P command grab');
});
test('move names are original: unique per fighter and none borrowed from existing fighting games', () => {
  const BANNED = ['hadou', 'hadoken', 'shoryu', 'tatsumaki', 'sonic boom', 'flash kick', 'spinning bird', 'yoga', 'piledriver', 'hundred hand',
    'psycho crusher', 'tiger uppercut', 'tiger shot', 'dragon punch', 'shinku', 'raging demon', 'power wave', 'burn knuckle', 'rising tackle',
    'electric thunder', 'rolling attack', 'kikoken', 'lightning legs', 'cannon spike', 'spiral arrow', 'scissor kick', 'head press', 'fatality',
    'spear', 'ice ball', 'teleport punch', 'kamehameha', 'falcon punch', 'kame', 'geyser', 'buster wolf', 'crack shoot', 'double typhoon'];
  for (const id of ROSTER_IDS) {
    const names = [...ROSTER[id].specials.map((s) => s.move.name), ROSTER[id].super.move.name];
    assert.equal(new Set(names).size, names.length, id);
    for (const n of allMoves(ROSTER[id]).map((m) => m.name)) for (const b of BANNED) assert.ok(!n.toLowerCase().includes(b), `${id}: "${n}" contains "${b}"`);
  }
});
test('stages: the six §4.7 stages', () => {
  assert.deepEqual([...STAGE_IDS].sort(), ['christmas-trees', 'food-court', 'loading-docks', 'pharmacy-counter', 'rafters-rooftop', 'tire-shop']);
  for (const s of STAGES) { assert.ok(s.halfWidth >= 500 && s.halfWidth <= 900); assert.equal(s.maxGap, 520); assert.ok(s.name); }
});
test('ladder: 8 regulars then jesse then kujo, no repeats, cpu levels never fall', () => {
  for (const p1 of ROSTER_IDS) {
    const L = ladderFor(p1);
    assert.equal(L.length, 10, p1);
    assert.deepEqual(L.slice(8).map((e) => e.p2), ['jesse', 'kujo']);
    const regs = L.slice(0, 8).map((e) => e.p2);
    assert.equal(new Set(regs).size, 8); assert.ok(regs.every((r) => REGULAR_IDS.includes(r) && r !== p1));
    for (let i = 1; i < L.length; i++) assert.ok(L[i].cpuLevel >= L[i - 1].cpuLevel);
    for (const e of L) { assert.ok(STAGE_IDS.includes(e.stage)); assert.equal(e.p1, p1); assert.ok(e.cpuLevel >= 1 && e.cpuLevel <= 8); }
  }
  assert.equal(LADDER[9].cpuLevel, 8);
});
test('src/levels/*.json are exactly the ladder entries (one per arcade match)', () => {
  assert.deepEqual(listLevels(), LADDER.map((e) => e.id).sort());
  for (const e of LADDER) assert.deepEqual(loadLevel(e.id), JSON.parse(JSON.stringify(e)));
  assert.ok(!fs.existsSync(new URL('../../src/levels/level01.json', import.meta.url)));
});
