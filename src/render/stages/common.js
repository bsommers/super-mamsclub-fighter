// Shared stage building blocks: materials, signage (canvas textures), warehouse racking, product boxes, pallets, the cheering
// shopper crowd (instanced, bobs on hits), and the standard light rig. All original Mams Club art: no real brands.
import * as THREE from 'three';

export const MAMS = { red: 0xc8202f, navy: 0x1d2f5e, cream: 0xf4ecd8, steelBlue: 0x2f5b9a, beamOrange: 0xe46a1c, concrete: 0x9a978f };

/** Deterministic RNG (mulberry32). */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const matCache = new Map();
/** Cached MeshStandardMaterial by key. */
export function mat(color, opt = {}) {
  const k = color + JSON.stringify(opt);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...opt }));
  return matCache.get(k);
}
export function disposeCaches() { for (const m of matCache.values()) { m.map?.dispose(); m.dispose(); } matCache.clear(); }

export function box(parent, w, h, d, color, x, y, z, opt = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), opt.material || mat(color, opt.mat));
  m.position.set(x, y, z); m.castShadow = opt.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}
export function cyl(parent, rt, rb, h, color, x, y, z, opt = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, opt.seg || 16), opt.material || mat(color, opt.mat));
  m.position.set(x, y, z); m.castShadow = opt.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}

/** Canvas texture with centred text (signage). Falls back to a flat colour when no DOM (Node). */
export function signTexture(lines, { bg = '#c8202f', fg = '#ffffff', w = 1024, h = 256, font = 'bold 150px "Arial Black", Arial, sans-serif', stripe = null, border = null } = {}) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (stripe) { g.fillStyle = stripe; g.fillRect(0, h * 0.82, w, h * 0.1); }
  if (border) { g.strokeStyle = border; g.lineWidth = h * 0.05; g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08); }
  const L = [].concat(lines);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  L.forEach((ln, i) => {
    const f = typeof ln === 'object' ? ln.font || font : font; const txt = typeof ln === 'object' ? ln.text : ln;
    g.font = f; if (typeof ln === 'object' && ln.color) g.fillStyle = ln.color; else g.fillStyle = fg;
    let size = 1; const mw = g.measureText(txt).width; if (mw > w * 0.92) size = (w * 0.92) / mw;
    g.save(); g.translate(w / 2, h * (i + 0.5) / L.length); g.scale(size, 1); g.fillText(txt, 0, 0); g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** A flat sign board (emissive so it reads in dim stages). */
export function sign(parent, lines, w, h, x, y, z, opt = {}) {
  const tex = signTexture(lines, opt);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
    map: tex, color: tex ? 0xffffff : (opt.bgHex ?? MAMS.red), emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: opt.glow ?? 0.35, roughness: 0.6,
  }));
  m.position.set(x, y, z); if (opt.ry) m.rotation.y = opt.ry; parent.add(m);
  return m;
}

/** The Mams Club logo board: red field, cream wordmark, navy underline. */
export function logo(parent, x, y, z, s = 1, sub = 'MEMBERS ONLY WAREHOUSE') {
  return sign(parent, [{ text: 'MAMS CLUB', font: 'bold 160px "Arial Black", Arial, sans-serif' }, { text: sub, font: 'bold 56px Arial, sans-serif', color: '#f4ecd8' }],
    6 * s, 1.6 * s, x, y, z, { bg: '#c8202f', stripe: '#1d2f5e', glow: 0.5, h: 300 });
}

