import test from 'node:test';
import assert from 'node:assert/strict';
import { SFX, EVENT_TYPES, eventSfx } from '../../src/audio/sfx.js';
import { SONGS, STAGE_TRACKS, trackFor } from '../../src/audio/music.js';
import { mixGains } from '../../src/audio/engine.js';
import { describeSfx, describeSong, renderVoices, pcmStats } from '../../src/kits/audio-kit/index.js';

test('§4.4 event list is complete', () => {
  assert.deepEqual([...EVENT_TYPES].sort(), ['dizzy', 'fight', 'hit', 'jump', 'knockdown', 'ko', 'land', 'matchEnd', 'projectile', 'roundEnd', 'roundStart', 'special', 'super', 'tech', 'throw', 'timeUp', 'whiff'].sort());
});
test('every event maps only to existing, audible recipes', () => {
  const payloads = { hit: [{ strength: 'light' }, { strength: 'medium' }, { strength: 'heavy' }, { strength: 'super' }, { blocked: true }, { strength: 'heavy', combo: 5, x: 600 }], matchEnd: [{ winner: 0 }, { winner: 1 }, { winner: null }] };
  for (const t of EVENT_TYPES) for (const p of payloads[t] ?? [{}]) for (const s of eventSfx(t, p)) {
    assert.ok(Object.hasOwn(SFX, s.name), `${t} -> ${s.name}`);
    const st = pcmStats(renderVoices(describeSfx(SFX, s.name, { pitch: s.pitch ?? 1 }), 22050));
    assert.ok(st.peak > 0.01, `${s.name} is audible`);
  }
});
test('hits by strength use distinct sounds, block its own, combos pitch up, pan follows x', () => {
  const names = ['light', 'medium', 'heavy', 'super'].map((strength) => eventSfx('hit', { strength })[0].name);
  assert.equal(new Set(names).size, 4);
  assert.equal(eventSfx('hit', { strength: 'heavy', blocked: true })[0].name, 'block');
  assert.ok(eventSfx('hit', { strength: 'light', combo: 4 })[0].pitch > 1);
  assert.ok(eventSfx('hit', { strength: 'light', x: 700 })[0].pan > 0);
  assert.ok(eventSfx('hit', { strength: 'light', x: -700 })[0].pan < 0);
});
test('matchEnd sting depends on which side is human', () => {
  assert.equal(eventSfx('matchEnd', { winner: 1 }, { human: [true, false] })[0].name, 'stingLose');
  assert.equal(eventSfx('matchEnd', { winner: 1 }, { human: [false, true] })[0].name, 'stingWin');
  assert.equal(eventSfx('matchEnd', { winner: 0 }, { human: [false, false] })[0].name, 'stingWin');
});
test('one loop per §4.7 stage id plus title/select; every bar is valid', () => {
  assert.deepEqual([...STAGE_TRACKS].sort(), ['christmas-trees', 'food-court', 'loading-docks', 'pharmacy-counter', 'rafters-rooftop', 'tire-shop']);
  for (const id of [...STAGE_TRACKS, 'title', 'select']) {
    const d = describeSong(SONGS[id]);
    assert.ok(d.loop && d.length > 4 && d.length < 30, `${id} length ${d.length}`);
    assert.ok(d.events.length > 20, id);
  }
  assert.equal(trackFor('nope'), 'pharmacy-counter'); assert.equal(trackFor('title'), 'title');
});
test('mixGains: mute and clamping', () => {
  assert.equal(mixGains({ mute: true, master: 1 }).master, 0);
  assert.equal(mixGains({ master: 2 }).master, 1);
  assert.equal(mixGains({}).sfx, 1);
  assert.ok(mixGains({ music: 1 }).music < 1);
});
