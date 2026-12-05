// Tire shop: stacked tire racks, a car up on a lift, service bay doors, tool chests, mechanics and customers cheering.
import * as THREE from 'three';
import { MAMS, box, cyl, mat, sign, logo, floor, wall, ceiling, crowd, crowdRow, lightRig, rng } from './common.js';

function tire(parent, x, y, z, rx = Math.PI / 2, ry = 0, s = 1) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.34 * s, 0.14 * s, 10, 24), mat(0x1b1b1d, { roughness: 0.9 }));
  t.position.set(x, y, z); t.rotation.set(rx, ry, 0); t.castShadow = true; t.receiveShadow = true; parent.add(t);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 0.12 * s, 14), mat(0xb8bcc2, { metalness: 0.8, roughness: 0.3 }));
  h.position.copy(t.position); h.rotation.set(rx === Math.PI / 2 ? 0 : Math.PI / 2, ry, rx === Math.PI / 2 ? 0 : 0); if (rx !== Math.PI / 2) h.rotation.set(Math.PI / 2, 0, 0); parent.add(h);
  return t;
}

export function build({ quality = 'med' } = {}) {
  const group = new THREE.Group(); group.name = 'stage_tire-shop';
  floor(group, { color: 0x8a8780 }); wall(group, { z: -12, color: 0xd0ccc2 }); ceiling(group, { y: 9 });
  const r = rng(4);
  // Oil stains.
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.3 + r() * 0.5, 18), mat(0x2a2826, { transparent: true, opacity: 0.35 })); m.rotation.x = -Math.PI / 2; m.position.set((r() - 0.5) * 14, 0.005, -3 + (r() - 0.5) * 4); group.add(m); }
  // Tire racks: horizontal stacks on blue racks.
  for (const rx of [-9.5, 9.5]) {
    for (let lv = 0; lv < 3; lv++) {
      box(group, 4.2, 0.1, 0.9, MAMS.beamOrange, rx, 0.4 + lv * 1.4, -8.5, { cast: false });
      for (let k = 0; k < 5; k++) tire(group, rx - 1.6 + k * 0.8, 0.95 + lv * 1.4, -8.5, 0, 0, 1);
    }
    for (const dx of [-2.1, 2.1]) box(group, 0.1, 4.4, 0.9, MAMS.steelBlue, rx + dx, 2.2, -8.5, { cast: false });
  }
  // Tire stacks on the floor.
  for (const [x, z, n] of [[-6.2, -5.6, 5], [-5.3, -6.2, 4], [6.4, -5.4, 6], [5.4, -6.4, 3]]) for (let k = 0; k < n; k++) tire(group, x, 0.15 + k * 0.29, z, Math.PI / 2, 0, 1);
  // Car on a lift (simple original coupe).
  const car = new THREE.Group(); car.position.set(0, 1.9, -8.8); group.add(car);
  box(car, 4.2, 0.7, 1.8, 0x2f6fb3, 0, 0, 0, { mat: { metalness: 0.5, roughness: 0.35 } });
  box(car, 2.2, 0.6, 1.6, 0x2f6fb3, -0.2, 0.6, 0, { mat: { metalness: 0.5, roughness: 0.35 } });
  box(car, 2.0, 0.45, 1.62, 0x1a2430, -0.2, 0.62, 0, { mat: { metalness: 0.2, roughness: 0.1 } });
  for (const [dx, dz] of [[-1.4, 0.9], [1.4, 0.9], [-1.4, -0.9], [1.4, -0.9]]) tire(car, dx, -0.35, dz, 0, 0, 0.95);
  for (const dx of [-1.6, 1.6]) { box(group, 0.25, 1.9, 0.25, 0xf2c418, dx, 0.95, -7.7); box(group, 0.25, 1.9, 0.25, 0xf2c418, dx, 0.95, -9.9); box(group, 0.2, 0.1, 2.4, 0xf2c418, dx, 1.55, -8.8); }
  sign(group, [{ text: 'TIRE & BATTERY CENTER', font: 'bold 120px "Arial Black", Arial' }], 8, 1.1, 0, 5.6, -11.8, { bg: '#1d2f5e', stripe: '#c8202f', glow: 0.6 });
  logo(group, -9.5, 6.6, -11.8, 0.7, 'AUTO SERVICE');
  sign(group, ['BAY 1'], 1.2, 0.4, -3.5, 4.2, -11.8, { bg: '#c8202f', glow: 0.5 }); sign(group, ['BAY 2'], 1.2, 0.4, 3.5, 4.2, -11.8, { bg: '#c8202f', glow: 0.5 });
  // Tool chests.
  for (const x of [-3.6, 3.6]) { box(group, 1.4, 1.1, 0.6, MAMS.red, x, 0.55, -10.8, { mat: { metalness: 0.3, roughness: 0.4 } }); for (let k = 0; k < 4; k++) box(group, 1.3, 0.02, 0.02, 0xdddddd, x, 0.25 + k * 0.22, -10.48); }
  const people = crowd(group, [...crowdRow(-12, -7.5, -5.2, { seed: 8 }), ...crowdRow(7.6, 12, -5.4, { seed: 9 }), ...crowdRow(-4, 4, -6.4, { seed: 10, step: 1.3 })], { seed: 41 });
  const rig = lightRig(group, { sky: 0xeef2ff, ground: 0x4f4b45, keyI: 2.6, shadow: quality === 'low' ? 1024 : 2048 });
  return { group, background: new THREE.Color(0xbdbab2), fog: { color: 0xbdbab2, near: 16, far: 42 }, rig, crowd: people, update(dt, t) { people.update(dt, t); } };
}
