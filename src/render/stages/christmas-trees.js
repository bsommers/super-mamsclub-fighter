// Christmas-tree forest aisle: rows of netted and standing firs with twinkle lights, fake-snow carpet, holiday signage.
import * as THREE from 'three';
import { MAMS, box, cyl, mat, sign, logo, floor, wall, ceiling, crowd, crowdRow, lightRig, rng } from './common.js';

export function build({ quality = 'med' } = {}) {
  const group = new THREE.Group(); group.name = 'stage_christmas-trees';
  floor(group, { color: 0x8a8a86, lines: false }); wall(group, { z: -14, color: 0x2b3a55 }); ceiling(group, { y: 10 });
  // Snow carpet strip behind the fight plane.
  const snow = new THREE.Mesh(new THREE.PlaneGeometry(36, 9), mat(0xf3f6fa, { roughness: 1 })); snow.rotation.x = -Math.PI / 2; snow.position.set(0, 0.006, -8); snow.receiveShadow = true; group.add(snow);
  const r = rng(12);
  const coneG = new THREE.ConeGeometry(1, 1, 9), trunkG = new THREE.CylinderGeometry(0.08, 0.1, 0.5, 8);
  const trees = [];
  for (let row = 0; row < 3; row++) for (let x = -15; x <= 15; x += 1.6 + r() * 0.8) {
    const z = -5.2 - row * 2.2 + (r() - 0.5) * 0.6;
    if (row === 0 && Math.abs(x) < 3.5) continue;
    trees.push([x, z, 1.6 + r() * 1.8 + row * 0.4]);
  }
  const N = trees.length * 3;
  const tiers = new THREE.InstancedMesh(coneG, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), N);
  const trunks = new THREE.InstancedMesh(trunkG, mat(0x5a3b22), trees.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  trees.forEach(([x, z, h], i) => {
    o.position.set(x, 0.25, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    for (let k = 0; k < 3; k++) {
      const s = (h * 0.42) * (1 - k * 0.22);
      o.position.set(x, 0.45 + h * (0.22 + k * 0.25), z); o.scale.set(s, h * 0.42, s); o.rotation.y = r() * 3; o.updateMatrix();
      tiers.setMatrixAt(i * 3 + k, o.matrix); tiers.setColorAt(i * 3 + k, c.setHSL(0.36 + r() * 0.04, 0.45, 0.2 + r() * 0.08));
    }
  });
  tiers.castShadow = trunks.castShadow = true; tiers.receiveShadow = true; group.add(tiers, trunks);
  // Twinkle lights.
  const bulbG = new THREE.SphereGeometry(0.05, 6, 5);
  const bulbs = new THREE.InstancedMesh(bulbG, new THREE.MeshStandardMaterial({ emissive: 0xffffff, emissiveIntensity: 2.2, color: 0x000000 }), trees.length * 8);
  const bulbCols = [0xff3b3b, 0xffd23b, 0x3bff7a, 0x3b9bff, 0xffffff];
  const phase = [];
  trees.forEach(([x, z, h], i) => { for (let k = 0; k < 8; k++) {
    const a = r() * 6.28, y = 0.7 + r() * h * 0.8, rad = (1 - (y - 0.45) / (h * 1.1)) * h * 0.4 + 0.05;
    o.position.set(x + Math.cos(a) * rad, y, z + Math.sin(a) * rad); o.scale.set(1, 1, 1); o.updateMatrix();
    bulbs.setMatrixAt(i * 8 + k, o.matrix); bulbs.setColorAt(i * 8 + k, c.set(bulbCols[(r() * 5) | 0])); phase.push(r() * 6.28);
  } });
  group.add(bulbs);
  const baseCols = Array.from({ length: bulbs.count }, (_, i) => { const cc = new THREE.Color(); bulbs.getColorAt(i, cc); return cc; });
  // Netted trees leaning on a rail.
  for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2, 8), mat(0x2d5a35, { roughness: 1 })); m.position.set(-12 + k * 0.6, 1.1, -10.6); m.rotation.z = 0.2; m.castShadow = true; group.add(m); }
  box(group, 5, 0.08, 0.08, 0x8a6a40, -10.5, 1.9, -10.9);
  sign(group, [{ text: 'HOLIDAY TREES', font: 'bold 160px "Arial Black", Arial' }], 7, 1.2, 0, 6.2, -13.8, { bg: '#1f6b3a', fg: '#ffffff', stripe: '#c8202f', glow: 0.7 });
  logo(group, 9, 7.6, -13.8, 0.8, 'SEASONAL');
  sign(group, ['FRESH CUT  6FT-8FT'], 3.2, 0.55, -6, 2.6, -9.4, { bg: '#c8202f', glow: 0.5 });
  const people = crowd(group, [...crowdRow(-6.5, -3.6, -4.6, { seed: 15, step: 0.8 }), ...crowdRow(3.6, 6.5, -4.6, { seed: 16, step: 0.8 }), ...crowdRow(-12, 12, -3.4, { seed: 17, step: 1.6, skip: (x) => Math.abs(x) < 7.5 })], { seed: 61 });
  const rig = lightRig(group, { sky: 0xbfd0ff, ground: 0x3a4a3a, hemi: 0.7, key: 0xffe6c8, keyI: 2.1, rim: 0xffb070, shadow: quality === 'low' ? 1024 : 2048 });
  return { group, background: new THREE.Color(0x1d2738), fog: { color: 0x2a3548, near: 16, far: 38 }, rig, crowd: people,
    update(dt, t) {
      people.update(dt, t);
      for (let i = 0; i < bulbs.count; i++) { const k = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.2 + phase[i])); bulbs.setColorAt(i, c.copy(baseCols[i]).multiplyScalar(k)); }
      bulbs.instanceColor.needsUpdate = true;
    } };
}
