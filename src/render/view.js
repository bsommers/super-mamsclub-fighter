// The game view (ARCHITECTURE §6): three.js renderer, stage, two fighters, camera rig, FX. Reads snapshots + bus events only.
// createView(canvas, { manifest, quality }) -> { loadFighters, setStage, render, resize, portrait, dispose }.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FighterView, DEFAULT_HEIGHTS } from './fighter.js';
import { createCameraRig, CAMERA_DEFAULTS } from './camera.js';
import { createFx } from './fx.js';
import { buildStage } from './stages/index.js';
import { disposeCaches } from './stages/common.js';
import { separateFighters } from './separate.js';

const QUALITY = {
  low: { pixelRatio: 1, shadow: 1024, bloom: false, aa: false },
  med: { pixelRatio: 1.5, shadow: 2048, bloom: false, aa: true },
  high: { pixelRatio: 2, shadow: 2048, bloom: true, aa: true },
};
const BASE_URL = new URL('../../', import.meta.url);            // repo root (manifest file paths are relative to it)
const DEFAULT_HALF_WIDTH = 7;

/** Load the manifest: an object, a URL, or (null) assets/models/manifest.json then the dev manifest. */
export async function loadManifest(src = null) {
  if (src && typeof src === 'object') return src;
  const tries = src ? [src] : ['assets/models/manifest.json'];
  for (const t of tries) {
    try { const r = await fetch(new URL(t, BASE_URL)); if (r.ok) { const j = await r.json(); j.__source = t; return j; } } catch { /* next */ }
  }
  return {};
}

let rosterP = null;
/** Roster heights (src/data/roster.js, owned by sim) when present. */
async function rosterInfo() {
  rosterP ??= import('../data/roster.js').then((m) => m.ROSTER ?? m.default ?? null).catch(() => null);
  const R = await rosterP;
  const get = (id) => (Array.isArray(R) ? R.find((r) => r.id === id) : R?.[id]) ?? null;
  return get;
}
let stagesP = null;
async function stageHalfWidth(id) {
  stagesP ??= import('../data/stages.js').then((m) => m.STAGES ?? m.default ?? null).catch(() => null);
  const S = await stagesP;
  const s = Array.isArray(S) ? S.find((x) => x.id === id) : S?.[id];
  return s?.halfWidth ? s.halfWidth / 100 : DEFAULT_HALF_WIDTH;
}

