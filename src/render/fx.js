// Fight FX driven only by bus events + snapshot: hit/block sparks by strength, impact rings, dust, projectile meshes per kind,
// super flash + background darken, dizzy stars. Pooled meshes; no allocation per frame in steady state.
import * as THREE from 'three';

export const STRENGTH = {
  light: { n: 8, speed: 3.5, size: 0.022, color: 0xfff2b0, ring: 0.22, shake: 0.0 },
  medium: { n: 12, speed: 4.5, size: 0.028, color: 0xffb347, ring: 0.32, shake: 0.03 },
  heavy: { n: 18, speed: 5.5, size: 0.034, color: 0xff6a2a, ring: 0.45, shake: 0.09 },
  super: { n: 28, speed: 7, size: 0.04, color: 0x7fe9ff, ring: 0.65, shake: 0.16 },
};
const BLOCK = { n: 10, speed: 3.5, size: 0.024, color: 0x9fd4ff, ring: 0.3 };

/** Projectile look per `kind` (matched by substring, first wins). */
const KINDS = [
  [/pill|capsule|med/, 'pill'], [/bottle/, 'bottle'], [/purse|bag/, 'purse'], [/arrow/, 'arrow'], [/plunger/, 'plunger'],
  [/ring|halo|disc/, 'ring'], [/ghost|wisp|spirit|soul/, 'wisp'], [/cone/, 'cone'], [/cheese/, 'cheese'], [/carrot/, 'carrot'],
  [/bone/, 'bone'], [/fire|flame|bark|shock|energy|orb|ball|wave/, 'orb'],
];
export function projectileLook(kind) { const k = String(kind || '').toLowerCase(); for (const [re, v] of KINDS) if (re.test(k)) return v; return 'orb'; }

function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o }); }
function buildProjectile(look) {
  const g = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); me.castShadow = true; g.add(me); return me; };
  switch (look) {
    case 'pill': add(new THREE.CapsuleGeometry(0.07, 0.12, 4, 10), std(0xffffff), 0, 0, 0, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(0.071, 0.071, 0.1, 10), std(0xd0302f), -0.06, 0, 0, 0, 0, Math.PI / 2); break;
    case 'bottle': add(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 12), std(0xe08a2e, { transparent: true, opacity: 0.9 }), 0, 0, 0, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 12), std(0xffffff), 0.14, 0, 0, 0, 0, Math.PI / 2); break;
    case 'purse': add(new THREE.BoxGeometry(0.32, 0.22, 0.12), std(0x8a2a4a)); add(new THREE.TorusGeometry(0.1, 0.015, 6, 16, Math.PI), std(0xd4af37, { metalness: 0.8 }), 0, 0.11, 0); break;
    case 'arrow': add(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 6), std(0x8a6a40), 0, 0, 0, 0, 0, Math.PI / 2); add(new THREE.ConeGeometry(0.035, 0.1, 8), std(0xcccccc, { metalness: 0.8 }), 0.38, 0, 0, 0, 0, -Math.PI / 2); add(new THREE.BoxGeometry(0.1, 0.06, 0.005), std(0xc8202f), -0.32, 0, 0); break;
    case 'plunger': add(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 8), std(0xa0703a), 0, 0, 0, 0, 0, Math.PI / 2); add(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xc8202f), 0.3, 0, 0, 0, 0, -Math.PI / 2); break;
    case 'ring': add(new THREE.TorusGeometry(0.18, 0.04, 8, 24), new THREE.MeshStandardMaterial({ color: 0x33ff88, emissive: 0x33ff88, emissiveIntensity: 2.5 })); break;
    case 'wisp': add(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0xb8f0ff, emissive: 0x88e0ff, emissiveIntensity: 2, transparent: true, opacity: 0.75 })); add(new THREE.ConeGeometry(0.16, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0xb8f0ff, emissive: 0x88e0ff, emissiveIntensity: 1.5, transparent: true, opacity: 0.5 }), -0.25, 0, 0, 0, 0, Math.PI / 2); break;
    case 'cone': add(new THREE.ConeGeometry(0.12, 0.35, 12), std(0xff7a1a), 0, 0, 0, 0, 0, -Math.PI / 2); break;
    case 'cheese': add(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 3), std(0xf2c418), 0, 0, 0, Math.PI / 2); break;
    case 'carrot': add(new THREE.ConeGeometry(0.06, 0.3, 10), std(0xff8a20), 0, 0, 0, 0, 0, -Math.PI / 2); break;
    case 'bone': add(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), std(0xf4ecd8), 0, 0, 0, 0, 0, Math.PI / 2); for (const x of [-0.15, 0.15]) for (const y of [-0.035, 0.035]) add(new THREE.SphereGeometry(0.045, 8, 6), std(0xf4ecd8), x, y, 0); break;
    default: {
      add(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff9a2a, emissiveIntensity: 2.4 }));
      add(new THREE.SphereGeometry(0.26, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    }
  }
  g.userData.look = look;
  return g;
}

