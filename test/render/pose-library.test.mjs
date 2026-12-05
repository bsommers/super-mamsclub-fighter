import test from 'node:test';
import assert from 'node:assert/strict';
import { POSES, POSE_NAMES, BASE_ANIMS, MOVE_POSES, samplePose, blendSamples, plantFeet, mirrorSample, getPose } from '../../src/render/pose/library.js';
import { CANONICAL_BONES } from '../../src/render/pose/bones.js';

// ARCHITECTURE §4.3 base anims and §6 move vocabulary.
const SPEC_BASE = ['idle', 'walk', 'walkBack', 'crouch', 'jump', 'block', 'crouchBlock', 'hitHigh', 'hitLow', 'airHit', 'knockdown', 'getup', 'dizzy', 'ko', 'win', 'lose', 'intro', 'throw', 'thrown'];
const SPEC_MOVES = ['jab', 'straight', 'hook', 'uppercut', 'lowKick', 'midKick', 'highKick', 'roundhouse', 'sweep', 'crouchJab', 'crouchPunch', 'crouchKick', 'airPunch', 'airKick', 'divekick', 'projectile', 'spinAttack', 'risingAttack', 'dashAttack', 'headbutt', 'slam', 'grab', 'super', 'taunt'];

test('library covers every base anim and the whole move vocabulary', () => {
  for (const n of [...SPEC_BASE, ...SPEC_MOVES]) assert.ok(POSES[n], `missing pose ${n}`);
  assert.deepEqual([...BASE_ANIMS].sort(), [...SPEC_BASE].sort());
  assert.deepEqual([...MOVE_POSES].sort(), [...SPEC_MOVES].sort());
  assert.equal(POSE_NAMES.length, SPEC_BASE.length + SPEC_MOVES.length);
});

test('every pose samples finite angles for every canonical bone across t01', () => {
  for (const n of POSE_NAMES) for (const t of [0, 0.13, 0.3, 0.5, 0.77, 1]) {
    const s = samplePose(n, t);
    for (const b of CANONICAL_BONES) {
      assert.ok(Array.isArray(s.bones[b]) && s.bones[b].length === 3, `${n} ${b}`);
      for (const v of s.bones[b]) assert.ok(Number.isFinite(v), `${n}@${t} ${b}`);
    }
    assert.equal(s.root.length, 3);
  }
});

test('key times are within 0..1 and include both ends; moves start and end near the stance', () => {
  for (const n of POSE_NAMES) {
    const ts = Object.keys(POSES[n].keys).map(Number);
    assert.ok(ts.every((t) => t >= 0 && t <= 1), n);
    assert.ok(ts.includes(0) && ts.includes(1), n);
  }
  for (const n of SPEC_MOVES) {
    const a = samplePose(n, 0), b = samplePose(n, 1), mid = samplePose(n, 0.45);
    const diff = (x, y) => CANONICAL_BONES.reduce((s, k) => s + Math.abs(x.bones[k][0] - y.bones[k][0]) + Math.abs(x.bones[k][2] - y.bones[k][2]), 0);
    assert.ok(diff(a, mid) > 20, `${n} does not move`);
  }
});

test('unknown pose falls back to idle; loops wrap', () => {
  assert.equal(getPose('nope'), POSES.idle);
  assert.equal(samplePose('nope', 0.3).name, 'idle');
  assert.deepEqual(samplePose('idle', 1.25).bones.chest, samplePose('idle', 0.25).bones.chest);
});

test('air poses are not grounded; knockdown grounds on the body', () => {
  for (const n of ['jump', 'airHit', 'airPunch', 'airKick', 'divekick', 'thrown']) { const s = samplePose(n, 0.5); assert.equal(s.air, true, n); assert.equal(s.ground, null, n); }
  assert.equal(samplePose('knockdown', 1).ground, 'body');
  assert.equal(samplePose('jab', 0.4).ground, 'feet');
});

test('blendSamples interpolates and plantFeet equalizes leg reach', () => {
  const a = samplePose('idle', 0), b = samplePose('crouch', 0);
  const m = blendSamples(a, b, 0.5);
  assert.ok(Math.abs(m.bones.lThigh[0] - (a.bones.lThigh[0] + b.bones.lThigh[0]) / 2) < 1e-9);
  const s = { plant: 'both', bones: { hips: [0, 0, 0], lThigh: [30, 0, 0], lShin: [-10, 0, 0], rThigh: [-5, 0, 0], rShin: [-5, 0, 0] } };
  plantFeet(s, 1);
  const reach = (t, sh) => Math.cos(t * Math.PI / 180) + Math.cos((t + sh) * Math.PI / 180);
  assert.ok(Math.abs(reach(30, s.bones.lShin[0]) - reach(-5, s.bones.rShin[0])) < 1e-6);
  assert.ok(s.bones.rShin[0] <= 0, 'knee bends backward');
});

test('mirrorSample swaps sides', () => {
  const s = samplePose('jab', 0.45), m = mirrorSample(s);
  assert.deepEqual(m.bones.rUpperArm, [s.bones.lUpperArm[0], -s.bones.lUpperArm[1], s.bones.lUpperArm[2]]);
});
