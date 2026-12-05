// Procedural SFX recipes (audio-kit voice format) for every §4.4 bus event, plus UI blips and announcer stingers
// (synth jingles, no voice samples). Pure data + mapping; played by src/audio/engine.js. Tested in test/ui/audio.test.mjs.
import { midiHz } from '../kits/audio-kit/index.js';

const lp = (f, q = 0.7) => ({ type: 'lp', f, q });
const hp = (f, q = 0.7) => ({ type: 'hp', f, q });
const bp = (f, q = 1) => ({ type: 'bp', f, q });

/** Punchy impact: noise crack + pitched thump; `w` = weight 0..1. */
function impact(v, w, bright = 1) {
  v({ src: 'noise', dur: 0.05 + w * 0.08, gain: 0.32 + w * 0.2, att: 0.001, f: 1, filters: [bp([3200 * bright, 900], 0.9)] });
  v({ src: 'sine', dur: 0.08 + w * 0.18, gain: 0.45 + w * 0.25, att: 0.002, f: [190 - w * 70, 45] });
  if (w > 0.4) v({ src: 'square', dur: 0.06 + w * 0.06, gain: 0.12, att: 0.001, f: [120, 60], filters: [lp(900)] });
}

export const SFX = {
  hitLight: (v) => impact(v, 0.1, 1.2),
  hitMedium: (v) => impact(v, 0.45),
  hitHeavy: (v) => { impact(v, 0.85, 0.8); v({ src: 'noise', t: 0.02, dur: 0.22, gain: 0.14, f: 1, filters: [lp([1800, 300])] }); },
  hitSuper: (v) => {
    impact(v, 1, 0.9);
    v({ src: 'saw', dur: 0.45, gain: 0.16, f: [880, 110], filters: [lp([5000, 400], 2)] });
    v({ src: 'triangle', t: 0.04, dur: 0.5, gain: 0.18, f: [midiHz(84), midiHz(91)] });
  },
  block: (v) => {
    v({ src: 'noise', dur: 0.05, gain: 0.3, att: 0.001, f: 1, filters: [bp(2400, 4)] });
    v({ src: 'square', dur: 0.07, gain: 0.1, att: 0.001, f: [1650, 1500], filters: [bp(1600, 6)] });
    v({ src: 'sine', dur: 0.06, gain: 0.2, f: [320, 200] });
  },
  whoosh: (v) => v({ src: 'noise', dur: 0.16, gain: 0.16, att: 0.03, f: 1, filters: [bp([500, 2600], 1.6)] }),
  whooshHeavy: (v) => v({ src: 'noise', dur: 0.26, gain: 0.2, att: 0.05, f: 1, filters: [bp([300, 1600], 1.4)] }),
  special: (v) => { v({ src: 'saw', dur: 0.2, gain: 0.1, f: [220, 660], filters: [lp(2400)] }); v({ src: 'noise', dur: 0.2, gain: 0.12, att: 0.04, f: 1, filters: [bp([700, 3000], 1.2)] }); },
  projectile: (v) => {
    v({ src: 'square', dur: 0.22, gain: 0.13, f: [900, 260], fm: { ratio: 1.5, depth: 200 }, filters: [lp(3000)] });
    v({ src: 'noise', dur: 0.12, gain: 0.1, f: 1, filters: [hp(2500)] });
  },
  superFlash: (v, { arp }) => {
    v({ src: 'saw', dur: 0.6, gain: 0.12, att: 0.2, f: [110, 440], filters: [lp([400, 4000], 3)] });
    arp(v, [72, 79, 84, 91], 0.06, { src: 'triangle', dur: 0.3, gain: 0.14, t0: 0.15 });
  },
  throw: (v) => { v({ src: 'noise', dur: 0.08, gain: 0.22, f: 1, filters: [lp(1200)] }); v({ src: 'sine', t: 0.12, dur: 0.3, gain: 0.55, f: [140, 38] }); v({ src: 'noise', t: 0.12, dur: 0.18, gain: 0.2, f: 1, filters: [lp([1500, 200])] }); },
  tech: (v) => { v({ src: 'square', dur: 0.05, gain: 0.12, f: 1400, filters: [bp(1400, 5)] }); v({ src: 'square', t: 0.05, dur: 0.07, gain: 0.12, f: 2100, filters: [bp(2100, 5)] }); },
  jump: (v) => v({ src: 'noise', dur: 0.08, gain: 0.08, att: 0.01, f: 1, filters: [bp([600, 1500], 1)] }),
  land: (v) => { v({ src: 'sine', dur: 0.1, gain: 0.25, f: [95, 45] }); v({ src: 'noise', dur: 0.05, gain: 0.07, f: 1, filters: [lp(600)] }); },
  knockdown: (v) => { v({ src: 'sine', dur: 0.32, gain: 0.6, f: [110, 32] }); v({ src: 'noise', dur: 0.25, gain: 0.22, f: 1, filters: [lp([2000, 200])] }); },
  dizzy: (v, { arp }) => arp(v, [88, 91, 88, 91, 88], 0.07, { src: 'triangle', dur: 0.1, gain: 0.1 }),
  ko: (v) => {
    v({ src: 'sine', dur: 1.2, gain: 0.7, f: [160, 28] });
    v({ src: 'noise', dur: 0.9, gain: 0.3, att: 0.002, f: 1, filters: [lp([4000, 150])] });
    v({ src: 'saw', t: 0.05, dur: 1.0, gain: 0.12, f: [330, 55], filters: [lp([3000, 300], 2)] });
  },
  // --- announcer stingers (original synth jingles) ---
  stingRound: (v, { arp }) => { arp(v, [60, 67, 72], 0.09, { src: 'square', dur: 0.16, gain: 0.12, lp: 2600 }); v({ src: 'triangle', t: 0.27, dur: 0.35, gain: 0.2, f: midiHz(48) }); },
  stingFight: (v) => {
    for (const m of [55, 62, 67, 74]) v({ src: 'saw', dur: 0.42, gain: 0.07, att: 0.004, f: midiHz(m), filters: [lp([5000, 900], 1.5)] });
    v({ src: 'noise', dur: 0.18, gain: 0.25, f: 1, filters: [bp([1500, 6000], 0.8)] });
    v({ src: 'sine', dur: 0.3, gain: 0.5, f: [130, 50] });
  },
  stingKO: (v, { arp }) => arp(v, [79, 74, 70, 67, 62], 0.08, { src: 'square', t0: 0.25, dur: 0.18, gain: 0.1, lp: 2200 }),
  stingTime: (v, { arp }) => arp(v, [76, 72, 69, 64], 0.11, { src: 'square', dur: 0.2, gain: 0.11, lp: 2000 }),
  stingWin: (v, { arp }) => { arp(v, [67, 71, 74, 79, 83], 0.07, { src: 'square', dur: 0.14, gain: 0.1, lp: 3000 }); v({ src: 'triangle', t: 0.35, dur: 0.6, gain: 0.18, f: midiHz(55) }); },
  stingLose: (v, { arp }) => arp(v, [67, 66, 63, 58], 0.16, { src: 'triangle', dur: 0.3, gain: 0.16 }),
  // --- UI ---
  uiMove: (v) => v({ src: 'square', dur: 0.04, gain: 0.07, f: 880, filters: [lp(3000)] }),
  uiSelect: (v, { arp }) => arp(v, [76, 83], 0.045, { src: 'square', dur: 0.08, gain: 0.09, lp: 3500 }),
  uiBack: (v) => v({ src: 'square', dur: 0.08, gain: 0.08, f: [660, 440], filters: [lp(2500)] }),
  uiLock: (v) => { v({ src: 'noise', dur: 0.06, gain: 0.2, f: 1, filters: [bp(1800, 1.2)] }); v({ src: 'sine', dur: 0.2, gain: 0.35, f: [220, 110] }); },
  uiTick: (v) => v({ src: 'square', dur: 0.05, gain: 0.08, f: 523, filters: [lp(2500)] }),
};

