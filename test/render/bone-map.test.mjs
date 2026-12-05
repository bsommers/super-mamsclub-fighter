import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveBoneMap, splitSide, sanitizeNodeName, CANONICAL_BONES, CORE_BONES, mirrorBone } from '../../src/render/pose/bones.js';

const chain = (pairs) => pairs.map(([name, parent]) => ({ name, parent }));

const MIXAMO = chain([['Armature', null], ['mixamorig:Hips', 'Armature'], ['mixamorig:Spine', 'mixamorig:Hips'], ['mixamorig:Spine1', 'mixamorig:Spine'],
  ['mixamorig:Spine2', 'mixamorig:Spine1'], ['mixamorig:Neck', 'mixamorig:Spine2'], ['mixamorig:Head', 'mixamorig:Neck'], ['mixamorig:HeadTop_End', 'mixamorig:Head'],
  ...['Left', 'Right'].flatMap((s) => [[`mixamorig:${s}Shoulder`, 'mixamorig:Spine2'], [`mixamorig:${s}Arm`, `mixamorig:${s}Shoulder`], [`mixamorig:${s}ForeArm`, `mixamorig:${s}Arm`],
    [`mixamorig:${s}Hand`, `mixamorig:${s}ForeArm`], [`mixamorig:${s}UpLeg`, 'mixamorig:Hips'], [`mixamorig:${s}Leg`, `mixamorig:${s}UpLeg`], [`mixamorig:${s}Foot`, `mixamorig:${s}Leg`], [`mixamorig:${s}ToeBase`, `mixamorig:${s}Foot`]])]);
// three.js sanitizes names on load ("mixamorig:Hips" -> "mixamorigHips", "upper_arm.L" -> "upper_armL").
const sanitized = (nodes) => nodes.map((n) => ({ name: sanitizeNodeName(n.name), parent: n.parent && sanitizeNodeName(n.parent) }));
const RIGIFY = chain([['spine', null], ['spine.001', 'spine'], ['spine.002', 'spine.001'], ['spine.003', 'spine.002'], ['spine.004', 'spine.003'], ['spine.005', 'spine.004'],
  ['spine.006_end', 'spine.005'], ['headfront', 'spine.005'],
  ...['L', 'R'].flatMap((s) => [[`shoulder.${s}`, 'spine.003'], [`upper_arm.${s}`, `shoulder.${s}`], [`forearm.${s}`, `upper_arm.${s}`], [`hand.${s}`, `forearm.${s}`],
    [`thigh.${s}`, 'spine'], [`shin.${s}`, `thigh.${s}`], [`foot.${s}`, `shin.${s}`], [`toe.${s}`, `foot.${s}`]])]);
const QUAD = chain([['Root', null], ['Spine1', 'Root'], ['Spine2', 'Spine1'], ['Spine3', 'Spine2'], ['Neck', 'Spine3'], ['Head', 'Neck'], ['Tail1', 'Spine1'],
  ...['L', 'R'].flatMap((s) => [[`Front${s}_Upper`, 'Spine3'], [`Front${s}_Lower`, `Front${s}_Upper`], [`Hind${s}_Upper`, 'Spine1'], [`Hind${s}_Lower`, `Hind${s}_Upper`]])]);
const PARTS = ['Arm_R.001', 'Arm_L.001', 'Foot_R.001', 'Foot_L.001', 'Ear_R.001', 'Ear_L.001', 'Torso.001', 'Hood.001', 'Face.001'].map((n) => ({ name: 'Bun_' + n, parent: null }));

test('mixamo (raw and sanitized names)', () => {
  for (const nodes of [MIXAMO, sanitized(MIXAMO)]) {
    const m = resolveBoneMap(nodes);
    const k = (s) => sanitizeNodeName(m[s]);
    assert.equal(k('hips'), 'mixamorigHips'); assert.equal(k('chest'), 'mixamorigSpine2'); assert.equal(k('spine'), 'mixamorigSpine');
    assert.equal(k('head'), 'mixamorigHead'); assert.equal(k('neck'), 'mixamorigNeck');
    assert.equal(k('lUpperArm'), 'mixamorigLeftArm'); assert.equal(k('rForearm'), 'mixamorigRightForeArm');
    assert.equal(k('lThigh'), 'mixamorigLeftUpLeg'); assert.equal(k('lShin'), 'mixamorigLeftLeg'); assert.equal(k('rFoot'), 'mixamorigRightFoot');
  }
});

test('rigify / Meshy (sanitized)', () => {
  const m = resolveBoneMap(sanitized(RIGIFY));
  assert.deepEqual([m.hips, m.spine, m.chest, m.neck, m.head], ['spine', 'spine001', 'spine003', 'spine004', 'spine005']);
  assert.deepEqual([m.lUpperArm, m.lForearm, m.lHand, m.rThigh, m.rShin, m.rFoot], ['upper_armL', 'forearmL', 'handL', 'thighR', 'shinR', 'footR']);
});

test('custom quadruped-ish rig resolves arms to front legs, legs to hind legs, tail', () => {
  const m = resolveBoneMap(QUAD);
  assert.equal(m.hips, 'Spine1'); assert.equal(m.chest, 'Spine3'); assert.equal(m.head, 'Head'); assert.equal(m.neck, 'Neck');
  assert.equal(m.lUpperArm, 'FrontL_Upper'); assert.equal(m.rForearm, 'FrontR_Lower'); assert.equal(m.lThigh, 'HindL_Upper'); assert.equal(m.rShin, 'HindR_Lower');
  assert.equal(m.tail, 'Tail1');
});

test('part rig by name; manifest entries win', () => {
  const m = resolveBoneMap(PARTS, null, { parts: true });
  assert.equal(m.lUpperArm, 'Bun_Arm_L.001'); assert.equal(m.rUpperArm, 'Bun_Arm_R.001'); assert.equal(m.lFoot, 'Bun_Foot_L.001'); assert.equal(m.hips, 'Bun_Torso.001');
  const m2 = resolveBoneMap(PARTS, { head: 'Bun_Hood.001', lThigh: ['Bun_Foot_L.001'] }, { parts: true });
  assert.equal(m2.head, 'Bun_Hood.001'); assert.deepEqual(m2.lThigh, ['Bun_Foot_L.001']);
  for (const b of CANONICAL_BONES) assert.ok(b in m2);
});

test('manifest names resolve against sanitized node names', () => {
  const m = resolveBoneMap(sanitized(MIXAMO), { hips: 'mixamorig:Hips', lHand: 'mixamorig:LeftHand' });
  assert.equal(m.hips, 'mixamorigHips'); assert.equal(m.lHand, 'mixamorigLeftHand');
});

test('splitSide and mirrorBone', () => {
  assert.deepEqual(splitSide('upper_arm.L'), { side: 'l', base: 'upperarm' });
  assert.deepEqual(splitSide('upper_armR'), { side: 'r', base: 'upperarm' });
  assert.deepEqual(splitSide('mixamorig:LeftForeArm'), { side: 'l', base: 'forearm' });
  assert.deepEqual(splitSide('FrontL_Upper'), { side: 'l', base: 'frontupper' });
  assert.equal(splitSide('spine.001').side, null);
  assert.equal(mirrorBone('lThigh'), 'rThigh'); assert.equal(mirrorBone('hips'), 'hips');
  assert.ok(CORE_BONES.every((b) => CANONICAL_BONES.includes(b)));
});