export function createView(canvas, { manifest = null, quality = 'med' } = {}) {
  let Q = QUALITY[quality] || QUALITY.med;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.aa, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(Q.pixelRatio, globalThis.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x202530);
  try { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); } catch { /* no env */ }
  const camera = new THREE.PerspectiveCamera(CAMERA_DEFAULTS.fov, 16 / 9, 0.1, 200);
  scene.add(camera);
  const camRig = createCameraRig(camera);
  const fx = createFx(scene, camera);
  const loader = new GLTFLoader();
  const gltfCache = new Map();
  let manifestP = loadManifest(manifest);
  let composer = null, bloomReady = null;
  const setupBloom = () => {
    if (composer || bloomReady) return bloomReady;
    bloomReady = Promise.all([import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/OutputPass.js')])
      .then(([{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }]) => {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        composer.addPass(new UnrealBloomPass(new THREE.Vector2(canvas.width, canvas.height), 0.35, 0.5, 0.9));
        composer.addPass(new OutputPass());
        composer.setSize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
        if (!Q.bloom) { composer.dispose?.(); composer = null; }
      }).catch(() => { composer = null; }).finally(() => { bloomReady = null; });
    return bloomReady;
  };
  if (Q.bloom) setupBloom();
  const state = { fighters: [], stage: null, stageId: null, halfWidth: DEFAULT_HALF_WIDTH, slow: 0, time: 0, aspect: 16 / 9 };

  async function gltfFor(id) {
    const man = await manifestP;
    const entry = man[id];
    if (!entry || !entry.file) throw new Error(`view: no manifest entry for '${id}'`);
    const url = new URL(entry.file, BASE_URL).href;
    if (!gltfCache.has(url)) gltfCache.set(url, loader.loadAsync(url));
    return { gltf: await gltfCache.get(url), entry };
  }
  async function makeFighter(id, side) {
    const [{ gltf, entry }, roster] = await Promise.all([gltfFor(id), rosterInfo()]);
    const r = roster(id);
    // Draw at the sim's collision height (pushbox.h, cm) so bodies and boxes share one scale; real heights are the fallback.
    const height = (r?.pushbox?.h ? r.pushbox.h / 100 : 0) || r?.height || entry.targetHeight || DEFAULT_HEIGHTS[id] || entry.height || 1.7;
    return new FighterView({ id, gltf, entry, height, width: r?.pushbox?.w ?? null, side });
  }

  function resize(w, h) {
    w = Math.max(1, w | 0); h = Math.max(1, h | 0);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; state.aspect = camera.aspect; camera.updateProjectionMatrix();
    composer?.setSize(w, h);
  }
  resize(canvas.clientWidth || canvas.width || 960, canvas.clientHeight || canvas.height || 540);

  const view = {
    renderer, scene, camera, camRig, fx, get fighters() { return state.fighters; }, get stage() { return state.stage; },
    manifest: () => manifestP,

    /** Load the two fighters (same id twice is fine: each side gets its own skeleton clone). */
    async loadFighters(ids) {
      const list = await Promise.all(ids.map((id, i) => makeFighter(id, i)));
      for (const f of state.fighters) f.dispose();
      state.fighters = list;
      for (const f of list) scene.add(f.group);
      camRig.snap();
      return list.map((f) => f.id);
    },

    /** Build a stage by id (ARCHITECTURE §4.7). */
    async setStage(id) {
      const [st, hw] = await Promise.all([buildStage(id, { quality }), stageHalfWidth(id)]);
      if (state.stage) { scene.remove(state.stage.group); disposeGroup(state.stage.group); }
      state.stage = st; state.stageId = st.id; state.halfWidth = hw;
      scene.add(st.group);
      scene.background = st.background || new THREE.Color(0x202530);
      scene.fog = st.fog ? new THREE.Fog(st.fog.color, st.fog.near, st.fog.far) : null;
      if (st.rig?.key) st.rig.key.shadow.mapSize.set(Q.shadow, Q.shadow);
      return st.id;
    },

    /** Draw one frame from a snapshot (§4.3) and the bus events since the last frame (§4.4). */
    render(snap, events = [], dt = 1 / 60) {
      dt = Math.min(0.1, Math.max(0, dt || 0));
      const fs = snap?.fighters || [];
      for (const e of events || []) {
        const ev = typeof e === 'string' ? { type: e } : e;
        fx.event(ev, { fighters: fs, cam: camRig });
        const p = ev.payload ?? ev;
        if (ev.type === 'hit' && !p.blocked) state.stage?.crowd?.cheer(p.strength === 'heavy' || p.strength === 'super' ? 0.7 : 0.3);
        if (ev.type === 'ko') { state.slow = 1.6; state.stage?.crowd?.cheer(1.5); }
        if (ev.type === 'super') state.stage?.crowd?.cheer(0.6);
        if (ev.type === 'roundStart' || ev.type === 'fight') state.slow = 0;
      }
      state.slow = Math.max(0, state.slow - dt);
      const vdt = state.slow > 0 ? dt * 0.3 : dt;               // KO slow-motion feel (visual only)
      state.time += vdt;
      state.fighters.forEach((fv, i) => { const f = fs[i]; if (f) fv.update(f, vdt); });
      separateFighters(state.fighters, fs);
      fx.update(vdt, snap, state.fighters);
      state.stage?.update?.(vdt, state.time);
      state.stage?.rig?.setDim?.(fx.superActive ? 0.6 : 0);
      const xs = fs.length ? fs.map((f) => f.x / 100) : [0, 0], ys = fs.length ? fs.map((f) => f.y / 100) : [0, 0];
      camRig.update({ xs, ys, halfWidth: state.halfWidth, aspect: state.aspect }, dt);
      if (composer) composer.render(); else renderer.render(scene, camera);
    },

    resize,

    /** Switch quality live ('low'|'med'|'high'): pixel ratio, shadow map size, bloom. (Antialiasing is fixed at creation.) */
    setQuality(q) {
      Q = QUALITY[q] || QUALITY.med; quality = q in QUALITY ? q : 'med';
      renderer.setPixelRatio(Math.min(Q.pixelRatio, globalThis.devicePixelRatio || 1));
      const k = state.stage?.rig?.key;
      if (k) { k.shadow.mapSize.set(Q.shadow, Q.shadow); k.shadow.map?.dispose(); k.shadow.map = null; }
      if (Q.bloom) setupBloom(); else if (composer) { composer.dispose?.(); composer = null; }
      resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
      return quality;
    },

    /** Render a 3/4 bust portrait of a fighter to a PNG data URL (character select). */
    async portrait(id, size = 256) {
      const fv = await makeFighter(id, 0);
      const ps = new THREE.Scene(); ps.environment = scene.environment; ps.environmentIntensity = 0.6;
      ps.add(new THREE.HemisphereLight(0xffffff, 0x404050, 1.4));
      const key = new THREE.DirectionalLight(0xfff0dd, 2.4); key.position.set(2, 3, 4); ps.add(key);
      const rim = new THREE.DirectionalLight(0x9fc4ff, 1.6); rim.position.set(-3, 2, -3); ps.add(rim);
      ps.add(fv.group);
      fv.pose('idle', 0.25, 0, 1);
      fv.group.rotation.y = fv.group.rotation.y - 0.5;                 // more frontal than in-fight
      fv.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(fv.group);
      // Frame by the posed bounding box: a bust for upright fighters, the whole body for wide ones (quadrupeds, bosses).
      const sz = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
      const wide = Math.max(sz.x, sz.z) > sz.y * 0.75;
      const fy0 = wide ? box.min.y : box.max.y - sz.y * 0.62, fy1 = box.max.y;
      const half = Math.max((fy1 - fy0) / 2, (wide ? Math.max(sz.x, sz.z) : sz.x * 0.8) / 2) * 1.12;
      const pc = new THREE.PerspectiveCamera(26, 1, 0.05, 100);
      const cy = (fy0 + fy1) / 2, dist = half / Math.tan(13 * Math.PI / 180) + sz.z / 2;
      pc.position.set(ctr.x, cy + half * 0.08, ctr.z + dist); pc.lookAt(ctr.x, cy, ctr.z);
      const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace });
      const prevTarget = renderer.getRenderTarget();
      const bg = ps.background; ps.background = null;
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(ps, pc);
      const px = new Uint8Array(size * size * 4); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
      renderer.setRenderTarget(prevTarget); renderer.setClearColor(0x000000, 1);
      rt.dispose(); fv.dispose(); ps.background = bg;
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d'); const img = g.createImageData(size, size);
      for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
      g.putImageData(img, 0, 0);
      return c.toDataURL('image/png');
    },

    dispose() {
      for (const f of state.fighters) f.dispose();
      if (state.stage) disposeGroup(state.stage.group);
      fx.dispose(); disposeCaches(); composer?.dispose?.(); renderer.dispose();
    },
  };
  if (bloomReady) view.ready = bloomReady;
  return view;
}

function disposeGroup(g) {
  g.traverse((o) => {
    o.geometry?.dispose?.();
    for (const m of [].concat(o.material || [])) { if (m.map && m.map.isCanvasTexture) m.map.dispose(); }
  });
  g.removeFromParent();
}
