// Food court: menu board, service counter, red-and-white umbrellas over picnic tables, condiment station, lunch crowd.
import * as THREE from 'three';
import { MAMS, box, cyl, mat, sign, logo, floor, wall, ceiling, crowd, crowdRow, lightRig, rng } from './common.js';

function umbrella(parent, x, z) {
  cyl(parent, 0.04, 0.04, 2.3, 0xdddddd, x, 1.15, z, { seg: 8 });
  const g = new THREE.ConeGeometry(1.2, 0.5, 12, 1, true);
  const cols = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < g.attributes.position.count; i++) {
    const a = Math.atan2(g.attributes.position.getZ(i), g.attributes.position.getX(i));
    const red = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 12) % 2 === 0;
    cols.set(red ? [0.78, 0.12, 0.18] : [0.97, 0.95, 0.9], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7, flatShading: true }));
  m.position.set(x, 2.45, z); m.castShadow = true; parent.add(m);
}

export function build({ quality = 'med' } = {}) {
  const group = new THREE.Group(); group.name = 'stage_food-court';
  floor(group, { color: 0xb3ada0, lines: false }); wall(group, { z: -12, color: 0xece6d8 }); ceiling(group, { y: 9 });
  // Service counter and menu board.
  box(group, 11, 1.1, 1, 0xc8202f, 0, 0.55, -8.6); box(group, 11.2, 0.08, 1.1, 0xeeeeee, 0, 1.12, -8.6);
  box(group, 11, 2.6, 0.3, 0x2b2b2b, 0, 2.6, -10.2, { cast: false });
  sign(group, [{ text: 'FOOD COURT', font: 'bold 170px "Arial Black", Arial' }], 7, 1.1, 0, 5.4, -10.0, { bg: '#c8202f', stripe: '#1d2f5e', glow: 0.7 });
  const menu = [['HOT DOG + DRINK', '1.50'], ['PIZZA SLICE', '1.99'], ['CHURRO', '1.00'], ['BERRY SUNDAE', '2.49']];
  menu.forEach(([a, b], i) => sign(group, [{ text: a, font: 'bold 90px Arial' }, { text: b, font: 'bold 120px "Arial Black", Arial', color: '#f2c418' }], 2.5, 1.6, -4.2 + i * 2.8, 3.1, -10.0, { bg: '#1d2f5e', glow: 0.6, w: 512, h: 330 }));
  // Soda fountain + condiments.
  box(group, 1.4, 0.8, 0.6, 0xd8d8d8, -4.5, 1.55, -8.6); box(group, 0.8, 0.5, 0.5, 0xbbbbbb, 4.4, 1.4, -8.6);
  logo(group, 0, 7.4, -11.8, 1.2, 'GRAB A BITE');
  // Tables with umbrellas.
  for (const [x, z] of [[-8.5, -5.2], [8.5, -5.4], [-11.5, -6.8], [11.4, -6.6]]) {
    box(group, 1.6, 0.06, 0.9, 0xf4ecd8, x, 0.75, z); cyl(group, 0.05, 0.05, 0.75, 0x666666, x, 0.375, z, { seg: 8 });
    box(group, 1.6, 0.05, 0.3, 0xf4ecd8, x, 0.45, z - 0.65); box(group, 1.6, 0.05, 0.3, 0xf4ecd8, x, 0.45, z + 0.65);
    umbrella(group, x, z);
  }
  const r = rng(2);
  for (let k = 0; k < 10; k++) cyl(group, 0.05, 0.04, 0.14, [0xc8202f, 0xffffff, 0xf2c418][(r() * 3) | 0], -10 + r() * 20, 0.85, -5.3 + (r() - 0.5) * 0.4, { seg: 8 });
  const people = crowd(group, [...crowdRow(-13, -6.3, -4.0, { seed: 12 }), ...crowdRow(6.3, 13, -4.1, { seed: 13 }), ...crowdRow(-6, 6, -7.0, { seed: 14, step: 1.0, skip: (x) => Math.abs(x) < 2.2 })], { seed: 51 });
  const rig = lightRig(group, { sky: 0xfff3df, ground: 0x6a5a48, key: 0xfff0d8, shadow: quality === 'low' ? 1024 : 2048 });
  return { group, background: new THREE.Color(0xe2dccf), fog: { color: 0xe2dccf, near: 18, far: 44 }, rig, crowd: people, update(dt, t) { people.update(dt, t); } };
}
