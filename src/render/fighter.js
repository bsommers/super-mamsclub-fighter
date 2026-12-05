// One fighter on screen: a cloned GLB, its poser (skinned or parts), optional clip mixer, scaling, facing, grounding, hit flash.
// Driven only by a snapshot fighter record (ARCHITECTURE §4.3) or directly by pose name + t01 (gallery).
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import { createPoser } from './pose/poser.js';
import { samplePose, blendSamples, getPose } from './pose/library.js';

const D2R = Math.PI / 180;
/** Fallback heights (m) when neither the roster nor the manifest says. */
export const DEFAULT_HEIGHTS = { ned: 1.78, pete: 1.6, 'super-colby': 1.55, 'lady-melanie': 1.68, 'dumb-bunny': 1.25, fatniss: 1.5,
  'toilet-hat': 1.75, 'fencing-ferret': 1.45, cujo: 1.9, 'tripper-dipper': 1.6, jesse: 2.3, kujo: 2.0 };
/** Per-character pose style tweaks (degrees added to the pose): wider arms for round bodies, etc. */
export const STYLE = {
  ned: { armOut: 6 }, pete: { armOut: 10 }, 'super-colby': { armOut: 8 }, 'lady-melanie': { armOut: 4 }, fatniss: { armOut: 10 },
  'toilet-hat': { armOut: 6 }, jesse: { armOut: 6 },
};
const TURN = 36;                 // degrees the body turns toward the camera (3/4 view)

const angDamp = (a, b, k, dt) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * (1 - Math.exp(-k * dt)); };

/** Strip horizontal root motion from a clip's hips/root position tracks (keeps the vertical bob). */
function stripRootMotion(clip, hipsName, bind) {
  for (const tr of clip.tracks) {
    if (!tr.name.endsWith('.position')) continue;
    const node = tr.name.slice(0, -'.position'.length);
    if (node !== hipsName) continue;
    const v = tr.values;
    for (let i = 0; i < v.length; i += 3) { v[i] = bind.x; v[i + 2] = bind.z; }
  }
  return clip;
}

const _core = new THREE.Vector3();
const CORE_BONES = ['hips', 'spine', 'chest', 'neck', 'head'];