/** Concrete floor with painted aisle lines. */
export function floor(parent, { w = 40, d = 30, z0 = -18, color = MAMS.concrete, lines = true, tex = 'concrete' } = {}) {
  let map = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#8f8c84'; g.fillRect(0, 0, 512, 512);
    const r = rng(7);
    for (let i = 0; i < 2600; i++) { const v = 120 + r() * 50 | 0; g.fillStyle = `rgba(${v},${v - 2},${v - 6},0.25)`; g.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5); }
    g.strokeStyle = 'rgba(60,58,54,0.35)'; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512);
    if (tex === 'grate') { g.strokeStyle = 'rgba(40,40,44,0.6)'; for (let i = 0; i < 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } }
    map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(w / 4, d / 4); map.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: map ? 0xffffff : color, map, roughness: 0.92, metalness: 0 }));
  if (map) m.material.color.set(color).lerp(new THREE.Color(0xffffff), 0.55);
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0, z0 + d / 2); m.receiveShadow = true; parent.add(m);
  if (lines) {
    const yl = mat(0xf2c418, { roughness: 0.6 });
    for (const z of [-2.2, 2.6]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.12), yl); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.004, z); l.receiveShadow = true; parent.add(l); }
  }
  return m;
}

/** Back wall (corrugated look via vertical ribs). */
export function wall(parent, { z = -14, w = 44, h = 12, color = 0xb9b6ad, ribs = true } = {}) {
  box(parent, w, h, 0.3, color, 0, h / 2, z, { cast: false });
  if (ribs) {
    const g = new THREE.BoxGeometry(0.08, h, 0.12), m = new THREE.InstancedMesh(g, mat(0xa3a097), Math.floor(w / 0.6));
    const o = new THREE.Object3D();
    for (let i = 0; i < m.count; i++) { o.position.set(-w / 2 + i * 0.6, h / 2, z + 0.2); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.receiveShadow = true; parent.add(m);
  }
}

/** Ceiling: dark deck, joists, hanging high-bay lights (emissive discs). */
export function ceiling(parent, { y = 11, z0 = -14, z1 = 6, w = 44 } = {}) {
  box(parent, w, 0.2, z1 - z0, 0x34363b, 0, y, (z0 + z1) / 2, { cast: false });
  for (let x = -20; x <= 20; x += 4) box(parent, 0.18, 0.6, z1 - z0, 0x55595f, x, y - 0.4, (z0 + z1) / 2, { cast: false });
  const lampG = new THREE.CylinderGeometry(0.45, 0.6, 0.25, 20), lampM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6dd, emissiveIntensity: 2.2 });
  for (let x = -16; x <= 16; x += 8) for (let z = z0 + 2; z < z1; z += 6) { const l = new THREE.Mesh(lampG, lampM); l.position.set(x, y - 1.2, z); parent.add(l); }
}

/** Pallet racking bay: blue uprights, orange beams, boxes on each level. Returns the group. */
export function racking(parent, { x = 0, z = -9, bays = 3, levels = 3, bayW = 2.8, depth = 1.2, levelH = 2.2, seed = 1, palette = null } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const r = rng(seed);
  const W = bays * bayW;
  for (let i = 0; i <= bays; i++) for (const dz of [-depth / 2, depth / 2]) box(g, 0.1, levels * levelH + 0.4, 0.1, MAMS.steelBlue, -W / 2 + i * bayW, (levels * levelH + 0.4) / 2, dz, { cast: false });
  const cols = palette || [0xc9a26b, 0xb98b52, 0xd8c39a, 0xe0d6c0, 0x8fb3d9, 0xd96c5b, 0x6fae7a, 0xf0e2b6];
  for (let l = 0; l < levels; l++) {
    const y = 0.25 + l * levelH;
    for (const dz of [-depth / 2, depth / 2]) box(g, W, 0.14, 0.08, MAMS.beamOrange, 0, y, dz, { cast: false });
    for (let b = 0; b < bays; b++) {
      const cx = -W / 2 + (b + 0.5) * bayW;
      box(g, bayW * 0.85, 0.13, depth * 0.9, 0x9c7a4c, cx, y + 0.13, 0, { cast: false });    // pallet
      // A stack of cartons.
      let px = cx - bayW * 0.4;
      while (px < cx + bayW * 0.35) {
        const bw = 0.35 + r() * 0.45, bh = 0.35 + r() * (levelH - 0.9) * 0.9;
        if (px + bw > cx + bayW * 0.42) break;
        box(g, bw, bh, depth * (0.6 + r() * 0.3), cols[(r() * cols.length) | 0], px + bw / 2, y + 0.2 + bh / 2, 0, { cast: false });
        px += bw + 0.04;
      }
    }
  }
  return g;
}

