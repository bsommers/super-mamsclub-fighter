#!/usr/bin/env node
// Replace Super Colby's chest shield (it reads like a real superhero "S" shield; ARCHITECTURE.md forbids real emblems) with an
// ORIGINAL emblem: the red/yellow shield texels on the chest are repainted shirt-blue in the base-colour texture, and a skinned decal
// (yellow round badge, red rim, red paw print) is added on the chest bone. Rig, other geometry and clips are untouched.
//   node tools/assets/patches/super-colby-emblem.mjs in.glb out.glb        (needs ImageMagick `magick`)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as A from '../../../src/lib/gltf-anim.js';

const [inp, out] = process.argv.slice(2);
if (!inp || !out) { console.error('usage: super-colby-emblem.mjs in.glb out.glb'); process.exit(2); }
const BOX = { x: 0.24, y0: 0.76, y1: 1.2, z: 0.22 };      // bind-pose chest front region holding the shield (model is 1.7 m, +Z forward)
const BLUE = [6, 83, 170], CHEST = 'spine.003';
const isShield = (r, g, b) => (r > 160 && g < 95 && b < 95) || (r > 190 && g > 150 && b < 110);

const { json, bin } = A.splitGLB(new Uint8Array(fs.readFileSync(inp)));
const model = A.parseAnimGLB(new Uint8Array(fs.readFileSync(inp)));
const W = A.worldMatrices(model, A.poseAt(model, null, 0)), inst = A.meshInstances(model)[0], skin = model.skins[inst.skin];
const jm = A.jointMatrices(model, inst.skin, W), prim = model.meshes[inst.mesh].primitives[0];
const P = A.skinPrimitive(prim, jm, { normals: false }).positions, I = prim.indices, UV = prim.uvs;

// 1) repaint the shield texels inside the chest-front triangles
const mat = json.materials[json.meshes[inst.mesh].primitives[0].material], imgIdx = json.textures[mat.pbrMetallicRoughness.baseColorTexture.index].source;
const bv = json.bufferViews[json.images[imgIdx].bufferView], imgBytes = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
const [w, h] = execFileSync('magick', ['-', '-format', '%w %h', 'info:'], { input: imgBytes }).toString().split(' ').map(Number);
const rgb = execFileSync('magick', ['-', '-depth', '8', 'rgb:-'], { input: imgBytes, maxBuffer: 1 << 30 });
/** rasterize the UV footprint of every triangle whose bind-pose centroid passes `keep` into a w x h mask; returns kept centroids */
function raster(keep, mw, mh, mask, test) {
  const kept = [];
  for (let t = 0; t < I.length; t += 3) {
    const ids = [I[t], I[t + 1], I[t + 2]], c = [0, 1, 2].map((k) => ids.reduce((s, i) => s + P[i * 3 + k], 0) / 3);
    if (!keep(c)) continue;
    const q = ids.map((i) => [UV[i * 2] * mw, UV[i * 2 + 1] * mh]);
    const x0 = Math.max(0, Math.floor(Math.min(...q.map((p) => p[0]))) - 2), x1 = Math.min(mw - 1, Math.ceil(Math.max(...q.map((p) => p[0]))) + 2);
    const y0 = Math.max(0, Math.floor(Math.min(...q.map((p) => p[1]))) - 2), y1 = Math.min(mh - 1, Math.ceil(Math.max(...q.map((p) => p[1]))) + 2);
    const [a, b, cc] = q, den = (b[1] - cc[1]) * (a[0] - cc[0]) + (cc[0] - b[0]) * (a[1] - cc[1]); if (!den) continue;
    let any = false;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const l1 = ((b[1] - cc[1]) * (x + 0.5 - cc[0]) + (cc[0] - b[0]) * (y + 0.5 - cc[1])) / den, l2 = ((cc[1] - a[1]) * (x + 0.5 - cc[0]) + (a[0] - cc[0]) * (y + 0.5 - cc[1])) / den;
      if (l1 > -0.04 && l2 > -0.04 && 1 - l1 - l2 > -0.04) { if (mask) mask[y * mw + x] = 1; if (test && test(y * mw + x)) any = true; }
    }
    if (!test || any) kept.push(c);
  }
  return kept;
}
const inBox = (c) => c[2] > BOX.z && c[1] > BOX.y0 && c[1] < BOX.y1 && Math.abs(c[0]) < BOX.x;
const hits = raster(inBox, w, h, null, (i) => isShield(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]));
// tight shield bounds (bind pose), then repaint everything there that is not near-white, and flatten the normal map there
const sb = { x0: Math.min(...hits.map((c) => c[0])) - 0.015, x1: Math.max(...hits.map((c) => c[0])) + 0.015, y0: Math.min(...hits.map((c) => c[1])) - 0.015, y1: Math.max(...hits.map((c) => c[1])) + 0.015 };
const inShield = (c) => c[2] > BOX.z && c[0] > sb.x0 && c[0] < sb.x1 && c[1] > sb.y0 && c[1] < sb.y1;
const dilate = (m, mw, mh, r) => { const t = new Uint8Array(m.length); for (let y = 0; y < mh; y++) { let last = -1e9; for (let x = 0; x < mw; x++) if (m[y * mw + x]) last = x; else if (x - last <= r) t[y * mw + x] = 1;
    last = 1e9; for (let x = mw - 1; x >= 0; x--) if (m[y * mw + x]) last = x; else if (last - x <= r) t[y * mw + x] = 1; }
  for (let i = 0; i < m.length; i++) if (t[i]) m[i] = 1; const u = new Uint8Array(m.length);
  for (let x = 0; x < mw; x++) { let last = -1e9; for (let y = 0; y < mh; y++) if (m[y * mw + x]) last = y; else if (y - last <= r) u[y * mw + x] = 1;
    last = 1e9; for (let y = mh - 1; y >= 0; y--) if (m[y * mw + x]) last = y; else if (last - y <= r) u[y * mw + x] = 1; }
  for (let i = 0; i < m.length; i++) if (u[i]) m[i] = 1; return m; };
