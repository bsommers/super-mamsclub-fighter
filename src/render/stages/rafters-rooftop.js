// Rafters rooftop: the warehouse roof at night. Gravel roof deck, HVAC units, glowing skylights, the giant rooftop
// MAMS CLUB letters, steel truss edge, distant city lights, a few staff cheering from the hatch.
import * as THREE from 'three';
import { MAMS, box, cyl, mat, sign, logo, floor, crowd, crowdRow, lightRig, rng } from './common.js';

export function build({ quality = 'med' } = {}) {
  const group = new THREE.Group(); group.name = 'stage_rafters-rooftop';
  floor(group, { color: 0x5d5d62, lines: false, tex: 'grate' });
  const r = rng(9);
  // Sky dome with a vertical gradient.
  const skyG = new THREE.SphereGeometry(80, 24, 12);
  const cols = new Float32Array(skyG.attributes.position.count * 3);
  for (let i = 0; i < skyG.attributes.position.count; i++) { const y = skyG.attributes.position.getY(i) / 80; const t = Math.max(0, y); const a = new THREE.Color(0x2a1d3d).lerp(new THREE.Color(0x070b1c), Math.pow(t, 0.6)); cols.set([a.r, a.g, a.b], i * 3); }
  skyG.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  group.add(new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
  // Stars.
  const sp = []; for (let i = 0; i < 400; i++) { const a = r() * Math.PI - Math.PI, e = 0.15 + r() * 1.2; sp.push(Math.cos(a) * Math.cos(e) * 70, Math.sin(e) * 70, Math.sin(a) * Math.cos(e) * 70); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  group.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, fog: false })));
  // Distant city: low boxes with lit windows (emissive).
  for (let k = 0; k < 40; k++) {
    const w = 2 + r() * 4, h = 2 + r() * 10, x = -60 + k * 3 + r() * 2, z = -40 - r() * 15;
    const m = box(group, w, h, 2, 0x161a28, x, h / 2 - 4, z, { cast: false });
    if (r() > 0.3) box(group, w * 0.7, h * 0.5, 0.05, 0xffffff, x, h / 2 - 4, z + 1.03, { cast: false, mat: { emissive: [0xffd27a, 0x9fd0ff, 0xffffff][(r() * 3) | 0], emissiveIntensity: 0.25 + r() * 0.4, color: 0x111111 } });
  }
  // Roof edge truss behind the fight.
  for (let x = -16; x <= 16; x += 2) { box(group, 0.12, 1.4, 0.12, 0x8a8f96, x, 0.7, -9, { cast: false }); }
  box(group, 34, 0.12, 0.12, 0x8a8f96, 0, 1.4, -9, { cast: false }); box(group, 34, 0.12, 0.12, 0x8a8f96, 0, 0.7, -9, { cast: false });
  // Giant rooftop letters on a steel frame.
  const letters = sign(group, [{ text: 'MAMS CLUB', font: 'bold 190px "Arial Black", Arial' }], 14, 3.2, 0, 5.4, -12, { bg: '#c8202f', fg: '#fff4dc', glow: 1.2 });
  for (const x of [-6, -2, 2, 6]) box(group, 0.18, 4, 0.18, 0x55595f, x, 2, -12.2, { cast: false });
  // HVAC units and vents.
  for (const [x, z] of [[-9, -5.5], [9.5, -6], [-12.5, -7.5]]) {
    box(group, 2.4, 1.4, 1.6, 0xb9bcc0, x, 0.7, z, { mat: { metalness: 0.4, roughness: 0.5 } });
    const fan = cyl(group, 0.5, 0.5, 0.06, 0x2a2a2a, x, 1.43, z, { seg: 20 });
  }
  for (const x of [-5, 5]) cyl(group, 0.25, 0.25, 1.2, 0x9aa0a6, x, 0.6, -7.5, { seg: 12, mat: { metalness: 0.6, roughness: 0.4 } });
  // Skylights (glowing from the store below).
  for (const [x, z] of [[-4, -4.6], [4, -4.6], [0, -6.8], [-11, -3.8], [11, -3.8]]) {
    box(group, 2, 0.25, 1.2, 0x9aa0a6, x, 0.125, z, { cast: false });
    box(group, 1.8, 0.05, 1.0, 0xffffff, x, 0.27, z, { cast: false, mat: { emissive: 0xfff2cc, emissiveIntensity: 1.3, color: 0x777777 } });
  }
  // Roof hatch with staff peeking out.
  box(group, 1.6, 0.6, 1.6, 0x6b6f75, 7, 0.3, -3.6);
  const people = crowd(group, [[6.6, -3.6, -0.3], [7.4, -3.5, -0.4], ...crowdRow(-14, -7, -8.2, { seed: 18, step: 1.1 }), ...crowdRow(7, 14, -8.3, { seed: 19, step: 1.1 })], { seed: 71 });
  const rig = lightRig(group, { sky: 0x6f7fb8, ground: 0x2a2630, hemi: 0.55, key: 0xcfd8ff, keyI: 1.8, rim: 0xff8a5a, rimI: 1.6, shadow: quality === 'low' ? 1024 : 2048 });
  const spot = new THREE.SpotLight(0xffe0b0, 60, 30, 0.5, 0.6); spot.position.set(0, 9, 6); spot.target.position.set(0, 0, 0); group.add(spot, spot.target); rig.lights.push(spot);
  return { group, background: new THREE.Color(0x0b1024), fog: { color: 0x141a30, near: 22, far: 70 }, rig, crowd: people, update(dt, t) { people.update(dt, t); letters.material.emissiveIntensity = 1.1 + 0.1 * Math.sin(t * 3); } };
}
