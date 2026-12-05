import test from 'node:test';
import assert from 'node:assert/strict';

// separateFighters (src/render/separate.js) is pure: it only calls coreSpan()/shift() on the views.
import { separateFighters } from '../../src/render/separate.js';

const fv = (lo, hi) => ({ lo, hi, coreSpan() { return [this.lo, this.hi]; }, shift(dx) { this.lo += dx; this.hi += dx; } });

test('overlapping bodies are pushed apart symmetrically', () => {
  const a = fv(-0.5, 0.3), b = fv(0.1, 0.9);
  const p = separateFighters([a, b], [{ x: -20, y: 0, state: 'attack', face: 1 }, { x: 20, y: 0, state: 'idle', face: -1 }]);
  assert.ok(p > 0); assert.ok(a.hi <= b.lo + 1e-9);
});
test('airborne and throws are left alone', () => {
  const a = fv(-0.5, 0.3), b = fv(0.1, 0.9);
  assert.equal(separateFighters([a, b], [{ x: -20, y: 100, state: 'air' }, { x: 20, y: 0, state: 'idle' }]), 0);
  assert.equal(separateFighters([a, b], [{ x: -20, y: 0, state: 'throw' }, { x: 20, y: 0, state: 'thrown' }]), 0);
});