const mask = dilate((() => { const m = new Uint8Array(w * h); raster(inShield, w, h, m); return m; })(), w, h, Math.round(w / 512));
let painted = 0;
for (let i = 0; i < w * h; i++) if (mask[i]) { const k = i * 3, r = rgb[k], g = rgb[k + 1], b = rgb[k + 2]; if (!(r > 215 && g > 215 && b > 215)) { rgb.set(BLUE, k); painted++; } /* flat shirt blue: the shield baked shading lives in blue texels too */ }
const normalImg = json.images.findIndex((im, i) => i !== imgIdx && /normal/i.test(im.name || ''));
let normalPng = null;
if (normalImg >= 0) { const nv = json.bufferViews[json.images[normalImg].bufferView], nbytes = bin.subarray(nv.byteOffset || 0, (nv.byteOffset || 0) + nv.byteLength);
  const [nw, nh] = execFileSync('magick', ['-', '-format', '%w %h', 'info:'], { input: nbytes }).toString().split(' ').map(Number);
  const nrgb = execFileSync('magick', ['-', '-depth', '8', 'rgb:-'], { input: nbytes, maxBuffer: 1 << 30 }), nm = nw === w && nh === h ? mask : (() => { const m2 = new Uint8Array(nw * nh); raster(inShield, nw, nh, m2); return dilate(m2, nw, nh, Math.round(nw / 512)); })();
  for (let i = 0; i < nw * nh; i++) if (nm[i]) nrgb.set([128, 128, 255], i * 3);
  normalPng = execFileSync('magick', ['-size', `${nw}x${nh}`, '-depth', '8', 'rgb:-', '-define', 'png:exclude-chunks=date,time', 'png:-'], { input: nrgb, maxBuffer: 1 << 30 }); }