const HIT = { light: 'hitLight', medium: 'hitMedium', heavy: 'hitHeavy', super: 'hitSuper' };
/** Every §4.4 bus event type: the shell subscribes to these. */
export const EVENT_TYPES = Object.freeze(['roundStart', 'fight', 'hit', 'whiff', 'special', 'super', 'projectile', 'throw', 'tech', 'jump',
  'land', 'knockdown', 'dizzy', 'ko', 'timeUp', 'roundEnd', 'matchEnd']);

/**
 * Bus event -> [{ name, pan, pitch, gain }] (possibly empty). `pan` from the world x (-700..700 -> -0.6..0.6).
 * ctx.human = [bool, bool] picks the win/lose sting for matchEnd.
 */
export function eventSfx(type, p = {}, ctx = {}) {
  const pan = Number.isFinite(p.x) ? Math.max(-0.6, Math.min(0.6, p.x / 1100)) : 0;
  switch (type) {
    case 'roundStart': return [{ name: 'stingRound' }];
    case 'fight': return [{ name: 'stingFight' }];
    case 'hit': {
      if (p.blocked) return [{ name: 'block', pan }];
      const combo = Math.max(0, (p.combo ?? 1) - 1);
      return [{ name: HIT[p.strength] ?? 'hitMedium', pan, pitch: 1 + Math.min(combo, 8) * 0.025 }];
    }
    case 'whiff': return [{ name: /hp|hk|heavy/i.test(String(p.move ?? '')) ? 'whooshHeavy' : 'whoosh', gain: 0.8 }];
    case 'special': return [{ name: 'special' }];
    case 'super': return [{ name: 'superFlash' }];
    case 'projectile': return [{ name: 'projectile' }];
    case 'throw': return [{ name: 'throw' }];
    case 'tech': return [{ name: 'tech' }];
    case 'jump': return [{ name: 'jump', gain: 0.7 }];
    case 'land': return [{ name: 'land', gain: 0.7 }];
    case 'knockdown': return [{ name: 'knockdown' }];
    case 'dizzy': return [{ name: 'dizzy' }];
    case 'ko': return [{ name: 'ko' }, { name: 'stingKO' }];
    case 'timeUp': return [{ name: 'stingTime' }];
    case 'roundEnd': return [];
    case 'matchEnd': {
      const human = ctx.human ?? [true, false];
      if (p.winner == null) return [{ name: 'stingLose' }];
      const humanWon = human[p.winner] || (!human[0] && !human[1]);
      return [{ name: humanWon ? 'stingWin' : 'stingLose' }];
    }
    default: return [];
  }
}
