// Pharmacy counter: the Mams Club pharmacy (Ned's home turf). Counter, pill shelves, Rx signage, waiting-area shoppers.
import * as THREE from 'three';
import { MAMS, box, cyl, mat, sign, logo, floor, wall, ceiling, racking, crowd, crowdRow, lightRig, rng, cart } from './common.js';

export function build({ quality = 'med' } = {}) {
  const group = new THREE.Group(); group.name = 'stage_pharmacy-counter';
  floor(group); wall(group, { z: -13, color: 0xe7e2d6 }); ceiling(group);
  // Pharmacy back bar: shelves of pill bottles behind a long counter.
  const r = rng(11);
  const shelfZ = -8.2;
  box(group, 12, 3.4, 0.5, 0xf2efe6, 0, 1.7, shelfZ - 0.3, { cast: false });
  const bottleG = new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10), capG = new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10);
  const n = 4 * 70;
  const bottles = new THREE.InstancedMesh(bottleG, new THREE.MeshStandardMaterial({ roughness: 0.35, transparent: true, opacity: 0.92 }), n);
  const caps = new THREE.InstancedMesh(capG, new THREE.MeshStandardMaterial({ roughness: 0.5 }), n);
  const o = new THREE.Object3D(), c = new THREE.Color();
  let i = 0;
  for (let lv = 0; lv < 4; lv++) {
    const y = 0.75 + lv * 0.7;
    box(group, 11.6, 0.05, 0.45, 0xd9d4c6, 0, y - 0.13, shelfZ, { cast: false });
    for (let k = 0; k < 70; k++, i++) {
      o.position.set(-5.6 + k * 0.163 + (r() - 0.5) * 0.02, y, shelfZ + (r() - 0.5) * 0.15); o.updateMatrix();
      bottles.setMatrixAt(i, o.matrix); bottles.setColorAt(i, c.set([0xe08a2e, 0xd06a1a, 0xf2f2f2, 0xb8d8f0, 0xf0c040][(r() * 5) | 0]));
      o.position.y += 0.12; o.updateMatrix(); caps.setMatrixAt(i, o.matrix); caps.setColorAt(i, c.set([0xffffff, 0x2255aa, 0xcc2222][(r() * 3) | 0]));
    }
  }
  group.add(bottles, caps);
  // Counter with pickup windows.
  box(group, 10, 1.05, 0.8, 0xf4ecd8, 0, 0.525, -5.6);
  box(group, 10.2, 0.08, 0.95, 0x2b3a55, 0, 1.09, -5.6);
  for (const x of [-3.2, 0, 3.2]) { box(group, 0.08, 1.4, 0.08, 0xb0b0b0, x - 1.2, 1.8, -5.7, { cast: false }); box(group, 0.08, 1.4, 0.08, 0xb0b0b0, x + 1.2, 1.8, -5.7, { cast: false }); box(group, 2.5, 1.3, 0.03, 0xffffff, x, 1.8, -5.72, { cast: false, mat: { transparent: true, opacity: 0.15, roughness: 0.05 } }); }
  sign(group, [{ text: 'PHARMACY', font: 'bold 170px "Arial Black", Arial' }], 6.5, 1.2, 0, 4.3, -7.9, { bg: '#1d2f5e', fg: '#ffffff', stripe: '#c8202f', glow: 0.6 });
  sign(group, ['DROP OFF'], 2, 0.5, -3.2, 2.85, -5.7, { bg: '#c8202f', glow: 0.6 });
  sign(group, ['PICK UP'], 2, 0.5, 3.2, 2.85, -5.7, { bg: '#c8202f', glow: 0.6 });
  sign(group, ['CONSULT'], 2, 0.5, 0, 2.85, -5.7, { bg: '#1d2f5e', glow: 0.6 });
  logo(group, 0, 7.6, -12.8, 1.3, 'PHARMACY & WELLNESS');
  // Side aisles: racking with health products.
  racking(group, { x: -11.5, z: -8.5, bays: 2, levels: 3, seed: 3, palette: [0xffffff, 0xb8d8f0, 0xf2c418, 0xc8202f, 0x8fd19e] });
  racking(group, { x: 11.5, z: -8.5, bays: 2, levels: 3, seed: 4, palette: [0xffffff, 0xf0c0d8, 0x1d2f5e, 0x8fb3d9] });
  // Waiting chairs + blood pressure kiosk.
  for (let k = 0; k < 4; k++) { box(group, 0.5, 0.08, 0.5, 0x1d2f5e, 6.2 + k * 0.6, 0.48, -4.2); box(group, 0.5, 0.5, 0.06, 0x1d2f5e, 6.2 + k * 0.6, 0.75, -4.45); }
  box(group, 0.7, 1.4, 0.6, 0xe8e8e8, -7, 0.7, -4.4); sign(group, ['BP CHECK'], 0.65, 0.25, -7, 1.25, -4.09, { bg: '#1d2f5e', glow: 0.5 });
  cart(group, -6, -3.4, 0.6); cart(group, 8.5, -3.6, -0.4);
  const people = crowd(group, [
    ...crowdRow(-10, -4.6, -5.0, { seed: 2 }), ...crowdRow(4.6, 10.5, -5.0, { seed: 3, skip: (x) => x > 6 && x < 8.6 }),
    ...crowdRow(-9, 9, -6.9, { step: 1.1, seed: 4, skip: (x) => Math.abs(x) < 4.8 }),
  ], { seed: 21 });
  const rig = lightRig(group, { shadow: quality === 'low' ? 1024 : 2048 });
  return { group, background: new THREE.Color(0xd9d6cf), fog: { color: 0xd9d6cf, near: 18, far: 46 }, rig, crowd: people, update(dt, t) { people.update(dt, t); } };
}