// metallic-roughness: the shield had its own shininess; give the region the average shirt (blue texel) value
const mrTex = mat.pbrMetallicRoughness.metallicRoughnessTexture, mrImg = mrTex ? json.textures[mrTex.index].source : -1;
let mrPng = null;
if (mrImg >= 0 && mrImg !== imgIdx) { const mv = json.bufferViews[json.images[mrImg].bufferView], mbytes = bin.subarray(mv.byteOffset || 0, (mv.byteOffset || 0) + mv.byteLength);
  const [mw2, mh2] = execFileSync('magick', ['-', '-format', '%w %h', 'info:'], { input: mbytes }).toString().split(' ').map(Number);
  if (mw2 === w && mh2 === h) { const mr = execFileSync('magick', ['-', '-depth', '8', 'rgb:-'], { input: mbytes, maxBuffer: 1 << 30 }), sum = [0, 0, 0]; let n = 0;
    for (let i = 0; i < w * h; i += 7) if (!mask[i] && rgb[i * 3 + 2] > rgb[i * 3] + 80 && rgb[i * 3 + 2] > 120) { for (let c = 0; c < 3; c++) sum[c] += mr[i * 3 + c]; n++; }
    const avg = sum.map((v) => Math.round(v / Math.max(1, n)));
    for (let i = 0; i < w * h; i++) if (mask[i]) mr.set(avg, i * 3);
    mrPng = execFileSync('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgb:-', '-define', 'png:exclude-chunks=date,time', 'png:-'], { input: mr, maxBuffer: 1 << 30 }); } }
const png = execFileSync('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgb:-', '-define', 'png:exclude-chunks=date,time', 'png:-'], { input: rgb, maxBuffer: 1 << 30 });

// 2b) flatten the embossed shield relief: Laplacian-smooth z of the chest-front vertices inside the shield bounds (UV-seam
// duplicates are welded by position so they move together), then recompute their normals. Bind matrices are identity here.
const gp = json.meshes[inst.mesh].primitives[0], posAcc = json.accessors[gp.attributes.POSITION], norAcc = json.accessors[gp.attributes.NORMAL];
const pos = Float32Array.from(prim.positions), nor = Float32Array.from(prim.normals), nv = pos.length / 3;
const key = (i) => `${Math.round(pos[i * 3] * 1e5)},${Math.round(pos[i * 3 + 1] * 1e5)},${Math.round(pos[i * 3 + 2] * 1e5)}`;
const kid = new Map(), weld = new Int32Array(nv); for (let i = 0; i < nv; i++) { const k = key(i); if (!kid.has(k)) kid.set(k, kid.size); weld[i] = kid.get(k); }
const K = kid.size, kpos = new Float64Array(K * 3); for (let i = 0; i < nv; i++) for (let c = 0; c < 3; c++) kpos[weld[i] * 3 + c] = pos[i * 3 + c];
const nbr = Array.from({ length: K }, () => new Set()); for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) nbr[weld[I[t + a]]].add(weld[I[t + b]]);
const inReg = (k) => kpos[k * 3 + 2] > BOX.z && kpos[k * 3] > sb.x0 + 0.02 && kpos[k * 3] < sb.x1 - 0.02 && kpos[k * 3 + 1] > sb.y0 + 0.02 && kpos[k * 3 + 1] < sb.y1 - 0.02;
const region = [...Array(K).keys()].filter(inReg);
for (let it = 0; it < 60; it++) { const nz = new Map(); for (const k of region) { let s = 0, n = 0; for (const j of nbr[k]) { s += kpos[j * 3 + 2]; n++; } if (n) nz.set(k, kpos[k * 3 + 2] * 0.3 + (s / n) * 0.7); } for (const [k, z] of nz) kpos[k * 3 + 2] = z; }
const regSet = new Set(region), kn = new Float64Array(K * 3);
for (let i = 0; i < nv; i++) if (regSet.has(weld[i])) pos[i * 3 + 2] = kpos[weld[i] * 3 + 2];
for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]]; if (!regSet.has(weld[a]) && !regSet.has(weld[b]) && !regSet.has(weld[c])) continue;
  const u = [0, 1, 2].map((k) => pos[b * 3 + k] - pos[a * 3 + k]), v = [0, 1, 2].map((k) => pos[c * 3 + k] - pos[a * 3 + k]), cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  for (const i of [a, b, c]) for (let k = 0; k < 3; k++) kn[weld[i] * 3 + k] += cr[k]; }