/** A wood pallet with a shrink-wrapped carton stack. */
export function palletStack(parent, x, z, { h = 1.2, color = 0xc9a26b, w = 1.2, d = 1.0, wrap = true } = {}) {
  box(parent, w, 0.14, d, 0x9c7a4c, x, 0.07, z);
  const m = box(parent, w * 0.96, h, d * 0.96, color, x, 0.14 + h / 2, z);
  if (wrap) { const s = box(parent, w, h * 0.98, d, 0xffffff, x, 0.14 + h / 2, z, { mat: { transparent: true, opacity: 0.18, roughness: 0.2 } }); s.castShadow = false; }
  return m;
}

/** Shopping cart (wire basket look from thin boxes). */
export function cart(parent, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const c = MAMS.red;
  box(g, 0.9, 0.5, 0.55, 0xcfd3d8, 0, 0.75, 0, { mat: { metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.7 } });
  box(g, 0.06, 0.6, 0.55, c, -0.48, 1.0, 0); box(g, 0.9, 0.04, 0.5, 0x777777, 0, 0.25, 0);
  for (const [dx, dz] of [[-0.38, -0.22], [0.38, -0.22], [-0.38, 0.22], [0.38, 0.22]]) cyl(g, 0.06, 0.06, 0.04, 0x222222, dx, 0.07, dz, { seg: 10 });
  return g;
}

/**
 * Background crowd of low-poly Mams Club shoppers (instanced body, head, arms). `spots` = [[x, z, ry]].
 * update(dt, t, excite01) bobs them; arms rise with excitement.
 */
