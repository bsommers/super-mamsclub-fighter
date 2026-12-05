import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTimer, hpFraction, createDrain, stepDrain, meterInfo, comboText, roundPips, hudName, announce, comboFromHit } from '../../src/ui/hud-format.js';

test('formatTimer: two digits, ceil, infinity sign for training', () => {
  assert.equal(formatTimer(99), '99'); assert.equal(formatTimer(7), '07'); assert.equal(formatTimer(0), '00');
  assert.equal(formatTimer(4.2), '05'); assert.equal(formatTimer(-3), '00');
  assert.equal(formatTimer(Infinity), '∞'); assert.equal(formatTimer(null), '∞');
});
test('hpFraction clamps', () => {
  assert.equal(hpFraction(500, 1000), 0.5); assert.equal(hpFraction(-5, 1000), 0); assert.equal(hpFraction(2000, 1000), 1); assert.equal(hpFraction(5, 0), 0);
});
test('delayed drain: red holds, then slides to the health; refill snaps', () => {
  const d = createDrain();
  stepDrain(d, 0.7, 1 / 60);
  assert.equal(d.shown, 0.7); assert.equal(d.red, 1);
  for (let i = 0; i < 20; i++) stepDrain(d, 0.7, 1 / 60); // within the hold window
  assert.equal(d.red, 1);
  for (let i = 0; i < 120; i++) stepDrain(d, 0.7, 1 / 60);
  assert.ok(Math.abs(d.red - 0.7) < 1e-9, 'red reached the health');
  stepDrain(d, 1, 1 / 60); // new round
  assert.equal(d.shown, 1); assert.equal(d.red, 1);
});
test('delayed drain: red never drops below the shown health and drains monotonically', () => {
  const d = createDrain(); let prev = 1;
  for (let f = 0; f < 200; f++) { stepDrain(d, f < 100 ? 1 - f * 0.005 : 0.5, 1 / 60); assert.ok(d.red >= d.shown); assert.ok(d.red <= prev + 1e-12); prev = d.red; }
});
test('meterInfo: level, frac, full flag', () => {
  assert.deepEqual(meterInfo(0), { level: 0, frac: 0, full: false });
  assert.deepEqual(meterInfo(500), { level: 0, frac: 0.5, full: false });
  assert.deepEqual(meterInfo(1000), { level: 1, frac: 1, full: true });
  assert.deepEqual(meterInfo(1500, 3000, 1000), { level: 1, frac: 0.5, full: false });
  assert.deepEqual(meterInfo(NaN), { level: 0, frac: 0, full: false });
});
test('combo text only from 2 hits; blocked hits make no combo', () => {
  assert.equal(comboText(1), ''); assert.equal(comboText(2), '2 HITS'); assert.equal(comboText(undefined), '');
  assert.deepEqual(comboFromHit({ attacker: 1, combo: 3 }), { side: 1, text: '3 HITS', n: 3 });
  assert.equal(comboFromHit({ attacker: 0, combo: 3, blocked: true }), null);
  assert.equal(comboFromHit({ attacker: 0, combo: 1 }), null);
});
test('roundPips', () => {
  assert.deepEqual(roundPips(1, 2), [true, false]); assert.deepEqual(roundPips(0, 3), [false, false, false]); assert.deepEqual(roundPips(0, 0), [false]);
});
test('hudName uppercases and trims at a word', () => {
  assert.equal(hudName('Ned the Pharmacist'), 'NED THE PHARMACIST');
  assert.equal(hudName('Perring Parkway Pete', 14), 'PERRING');
  assert.equal(hudName(undefined), '');
});
test('announcer lines are the §7 originals', () => {
  assert.equal(announce('roundStart', { round: 1 }).text, 'ROUND 1');
  assert.equal(announce('roundStart', { round: 3 }, { rounds: 2, wins: [1, 1] }).text, 'FINAL ROUND');
  assert.equal(announce('fight').text, 'GO!');
  assert.equal(announce('ko').text, 'K.O.');
  assert.equal(announce('timeUp').text, 'TIME!');
  assert.equal(announce('roundEnd', { winner: null }).text, 'DRAW');
  assert.equal(announce('roundEnd', { winner: 0, reason: 'ko' }, { hp: [1, 0] }).text, 'CLEAN SWEEP!');
  assert.equal(announce('roundEnd', { winner: 0, reason: 'ko' }, { hp: [0.4, 0] }), null);
  assert.equal(announce('matchEnd', { winner: 1 }, { names: ['Ned', 'Toilet Hat'] }).text, 'TOILET HAT WINS');
  assert.equal(announce('matchEnd', { winner: 0 }).text, 'PLAYER 1 WINS');
  assert.equal(announce('whiff'), null);
});
