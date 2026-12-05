// WebAudio playback: SFX (src/audio/sfx.js) and looping stage music (src/audio/music.js) with master / music / sfx volumes.
// The AudioContext is created lazily on the first user gesture (browsers block autoplay). Without WebAudio every call is a no-op.
import { describeSfx, scheduleVoices, renderSong } from '../kits/audio-kit/index.js';
import { SFX, eventSfx } from './sfx.js';
import { SONGS, trackFor } from './music.js';

/** Pure: settings -> gains {master, music, sfx}. */
export function mixGains(s = {}) {
  const c = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);
  const m = s.mute ? 0 : c(s.master, 0.8);
  return { master: m, music: c(s.music, 0.7) * 0.55, sfx: c(s.sfx, 1) };
}

export function createAudio({ getSettings = () => ({}) } = {}) {
  const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
  let ctx = null, master = null, musicBus = null, sfxBus = null;
  let current = null, wanted = null;
  const cache = new Map();
  const lastPlay = new Map();

  function ensure() {
    if (ctx || !AC) return ctx;
    try {
      ctx = new AC();
      master = ctx.createGain(); musicBus = ctx.createGain(); sfxBus = ctx.createGain();
      const comp = ctx.createDynamicsCompressor?.();
      musicBus.connect(master); sfxBus.connect(master);
      if (comp) { comp.threshold.value = -10; comp.ratio.value = 4; master.connect(comp); comp.connect(ctx.destination); } else master.connect(ctx.destination);
      apply();
      if (wanted) startMusic(wanted);
    } catch { ctx = null; }
    return ctx;
  }
  function apply() {
    if (!ctx) return;
    const g = mixGains(getSettings()), t = ctx.currentTime;
    master.gain.setTargetAtTime(g.master, t, 0.02); musicBus.gain.setTargetAtTime(g.music, t, 0.05); sfxBus.gain.setTargetAtTime(g.sfx, t, 0.02);
  }
  function play(name, { pan = 0, pitch = 1, gain = 1 } = {}) {
    if (!ctx || ctx.state !== 'running' || !Object.hasOwn(SFX, name)) return;
    const now = ctx.currentTime;
    if (now - (lastPlay.get(name) ?? -1) < 0.03) return; // same sound twice in one frame: once
    lastPlay.set(name, now);
    try { scheduleVoices(ctx, sfxBus, describeSfx(SFX, name, { pitch }), now + 0.005, { pan, gain }); } catch { /* ignore */ }
  }
  function buffer(id) {
    if (cache.has(id)) return cache.get(id);
    const sr = 22050, pcm = renderSong(SONGS[id], sr);
    const b = ctx.createBuffer(1, pcm.length, sr);
    b.getChannelData(0).set(pcm);
    cache.set(id, b);
    return b;
  }
  function startMusic(id) {
    if (!ctx) return;
    if (current?.id === id) return;
    stopMusic(0.4);
    const t = setTimeout(() => { // render off the input handler's critical path
      if (wanted !== id || !ctx) return;
      try {
        const src = ctx.createBufferSource(), g = ctx.createGain();
        src.buffer = buffer(id); src.loop = true;
        g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.6);
        src.connect(g); g.connect(musicBus); src.start();
        current = { id, src, g };
      } catch { /* ignore */ }
    }, 30);
    current = { id, pending: t };
  }
  function stopMusic(fade = 0.3) {
    if (!current) return;
    const c = current; current = null;
    if (c.pending) clearTimeout(c.pending);
    if (c.src && ctx) {
      try { c.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); c.src.stop(ctx.currentTime + fade + 0.05); } catch { /* ignore */ }
    }
  }

  return {
    /** Call from a user gesture (keydown / pointerdown / gamepad press). */
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume?.().catch?.(() => {}); },
    play,
    event(type, payload, info) { for (const s of eventSfx(type, payload, info)) play(s.name, s); },
    music(id) { wanted = id ? trackFor(id) : null; if (!wanted) stopMusic(); else if (ctx) startMusic(wanted); },
    stopMusic() { wanted = null; stopMusic(); },
    applySettings: apply,
    /** Duck the music (pause menu). */
    duck(on) { if (ctx && musicBus) musicBus.gain.setTargetAtTime(mixGains(getSettings()).music * (on ? 0.35 : 1), ctx.currentTime, 0.08); },
    get state() { return ctx?.state ?? 'none'; },
  };
}