for (let i = 0; i < nv; i++) if (regSet.has(weld[i]) && [...nbr[weld[i]]].every((j) => regSet.has(j))) { const k = weld[i], l = Math.hypot(kn[k * 3], kn[k * 3 + 1], kn[k * 3 + 2]) || 1; for (let c = 0; c < 3; c++) nor[i * 3 + c] = kn[k * 3 + c] / l; }
const replaceAcc = (acc, arr) => { const v = json.bufferViews[acc.bufferView]; if (v.byteStride && v.byteStride !== 12) throw new Error('interleaved attributes not supported');
  const vb = Uint8Array.from(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); vb.set(new Uint8Array(arr.buffer), acc.byteOffset || 0); return vb; };
const geoViews = new Map([[posAcc.bufferView, replaceAcc(posAcc, pos)]]); geoViews.set(norAcc.bufferView, norAcc.bufferView === posAcc.bufferView ? null : replaceAcc(norAcc, nor));
if (norAcc.bufferView === posAcc.bufferView) throw new Error('POSITION and NORMAL share a bufferView');
P.set(pos); // the decal below conforms to the flattened chest
posAcc.min = [0, 1, 2].map((k) => Math.min(...pos.filter((_, i) => i % 3 === k))); posAcc.max = [0, 1, 2].map((k) => Math.max(...pos.filter((_, i) => i % 3 === k)));

// 2) skinned decal conforming to the chest surface
const cx = hits.reduce((s, c) => s + c[0], 0) / hits.length, cy = hits.reduce((s, c) => s + c[1], 0) / hits.length;
const front = []; for (let v = 0; v < P.length / 3; v++) if (P[v * 3 + 2] > BOX.z * 0.8 && Math.abs(P[v * 3]) < BOX.x + 0.1 && P[v * 3 + 1] > BOX.y0 - 0.1 && P[v * 3 + 1] < BOX.y1 + 0.1) front.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
// smooth chest surface: least-squares z = a + b x + c y + d x^2 + e y^2 + f xy over the front vertices around the badge
const near = front.filter((p) => Math.hypot(p[0] - cx, p[1] - cy) < 0.16), F = (x, y) => [1, x, y, x * x, y * y, x * y];
const AtA = Array.from({ length: 6 }, () => new Array(6).fill(0)), Atb = new Array(6).fill(0);
for (const p of near) { const f = F(p[0] - cx, p[1] - cy); for (let i = 0; i < 6; i++) { Atb[i] += f[i] * p[2]; for (let j = 0; j < 6; j++) AtA[i][j] += f[i] * f[j]; } }
for (let i = 0; i < 6; i++) AtA[i][i] += 1e-6;
const coef = (() => { const M = AtA.map((r, i) => [...r, Atb[i]]); for (let i = 0; i < 6; i++) { let piv = i; for (let k = i + 1; k < 6; k++) if (Math.abs(M[k][i]) > Math.abs(M[piv][i])) piv = k; [M[i], M[piv]] = [M[piv], M[i]];
  for (let k = 0; k < 6; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j < 7; j++) M[k][j] -= f * M[i][j]; } } return M.map((r, i) => r[6] / r[i]); })();