export class FighterView {
  /**
   * @param {object} o { id, gltf, entry (manifest entry), height (m), side (0|1) }
   */
  constructor({ id, gltf, entry = {}, height = null, width = null, side = 0 }) {
    this.id = id; this.entry = entry; this.side = side;
    // Half the sim pushbox width in metres: the torso keep-out radius used by separateFighters().
    this.coreHalf = (width || 60) / 200;
    const model = skeletonClone(gltf.scene);
    model.name = 'model_' + id;
    this.mats = [];
    const seen = new Map();
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      const ms = [].concat(o.material).map((m) => {
        if (!seen.has(m)) {
          const c = m.clone();
          if (entry.tint && c.color && !c.map) c.color.lerp(new THREE.Color(entry.tint), 0.25);
          if (c.emissive) { c.userData.baseEmissive = c.emissive.clone(); c.userData.baseEI = c.emissiveIntensity ?? 1; }
          seen.set(m, c); this.mats.push(c);
        }
        return seen.get(m);
      });
      o.material = Array.isArray(o.material) ? ms : ms[0];
    });
    this.group = new THREE.Group(); this.group.name = 'fighter_' + id;
    this.holder = new THREE.Group(); this.group.add(this.holder);
    this.holder.add(model);
    this.model = model;
    this.group.updateMatrixWorld(true);
    this.poser = createPoser(model, { bones: entry.bones || null, forward: entry.forward || '+Z', rig: entry.rig });
    const bb = this.poser.bindBox;
    // Centre the body over the group origin (sim x): hips for skinned rigs, bbox centre for part rigs.
    const hipsObj = this.poser.obj?.hips;
    const c = hipsObj ? hipsObj.getWorldPosition(new THREE.Vector3()).applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert()) : bb.getCenter(new THREE.Vector3());
    const cm = c.clone().applyQuaternion(model.quaternion).multiply(model.scale);
    model.position.x -= cm.x; model.position.z -= cm.z;
    model.updateMatrixWorld(true);
    const native = Math.max(1e-3, bb.max.y - bb.min.y);
    this.height = height || entry.targetHeight || DEFAULT_HEIGHTS[id] || entry.height || 1.7;
    this.k = this.height / native;
    this.holder.scale.setScalar(this.k);
    this.baseY = -bb.min.y * this.k;
    this.holder.position.y = this.baseY;
    const F = this.poser.forward;
    this.yawOff = Math.atan2(F.x, F.z);
    this.style = STYLE[id] || {};
    // Clips.
    this.mixer = null; this.actions = {}; this.activeClip = null; this.clipW = 0;
    const clipNames = entry.clips || {};
    if (gltf.animations?.length && this.poser.kind === 'skinned') {
      this.mixer = new THREE.AnimationMixer(model);
      const hips = this.poser.obj.hips;
      for (const [k, name] of Object.entries(clipNames)) {
        if (!name) continue;
        const src = gltf.animations.find((c) => c.name === name) || gltf.animations.find((c) => c.name.toLowerCase() === String(name).toLowerCase());
        if (!src) continue;
        const clip = src.clone();
        if (hips) stripRootMotion(clip, hips.name, this.poser.bindPos ?? hips.position.clone());
        const a = this.mixer.clipAction(clip); a.enabled = true; a.setEffectiveWeight(0); a.play();
        this.actions[k] = a;
      }
    }
    this.cur = null; this.from = null; this.blendT = 1; this.blendDur = 0.1; this.anim = null; this.phase = 0; this.animTime = 0;
    this.yaw = null; this.flash = 0; this.time = 0;
  }

  /** Set the pose directly (gallery/portraits). */
  pose(name, t01, dt = 0, face = 1, x = 0, y = 0) {
    return this.update({ x: x * 100, y: y * 100, face, anim: name, animFrame: t01, animLen: 1, state: 'gallery', flash: 99 }, dt, { forceT: t01 });
  }

  /**
   * Update from a snapshot fighter: { x, y (cm), face, anim, animFrame, animLen, state, vx, flash, invuln, airborne }.
   * opts: { forceT (t01 override), slow (time scale), turn (deg) }
   */
  update(f, dt, opts = {}) {
    this.time += dt;
    const anim = getPose(f.anim) ? f.anim : 'idle';
    const def = getPose(anim);
    if (anim !== this.anim) {
      this.from = this.cur; this.blendT = 0; this.anim = anim; this.animTime = 0;
      this.blendDur = /^hit|airHit|block/.test(anim) ? 0.04 : def.loop ? 0.14 : 0.07;
      if (!def.loop) this.phase = 0;
    }
    this.animTime += dt; this.blendT += dt;
    let t01;
    if (opts.forceT != null && !def.loop) t01 = opts.forceT;
    else if (def.loop) {
      const speed = anim === 'walk' || anim === 'walkBack' ? Math.max(0.6, Math.min(1.8, Math.abs(f.vx ?? 300) / 300)) : 1;
      this.phase += dt * speed / (def.period || 1);
      t01 = opts.forceT != null ? opts.forceT : this.phase;
    } else t01 = f.animLen > 0 ? (f.animFrame ?? 0) / f.animLen : Math.min(1, this.animTime / 0.6);
    let s = samplePose(anim, t01);
    if (this.style.armOut) for (const b of ['lUpperArm', 'rUpperArm']) s.bones[b] = [s.bones[b][0], s.bones[b][1], s.bones[b][2] + this.style.armOut];
    // Clip base: use the clip when the pose names one and the manifest has it; else the procedural pose carries everything.
    const action = s.clip ? this.actions[s.clip] : null;
    if (!action) s = { ...s, weights: { hips: 1, spine: 1, head: 1, arms: 1, legs: 1, tail: 1 } };
    const blended = this.from && this.blendT < this.blendDur ? blendSamples(this.from, s, this.blendT / this.blendDur) : s;
    this.cur = s;
    // Base: bind pose, then clip.
    this.poser.resetToBind();
    if (this.mixer) {
      const want = action || null;
      this.clipW = want === this.activeClip ? Math.min(1, this.clipW + dt / 0.15) : 0;
      if (want !== this.activeClip) this.activeClip = want;
      for (const a of Object.values(this.actions)) a.setEffectiveWeight(a === want ? Math.max(0.001, this.clipW) : 0);
      if (want) want.timeScale = (s.clipSpeed ?? 1) * (anim === 'walk' || anim === 'walkBack' ? Math.max(0.7, Math.min(1.6, Math.abs(f.vx ?? 300) / 300)) : 1);
      this.mixer.update(want ? dt : 0);
      if (!want) this.poser.resetToBind();
    }
    // Facing: yaw the group so the model's forward points along +X (face 1) / -X, turned toward the camera.
    const turn = opts.turn ?? TURN;
    const theta = (f.face >= 0 ? 90 - turn : -90 + turn) * D2R - this.yawOff;
    this.yaw = this.yaw == null || dt === 0 ? theta : angDamp(this.yaw, theta, 18, dt);
    this.group.rotation.y = this.yaw;
    this.group.position.set(f.x / 100, f.y / 100, 0);
    this.holder.position.y = this.baseY;
    this.group.updateMatrixWorld(true);
    this.poser.apply(blended);
    // Root offset (fractions of height) along the facing direction.
    const r = blended.root || [0, 0, 0];
    this.group.position.x += r[0] * this.height * (f.face >= 0 ? 1 : -1);
    this.group.position.y += r[1] * this.height;
    this.group.updateMatrixWorld(true);
    if (blended.ground && (f.y ?? 0) <= 1) {
      const low = this.poser.lowest(this.group, blended.ground);
      if (Number.isFinite(low)) { this.holder.position.y -= low; this.group.updateMatrixWorld(true); }
    }
    // Hit flash and invulnerability shimmer.
    const fl = f.flash ?? 99;
    const hot = fl < 8 ? 1 - fl / 8 : 0;
    this.flash = hot;
    const blink = f.invuln && Math.floor(this.time * 20) % 2 === 0 ? 0.25 : 0;
    for (const m of this.mats) {
      if (!m.emissive) continue;
      const be = m.userData.baseEmissive;
      if (hot > 0 || blink > 0) { m.emissive.setRGB(1, 0.55 * hot + blink, 0.45 * hot + blink); m.emissiveIntensity = 0.9 * hot + blink; }
      else if (be) { m.emissive.copy(be); m.emissiveIntensity = m.userData.baseEI; }
    }
    return blended;
  }

  /** World-space point near the head (for FX anchoring). */
  /** Posed body interval along x: the spine chain (hips..head) plus a pad of half the pushbox width. Quadrupeds get their
   *  whole body length, bipeds roughly the pushbox. Falls back to the group origin when no bones are mapped. */
  coreSpan() {
    let lo = Infinity, hi = -Infinity;
    for (const k of CORE_BONES) {
      const b = this.poser.obj?.[k]; if (!b) continue;
      const x = b.getWorldPosition(_core).x; if (x < lo) lo = x; if (x > hi) hi = x;
    }
    if (!Number.isFinite(lo)) lo = hi = this.group.position.x;
    return [lo - this.coreHalf, hi + this.coreHalf];
  }

  /** Visual-only horizontal nudge (never fed back to the sim). */
  shift(dx) { this.group.position.x += dx; this.group.updateMatrixWorld(true); }

  headPos(out = new THREE.Vector3()) {
    const h = this.poser.obj?.head || this.poser.pivots?.head;
    if (h) return h.getWorldPosition(out);
    return out.set(this.group.position.x, this.group.position.y + this.height * 0.9, 0);
  }

  dispose() {
    this.group.removeFromParent();
    for (const m of this.mats) m.dispose();
    this.mixer?.stopAllAction();
  }
}
