// Loading docks: roll-up dock doors (one open onto a trailer), dock bumpers, pallets, a pallet jack, dock-crew crowd.
import * as THREE from 'three';
import { MAMS, box, cyl, mat, sign, logo, floor, wall, ceiling, palletStack, crowd, crowdRow, lightRig, rng } from './common.js';

export function build({ quality = 'med' } = {}) {
  const group = new THREE.Group(); group.name = 'stage_loading-docks';
  floor(group); ceiling(group, { y: 10 });
  const z = -9;
  wall(group, { z, color: 0x9da3a8, h: 10 });
  const doors = [-8, -2.7, 2.7, 8];
  doors.forEach((x, i) => {
    const open = i === 2;
    box(group, 3.8, 0.3, 0.4, 0xf2c418, x, 4.25, z + 0.3, { cast: false });
    box(group, 0.3, 4.1, 0.4, 0xf2c418, x - 1.95, 2.05, z + 0.3, { cast: false }); box(group, 0.3, 4.1, 0.4, 0xf2c418, x + 1.95, 2.05, z + 0.3, { cast: false });
    box(group, 0.35, 0.5, 0.3, 0x151515, x - 1.3, 1.3, z + 0.35); box(group, 0.35, 0.5, 0.3, 0x151515, x + 1.3, 1.3, z + 0.35);
    if (open) {
      box(group, 3.6, 0.7, 0.2, 0xb0b5ba, x, 3.75, z + 0.25, { cast: false });               // rolled door
      box(group, 3.6, 3.4, 0.1, 0x0b0d12, x, 1.7, z - 0.05, { cast: false });                  // dark opening
      // Trailer back with original livery.
      box(group, 3.4, 3.2, 8, 0xeeeeee, x, 1.9, z - 4.4, { cast: false });
      box(group, 3.2, 2.9, 0.1, 0x2a2622, x, 1.95, z - 0.45, { cast: false });
      for (let k = 0; k < 3; k++) palletStack(group, x - 0.9 + k * 0.9, z - 1.5 - k * 1.2, { h: 1.1 + k * 0.2, w: 0.8, d: 0.8, color: [0xc9a26b, 0xd8c39a, 0x8fb3d9][k] });
    } else {
      const door = box(group, 3.6, 3.9, 0.12, 0xc7ccd1, x, 1.95, z + 0.2, { cast: false });
      for (let k = 0; k < 12; k++) box(group, 3.6, 0.03, 0.14, 0x9aa0a6, x, 0.2 + k * 0.32, z + 0.22, { cast: false });
      door.material = mat(0xc7ccd1, { metalness: 0.4, roughness: 0.5 });
    }
    sign(group, ['DOCK ' + (i + 1)], 1.4, 0.45, x, 4.9, z + 0.32, { bg: '#1d2f5e', glow: 0.5 });
    box(group, 0.6, 0.02, 2.2, 0xf2c418, x, 0.006, z + 1.8, { cast: false });
  });
  logo(group, 0, 7.4, z + 0.3, 1.1, 'RECEIVING');
  sign(group, ['CAUTION: FORKLIFTS'], 3.6, 0.5, -11.5, 3.2, z + 0.32, { bg: '#f2c418', fg: '#111111', glow: 0.4 });
  // Pallet stacks and a pallet jack.
  const r = rng(8);
  for (const [x, zz] of [[-11, -5.5], [-9.8, -6.6], [10.5, -5.8], [11.6, -7], [-5.2, -7.2], [5.6, -7.3]]) palletStack(group, x, zz, { h: 0.8 + r() * 1.2, color: [0xc9a26b, 0xd8c39a, 0xe0d6c0, 0x8fb3d9][(r() * 4) | 0] });
  box(group, 0.6, 0.12, 1.3, MAMS.red, 7.6, 0.12, -4.6); box(group, 0.08, 1.1, 0.08, 0x222222, 7.6, 0.65, -4.0);
  const people = crowd(group, [...crowdRow(-12, -6, -6.4, { seed: 5 }), ...crowdRow(6.4, 12, -6.2, { seed: 6 }), ...crowdRow(-4.2, 4.2, -8.2, { seed: 7, step: 1.2 })], { seed: 31 });
  const rig = lightRig(group, { sky: 0xd7e2f0, ground: 0x5b5a56, key: 0xffe9cc, shadow: quality === 'low' ? 1024 : 2048 });
  return { group, background: new THREE.Color(0xa7adb3), fog: { color: 0xa7adb3, near: 16, far: 40 }, rig, crowd: people, update(dt, t) { people.update(dt, t); } };
}