const maxZ = (x, y) => { let best = -1; for (const p of near) if (Math.hypot(p[0] - x, p[1] - y) < 0.03 && p[2] > best) best = p[2]; return best; };
let bias = 0; for (let a = 0; a < 16; a++) for (const rr of [0, 0.04, 0.08]) { const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, f = F(x - cx, y - cy); bias = Math.max(bias, maxZ(x, y) - f.reduce((s, v, i) => s + v * coef[i], 0)); }
const surfZ = (x, y) => F(x - cx, y - cy).reduce((s, v, i) => s + v * coef[i], 0) + bias;
const R = 0.08, rings = 10, segs = 40;
/** flat 2D shape (local coords around the centre) -> conformed triangles, lifted by `lift` above the skin */
function decal(pts2d, tris, lift) {
  const pos = [], nor = [];
  for (const [x, y] of pts2d) { const X = cx + x, Y = cy + y; pos.push(X, Y, surfZ(X, Y) + lift); }
  const n = new Float32Array(pos.length);
  for (let t = 0; t < tris.length; t += 3) { const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]].map((i) => pos.slice(i * 3, i * 3 + 3));
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of [tris[t], tris[t + 1], tris[t + 2]]) for (let k = 0; k < 3; k++) n[i * 3 + k] += cr[k]; }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; nor.push(n[i] / l, n[i + 1] / l, n[i + 2] / l); }
  return { pos, nor, idx: tris };
}
function disc(r0, r1, ox = 0, oy = 0, sx = 1, sy = 1) { // annulus (r0 = 0: filled disc), CCW seen from +Z
  const pts = [], tris = [];
  if (r0 === 0) { pts.push([ox, oy]); for (let s = 0; s < segs; s++) { const a = (s / segs) * Math.PI * 2; pts.push([ox + Math.cos(a) * r1 * sx, oy + Math.sin(a) * r1 * sy]); }
    for (let s = 0; s < segs; s++) tris.push(0, 1 + s, 1 + ((s + 1) % segs)); return [pts, tris]; }
  for (let ri = 0; ri <= 1; ri++) for (let s = 0; s < segs; s++) { const a = (s / segs) * Math.PI * 2, r = ri ? r1 : r0; pts.push([ox + Math.cos(a) * r * sx, oy + Math.sin(a) * r * sy]); }
  for (let s = 0; s < segs; s++) { const a = s, b = (s + 1) % segs, c = segs + s, d = segs + ((s + 1) % segs); tris.push(a, c, b, b, c, d); }
  return [pts, tris];
}
function filledDisc(r, ox, oy, sx = 1, sy = 1) { // with inner rings so it bends with the chest
  const pts = [[ox, oy]], tris = [];
  for (let ri = 1; ri <= rings; ri++) for (let s = 0; s < segs; s++) { const a = (s / segs) * Math.PI * 2, rr = (r * ri) / rings; pts.push([ox + Math.cos(a) * rr * sx, oy + Math.sin(a) * rr * sy]); }
  for (let s = 0; s < segs; s++) tris.push(0, 1 + s, 1 + ((s + 1) % segs));
  for (let ri = 1; ri < rings; ri++) for (let s = 0; s < segs; s++) { const a = 1 + (ri - 1) * segs + s, b = 1 + (ri - 1) * segs + ((s + 1) % segs), c = a + segs, d = b + segs; tris.push(a, c, b, b, c, d); }
  return [pts, tris];
}
const merge = (...parts) => { const pts = [], tris = []; for (const [p, t] of parts) { const o = pts.length; pts.push(...p); tris.push(...t.map((i) => i + o)); } return [pts, tris]; };
const badge = decal(...filledDisc(R, 0, 0), 0.006);
const red = decal(...merge(disc(R * 0.86, R, 0, 0), disc(0, R * 0.3, 0, -R * 0.2, 1.15, 0.9),
  disc(0, R * 0.13, -R * 0.42, R * 0.16), disc(0, R * 0.13, -R * 0.15, R * 0.4), disc(0, R * 0.13, R * 0.15, R * 0.4), disc(0, R * 0.13, R * 0.42, R * 0.16)), 0.009);