export function createFx(scene, camera) {
  const root = new THREE.Group(); root.name = 'fx'; scene.add(root);
  // Sparks: instanced stretched octahedra, additive.
  const N = 400;
  const sparkM = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }), N);
  sparkM.frustumCulled = false; sparkM.count = N; root.add(sparkM);
  const sp = Array.from({ length: N }, () => ({ life: 0, max: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0, c: new THREE.Color() }));
  let spI = 0;
  const o = new THREE.Object3D(); const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < N; i++) { sparkM.setMatrixAt(i, zero); sparkM.setColorAt(i, new THREE.Color(0)); }
  // Rings and dust puffs (small pools of meshes).
  const ringPool = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.visible = false; root.add(m); return { m, life: 0, max: 0.25, size: 1 }; });
  const dustPool = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xcfc6b4, transparent: true, opacity: 0, roughness: 1, depthWrite: false })); m.visible = false; root.add(m); return { m, life: 0, max: 0.7, v: new THREE.Vector3(), size: 0.2 }; });
  // Super: background darkener (between stage and fighters) + full-screen flash on the camera.
  const darken = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), new THREE.MeshBasicMaterial({ color: 0x05040a, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  darken.position.set(0, 0, -1.3); darken.renderOrder = 1; root.add(darken);
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  flash.position.set(0, 0, -0.5); flash.renderOrder = 999; camera.add(flash); if (!camera.parent) scene.add(camera);
  // Dizzy stars.
  const starG = new THREE.OctahedronGeometry(0.06, 0), starM = new THREE.MeshBasicMaterial({ color: 0xffe14a, toneMapped: false });
  const stars = [0, 1].map(() => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(starG, starM)); g.visible = false; root.add(g); return g; });
  // Projectiles.
  const proj = []; // slot -> Group
  let superT = 0, flashT = 0, flashMax = 0.001, time = 0;

  function spark(x, y, cfg, dir = 1) {
    for (let k = 0; k < cfg.n; k++) {
      const s = sp[spI]; spI = (spI + 1) % N;
      s.p.set(x, y, 0.35 + Math.random() * 0.1);
      const a = (Math.random() - 0.5) * Math.PI * 1.3 + (dir > 0 ? 0 : Math.PI);
      const v = cfg.speed * (0.4 + Math.random() * 0.8);
      s.v.set(Math.cos(a) * v, Math.sin(a) * v + 1.5, (Math.random() - 0.5) * v * 0.6);
      s.life = s.max = 0.18 + Math.random() * 0.25; s.s = cfg.size * (0.6 + Math.random() * 0.8); s.c.set(cfg.color).lerp(new THREE.Color(0xffffff), Math.random() * 0.5);
    }
  }
  function ring(x, y, size, color) { const r = ringPool.find((q) => q.life <= 0) || ringPool[0]; r.life = r.max = 0.22; r.size = size; r.m.material.color.set(color); r.m.position.set(x, y, 0.4); r.m.visible = true; }
  function dust(x, n = 6, big = false) {
    for (let k = 0; k < n; k++) {
      const d = dustPool.find((q) => q.life <= 0) || dustPool[(Math.random() * dustPool.length) | 0];
      d.life = d.max = (big ? 0.9 : 0.6) * (0.7 + Math.random() * 0.5); d.size = (big ? 0.28 : 0.18) * (0.7 + Math.random() * 0.6);
      d.m.position.set(x + (Math.random() - 0.5) * 0.5, 0.08, (Math.random() - 0.5) * 0.6); d.v.set((Math.random() - 0.5) * (big ? 3 : 2), 0.4 + Math.random() * 0.6, (Math.random() - 0.5) * 1.2); d.m.visible = true;
    }
  }

  return {
    root,
    /** React to one bus event (normalized {type, ...payload}). `ctx` = { fighters: [{x,y,face}] , cam }. Returns camera hints. */
    event(e, ctx = {}) {
      const p = e.payload ?? e; const type = e.type;
      const cam = ctx.cam;
      if (type === 'hit') {
        const x = (p.x ?? 0) / 100, y = (p.y ?? 100) / 100;
        const att = ctx.fighters?.[p.attacker];
        const dir = att ? (att.face >= 0 ? 1 : -1) : 1;
        if (p.blocked) { spark(x, y, BLOCK, dir); ring(x, y, BLOCK.ring, 0x9fd4ff); cam?.shake(0.015); }
        else {
          const cfg = STRENGTH[p.strength] || STRENGTH.medium;
          spark(x, y, cfg, dir); ring(x, y, cfg.ring, cfg.color);
          if (cfg.shake) cam?.shake(cfg.shake);
          if (p.strength === 'super') { flashT = flashMax = 0.12; }
        }
      } else if (type === 'land') { const f = ctx.fighters?.[p.fighter]; if (f) dust(f.x / 100, 4); }
      else if (type === 'knockdown') { const f = ctx.fighters?.[p.fighter]; if (f) { dust(f.x / 100, 10, true); cam?.shake(0.06); } }
      else if (type === 'super') { superT = 1.0; flashT = flashMax = 0.2; cam?.punch(1); }
      else if (type === 'ko') { flashT = flashMax = 0.35; cam?.shake(0.2); cam?.punch(1); }
      else if (type === 'special') { const f = ctx.fighters?.[p.fighter]; if (f) ring(f.x / 100, 1.1, 0.6, 0xffe14a); }
      else if (type === 'throw') { cam?.shake(0.04); }
    },
    /** Per frame: advance particles, sync projectile meshes and dizzy stars with the snapshot. */
    update(dt, snap, fighterViews = []) {
      time += dt;
      for (let i = 0; i < N; i++) {
        const s = sp[i];
        if (s.life <= 0) continue;
        s.life -= dt;
        if (s.life <= 0) { sparkM.setMatrixAt(i, zero); continue; }
        s.v.y -= 9 * dt; s.p.addScaledVector(s.v, dt);
        const k = s.life / s.max;
        o.position.copy(s.p); o.scale.set(s.s * (2 + s.v.length() * 0.5) * k, s.s * k, s.s * k);
        o.rotation.set(0, 0, Math.atan2(s.v.y, s.v.x)); o.updateMatrix();
        sparkM.setMatrixAt(i, o.matrix); sparkM.setColorAt(i, s.c);
      }
      sparkM.instanceMatrix.needsUpdate = true; if (sparkM.instanceColor) sparkM.instanceColor.needsUpdate = true;
      for (const r of ringPool) { if (r.life <= 0) { r.m.visible = false; continue; } r.life -= dt; const k = 1 - r.life / r.max; r.m.scale.setScalar(r.size * (0.3 + k)); r.m.material.opacity = (1 - k) * 0.9; }
      for (const d of dustPool) { if (d.life <= 0) { d.m.visible = false; continue; } d.life -= dt; const k = 1 - d.life / d.max; d.m.position.addScaledVector(d.v, dt); d.v.multiplyScalar(Math.exp(-3 * dt)); d.m.scale.setScalar(d.size * (1 + k * 1.6)); d.m.material.opacity = 0.45 * (1 - k); }
      superT = Math.max(0, superT - dt); flashT = Math.max(0, flashT - dt);
      darken.material.opacity = Math.min(0.72, superT * 1.6);
      flash.material.opacity = flashMax > 0 ? (flashT / flashMax) * 0.85 : 0;
      // Projectiles.
      const ps = snap?.projectiles || [];
      for (let i = 0; i < Math.max(ps.length, proj.length); i++) {
        const p = ps[i];
        if (!p) { if (proj[i]) proj[i].visible = false; continue; }
        const look = projectileLook(p.kind);
        if (!proj[i] || proj[i].userData.look !== look) { if (proj[i]) root.remove(proj[i]); proj[i] = buildProjectile(look); root.add(proj[i]); }
        const g = proj[i]; g.visible = true;
        g.position.set(p.x / 100, p.y / 100, 0);
        g.scale.x = p.face >= 0 ? 1 : -1;
        const age = (p.age ?? 0) / 60;
        g.rotation.z = look === 'ring' || look === 'purse' || look === 'bone' || look === 'cheese' || look === 'pill' || look === 'bottle' ? -age * 14 * (p.face >= 0 ? 1 : -1) : 0;
        if (look === 'ring') g.rotation.y = Math.PI / 2 * 0.6;
        if (look === 'wisp' || look === 'orb') g.scale.setScalar(1 + 0.12 * Math.sin(age * 30)), g.scale.x *= p.face >= 0 ? 1 : -1;
      }
      // Dizzy stars circle the head.
      (snap?.fighters || []).forEach((f, i) => {
        const st = stars[i]; if (!st) return;
        st.visible = f.state === 'dizzy';
        if (!st.visible || !fighterViews[i]) return;
        const h = fighterViews[i].headPos(new THREE.Vector3());
        st.children.forEach((m, k) => { const a = time * 5 + k * Math.PI / 2; m.position.set(h.x + Math.cos(a) * 0.3, h.y + 0.25 + Math.sin(a * 2) * 0.03, h.z + Math.sin(a) * 0.3); m.rotation.y = a * 2; });
      });
    },
    get superActive() { return superT > 0; },
    dispose() { root.removeFromParent(); flash.removeFromParent(); },
  };
}
