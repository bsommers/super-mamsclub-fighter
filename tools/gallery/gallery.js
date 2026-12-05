// Pose gallery: tools/gallery/index.html?char=<id>&pose=<pose>&stage=<id>[&t=0.4][&face=1|-1][&char2=<id>][&mode=pose|fight]
//   [&angle=deg][&zoom=1][&quality=low|med|high][&label=0][&manifest=<url>]
// Loads one fighter (or two in mode=fight), plays the pose in a loop (or frozen at t), sets window.__ready once drawn.
import * as THREE from 'three';
import { createView } from '../../src/render/view.js';
import { POSE_NAMES, getPose } from '../../src/render/pose/library.js';

const q = new URLSearchParams(location.search);
const char = q.get('char') || 'ned', char2 = q.get('char2'), pose = q.get('pose') || 'idle', stage = q.get('stage') || 'pharmacy-counter';
const freeze = q.has('t') ? Number(q.get('t')) : null, face = Number(q.get('face') || 1), mode = q.get('mode') || 'pose';
const angle = Number(q.get('angle') || 0) * Math.PI / 180, zoom = Number(q.get('zoom') || 1), quality = q.get('quality') || 'med';
const hud = document.getElementById('hud');
const canvas = document.getElementById('c');
const view = createView(canvas, { manifest: q.get('manifest') || null, quality });
window.__gallery = { view, POSE_NAMES };
window.__ready = false;
const fit = () => view.resize(innerWidth, innerHeight); addEventListener('resize', fit); fit();

if (q.get('portrait')) {
  // Portrait check: render the character-select portrait and show it.
  const url = await view.portrait(char, Number(q.get('portrait')) > 16 ? Number(q.get('portrait')) : 256);
  document.body.style.background = '#1d2f5e'; canvas.style.display = 'none';
  const img = new Image(); img.src = url; img.style.cssText = 'width:100vmin;height:100vmin;display:block;margin:auto'; document.body.append(img);
  await img.decode(); window.__ready = true;
  throw new Error('portrait done');
}
try {
  await Promise.all([view.setStage(stage), view.loadFighters(mode === 'fight' ? [char, char2 || char] : [char])]);
} catch (e) { hud.textContent = 'load failed: ' + e.message; window.__error = String(e.message); throw e; }
if (view.ready) await view.ready;
const fv = view.fighters[0];
const info = fv.poser.kind === 'skinned' ? Object.entries(fv.poser.map).filter(([, v]) => !v).map(([k]) => k) : [];
if (q.get('label') !== '0') hud.innerHTML = `<b>${char}</b> &nbsp; pose <b>${pose}</b>${freeze != null ? ' @' + freeze : ''} &nbsp; rig ${fv.poser.kind}${info.length ? ' (no ' + info.join(', ') + ')' : ''}`;
window.__info = { char, pose, rig: fv.poser.kind, map: fv.poser.map, height: fv.height, forward: fv.poser.forward.toArray() };

let last = performance.now(), t = 0, frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  if (mode === 'fight') {
    const len = 30, af = freeze != null ? freeze * len : (t * 60) % len;
    const snap = { fighters: [
      { id: char, x: -90, y: 0, face: 1, anim: pose, animFrame: af, animLen: len, state: 'attack', vx: 0, flash: 99 },
      { id: char2 || char, x: 90, y: 0, face: -1, anim: q.get('pose2') || 'idle', animFrame: af, animLen: len, state: 'idle', vx: 0, flash: 99 },
    ], projectiles: [] };
    const events = [];
    if (q.get('demo')) {
      // FX demo: a projectile crossing, periodic hits of rising strength, a super at 2 s.
      const k = Math.floor(t / 0.45), prev = Math.floor((t - dt) / 0.45);
      const strengths = ['light', 'medium', 'heavy', 'super'];
      if (k !== prev) events.push({ type: 'hit', payload: { attacker: 0, defender: 1, x: 40, y: 120, damage: 50, blocked: k % 5 === 4, strength: strengths[k % 4], combo: k } });
      if (t > 2 && t - dt <= 2) events.push({ type: 'super', payload: { fighter: 0 } });
      snap.projectiles.push({ owner: 0, x: -60 + ((t * 300) % 400), y: 110, face: 1, kind: q.get('kind') || 'pill', age: t * 60 });
      snap.fighters[1].flash = (t % 0.45) * 60;
    }
    view.render(snap, events, dt);
  } else {
    const def = getPose(pose);
    const dur = def.loop ? def.period : 1.0;
    const t01 = freeze != null ? freeze : (t / dur) % 1;
    const air = def.air ? 0.6 : 0;
    fv.pose(pose, t01, dt, face, 0, air);
    view.stage?.update?.(dt, t);
    view.fx.update(dt, null, []);
    // Side-on camera framing the fighter (optionally orbited by `angle`).
    const h = fv.height, dist = (h * 1.25 / zoom) / Math.tan(15 * Math.PI / 180);
    const cy = h * 0.52 + air;
    view.camera.position.set(Math.sin(angle) * dist, cy + 0.25, Math.cos(angle) * dist);
    view.camera.lookAt(0, cy, 0);
    view.renderer.render(view.scene, view.camera);
  }
  if (++frames === 3) window.__ready = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
