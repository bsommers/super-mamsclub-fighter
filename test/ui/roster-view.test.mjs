import test from 'node:test';
import assert from 'node:assert/strict';
import { asList, byId, gridMove, silhouetteURL, arcadeMatch, randomPick } from '../../src/ui/roster-view.js';
import { loadProgress, recordClear, isSelectable, saveProgress, PROGRESS_KEY } from '../../src/ui/progress.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('asList accepts arrays and id-keyed objects', () => {
  assert.deepEqual(asList([{ id: 'a' }, null, { id: 'b' }]).map((e) => e.id), ['a', 'b']);
  assert.deepEqual(asList({ a: { name: 'A' }, b: { name: 'B' } }), [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]);
  assert.deepEqual(asList(undefined), []);
  assert.equal(byId(asList([{ id: 'x', n: 1 }]), 'x').n, 1);
});
test('gridMove wraps in a 6x2 grid of 12', () => {
  assert.equal(gridMove(0, 'left', 12), 5); assert.equal(gridMove(5, 'right', 12), 0);
  assert.equal(gridMove(0, 'down', 12), 6); assert.equal(gridMove(6, 'down', 12), 0); assert.equal(gridMove(2, 'up', 12), 8);
  assert.equal(gridMove(10, 'down', 11), 4); // ragged last row
  assert.equal(gridMove(4, 'down', 11), 10);
  assert.equal(gridMove(4, 'up', 11), 10);
  assert.equal(gridMove(0, 'up', 0), 0);
});
test('silhouette is an SVG data URL; locked hides the initials and escapes names', () => {
  const u = silhouetteURL({ id: 'ned', name: 'Ned the Pharmacist', color: '#c8102e' });
  assert.match(u, /^data:image\/svg\+xml/);
  assert.match(decodeURIComponent(u), />NT</);
  assert.match(decodeURIComponent(silhouetteURL({ id: 'kujo', name: 'Kujo' }, { locked: true })), />\?</);
  assert.doesNotMatch(decodeURIComponent(silhouetteURL({ id: 'x', name: '<b>ad', color: 'red;x' })), /<b>/);
});
test('arcadeMatch: player id as p1, difficulty shifts the CPU level within 1..8, marks the last match', () => {
  const L = [{ id: 'a1', p2: 'pete', stage: 's', cpuLevel: 2 }, { id: 'a2', p2: 'kujo', stage: 't', cpuLevel: 8 }];
  const m = arcadeMatch(L, 0, 'ned', { difficulty: 1 });
  assert.equal(m.p1, 'ned'); assert.equal(m.p2, 'pete'); assert.equal(m.cpuLevel, 1); assert.equal(m.last, false); assert.equal(m.total, 2);
  assert.equal(arcadeMatch(L, 1, 'ned', { difficulty: 8 }).cpuLevel, 8);
  assert.equal(arcadeMatch(L, 1, 'ned').last, true);
  assert.equal(arcadeMatch(L, 2, 'ned'), null);
});
test('randomPick', () => {
  assert.equal(randomPick(['a', 'b'], () => 0.99), 'b'); assert.equal(randomPick([], () => 0), null);
});
test('progress: boss unlock flag persists; ?unlock=1 bypass; corrupt storage is safe', () => {
  const s = mem();
  assert.deepEqual(loadProgress(s), { unlocked: false, cleared: [] });
  assert.equal(isSelectable({ id: 'kujo', unlock: 'boss' }, loadProgress(s)), false);
  assert.equal(isSelectable({ id: 'kujo', unlock: 'boss' }, { devUnlock: true }), true);
  assert.equal(isSelectable({ id: 'ned' }, {}), true);
  recordClear('ned', s); recordClear('ned', s);
  assert.deepEqual(loadProgress(s), { unlocked: true, cleared: ['ned'] });
  assert.equal(isSelectable({ id: 'kujo', unlock: 'boss' }, loadProgress(s)), true);
  s.setItem(PROGRESS_KEY, 'garbage');
  assert.deepEqual(loadProgress(s), { unlocked: false, cleared: [] });
  assert.equal(saveProgress({ unlocked: true, cleared: ['a', 'a'] }, s), true);
  assert.deepEqual(loadProgress(s).cleared, ['a']);
});