// bind-space vertices for the chest joint: v = inverse(jointWorld * IBM) * p
const ji = skin.joints.findIndex((j) => model.nodes[j].name === CHEST); if (ji < 0) throw new Error('no chest joint ' + CHEST);
const inv = A.mat4.invert(jm.subarray(ji * 16, ji * 16 + 16));
const toBind = (d) => { const pos = new Float32Array(d.pos.length), nor = new Float32Array(d.nor.length);
  for (let i = 0; i < d.pos.length; i += 3) { const q = A.mat4.point(inv, d.pos[i], d.pos[i + 1], d.pos[i + 2]); pos.set(q, i);
    const o = A.mat4.point(inv, 0, 0, 0), e = A.mat4.point(inv, d.nor[i], d.nor[i + 1], d.nor[i + 2]); const nv = [e[0] - o[0], e[1] - o[1], e[2] - o[2]], l = Math.hypot(...nv) || 1; nor.set(nv.map((x) => x / l), i); }
  return { pos, nor, idx: d.idx }; };

// 3) rebuild the BIN with the new image + decal primitives
const views = json.bufferViews.map((v, i) => (i === json.images[imgIdx].bufferView ? png : normalPng && i === json.images[normalImg].bufferView ? normalPng : mrPng && i === json.images[mrImg].bufferView ? mrPng : geoViews.has(i) ? geoViews.get(i) : bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)));
const addView = (arr, target) => { views.push(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)); json.bufferViews.push({ buffer: 0, byteLength: arr.byteLength, ...(target ? { target } : {}) }); return json.bufferViews.length - 1; };
const addAcc = (arr, type, ct, target, mm) => { const n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], a = { bufferView: addView(arr, target), componentType: ct, count: arr.length / n, type };
  if (mm) { a.min = [0, 1, 2].map((k) => Math.min(...arr.filter((_, i) => i % 3 === k))); a.max = [0, 1, 2].map((k) => Math.max(...arr.filter((_, i) => i % 3 === k))); }
  json.accessors.push(a); return json.accessors.length - 1; };
const lin = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
for (const [name, d, col] of [['Emblem_Badge', toBind(badge), [255, 205, 40]], ['Emblem_Paw', toBind(red), [214, 30, 36]]]) {
  json.materials.push({ name, pbrMetallicRoughness: { baseColorFactor: [...col.map(lin), 1], metallicFactor: 0, roughnessFactor: 0.55 } });
  const nv = d.pos.length / 3, joints = new Uint16Array(nv * 4), weights = new Float32Array(nv * 4);
  for (let i = 0; i < nv; i++) { joints[i * 4] = ji; weights[i * 4] = 1; }
  json.meshes[inst.mesh].primitives.push({ material: json.materials.length - 1, indices: addAcc(Uint32Array.from(d.idx), 'SCALAR', 5125, 34963),
    attributes: { POSITION: addAcc(d.pos, 'VEC3', 5126, 34962, true), NORMAL: addAcc(d.nor, 'VEC3', 5126, 34962), JOINTS_0: addAcc(joints, 'VEC4', 5123, 34962), WEIGHTS_0: addAcc(weights, 'VEC4', 5126, 34962) } });
}
let off = 0; const chunks = [];
views.forEach((v, i) => { const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); off += pad; } json.bufferViews[i].byteOffset = off; json.bufferViews[i].byteLength = v.byteLength; chunks.push(v); off += v.byteLength; });
const nb = new Uint8Array(off + ((4 - (off % 4)) % 4)); let o = 0; for (const c of chunks) { nb.set(c, o); o += c.byteLength; }
json.buffers = [{ byteLength: nb.length }];
json.asset.extras = { ...(json.asset.extras || {}), patched: 'super-colby-emblem: original badge (paw) replaces the shield' };
fs.writeFileSync(out, A.joinGLB(json, nb));
console.log(`super-colby-emblem: shield bounds x ${sb.x0.toFixed(3)}..${sb.x1.toFixed(3)} y ${sb.y0.toFixed(3)}..${sb.y1.toFixed(3)}, repainted ${painted} texels (${hits.length} tris), flattened ${region.length} vertices, bias ${bias.toFixed(4)}, decal at (${cx.toFixed(3)}, ${cy.toFixed(3)}) on ${CHEST} -> ${out}`);