export function crowd(parent, spots, { seed = 3, scale = 1 } = {}) {
  const r = rng(seed);
  const n = spots.length;
  const shirts = [0xc8202f, 0x1d2f5e, 0xf2c418, 0x3d8f5a, 0xf4f4f4, 0x7a4fa0, 0xe8823a, 0x4aa3d8, 0x9a3d3d, 0x2f6f6f];
  const skins = [0xf1c9a5, 0xd9a47a, 0xb07a4f, 0x8a5a3c, 0x5e3b26, 0xf5d7c0];
  const hairs = [0x2a1d14, 0x4a3020, 0x111111, 0xc9a35a, 0x9a9a9a, 0x7a2a1a];
  const pants = [0x2b3a55, 0x3a3a3a, 0x6b5a45, 0x24305a, 0x556b2f];
  const G = {
    body: new THREE.CylinderGeometry(0.17, 0.21, 0.6, 10), head: new THREE.SphereGeometry(0.12, 12, 10),
    hair: new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), leg: new THREE.CylinderGeometry(0.075, 0.06, 0.82, 8),
    arm: new THREE.CapsuleGeometry(0.05, 0.46, 3, 6), vest: new THREE.CylinderGeometry(0.175, 0.215, 0.36, 10, 1, true),
  };
  const mk = (g, m) => { const me = new THREE.InstancedMesh(g, m || new THREE.MeshStandardMaterial({ roughness: 0.85 }), n); me.castShadow = true; me.receiveShadow = true; me.frustumCulled = false; parent.add(me); return me; };
  const body = mk(G.body), head = mk(G.head), hair = mk(G.hair), legL = mk(G.leg), legR = mk(G.leg), armL = mk(G.arm), armR = mk(G.arm);
  const c = new THREE.Color();
  const people = spots.map(([x, z, ry = 0], i) => {
    const s = (0.9 + r() * 0.2) * scale;
    body.setColorAt(i, c.set(shirts[(r() * shirts.length) | 0]));
    const sk = skins[(r() * skins.length) | 0];
    head.setColorAt(i, c.set(sk)); armL.setColorAt(i, c.set(sk)); armR.setColorAt(i, c.set(sk));
    hair.setColorAt(i, c.set(hairs[(r() * hairs.length) | 0]));
    const pc = pants[(r() * pants.length) | 0]; legL.setColorAt(i, c.set(pc)); legR.setColorAt(i, c.set(pc));
    return { x, z, ry, s, ph: r() * 6.28, sp: 0.8 + r() * 0.6, hype: r(), wide: 0.9 + r() * 0.25 };
  });
  const meshes = [body, head, hair, legL, legR, armL, armR];
  const o = new THREE.Object3D(), off = new THREE.Vector3();
  let excite = 0;
  const api = {
    meshes, people,
    cheer(a = 1) { excite = Math.min(1.5, excite + a); },
    update(dt, t) {
      excite *= Math.exp(-1.2 * dt);
      for (let i = 0; i < n; i++) {
        const p = people[i], e = Math.min(1, excite * (0.5 + p.hype)), S = p.s;
        const bob = Math.abs(Math.sin(t * (2.5 + p.sp * 5 * (0.3 + e)) + p.ph)) * (0.015 + 0.14 * e);
        const cs = Math.cos(p.ry), sn = Math.sin(p.ry);
        const put = (m, lx, ly, lz, rz = 0, sx = 1, sy = 1) => {
          o.position.set(p.x + (lx * cs + lz * sn) * S, ly * S + bob, p.z + (-lx * sn + lz * cs) * S);
          o.rotation.set(0, p.ry, rz); o.scale.set(S * sx * p.wide, S * sy, S * p.wide); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
        };
        put(legL, 0.09, 0.41, 0); put(legR, -0.09, 0.41, 0);
        put(body, 0, 1.12, 0);
        put(head, 0, 1.56, 0); put(hair, 0, 1.585, -0.01);
        const raise = Math.min(2.7, e * (1.6 + 1.0 * Math.sin(t * 8 + p.ph)) + 0.08);
        for (const [m, side] of [[armL, 1], [armR, -1]]) {
          const a = side * raise; off.set(0, -0.28, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), a);
          put(m, side * 0.23 + off.x, 1.36 + off.y, 0, a);
        }
      }
      for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    },
  };
  for (const m of meshes) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  api.update(0, 0);
  return api;
}

/** Rows of crowd spots between x0..x1 at depth z (people face +Z toward the fight). */
export function crowdRow(x0, x1, z, { step = 0.85, jitter = 0.25, seed = 5, skip = null } = {}) {
  const r = rng(seed); const out = [];
  for (let x = x0; x <= x1; x += step) { const px = x + (r() - 0.5) * jitter; if (skip && skip(px)) continue; out.push([px, z + (r() - 0.5) * jitter, (r() - 0.5) * 0.6]); }
  return out;
}

/** Standard light rig: hemisphere + key (shadowed) + rim. Returns { lights, key, setDim(k) }. */
export function lightRig(parent, { sky = 0xdfe8ff, ground = 0x6b6153, hemi = 0.9, key = 0xfff1dc, keyI = 2.4, rim = 0x9fc4ff, rimI = 1.2, shadow = 2048 } = {}) {
  const h = new THREE.HemisphereLight(sky, ground, hemi); parent.add(h);
  const k = new THREE.DirectionalLight(key, keyI); k.position.set(-4, 10, 8); k.target.position.set(0, 0, 0);
  k.castShadow = true; k.shadow.mapSize.set(shadow, shadow);
  const sc = k.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 9; sc.bottom = -4; sc.near = 1; sc.far = 30;
  k.shadow.bias = -0.0004; k.shadow.normalBias = 0.03; k.shadow.radius = 4;
  parent.add(k); parent.add(k.target);
  const rl = new THREE.DirectionalLight(rim, rimI); rl.position.set(6, 5, -8); parent.add(rl);
  const lights = [h, k, rl];
  return { lights, key: k, setDim(d) { for (const l of lights) { l.userData.base ??= l.intensity; l.intensity = l.userData.base * (1 - d * 0.75); } } };
}
