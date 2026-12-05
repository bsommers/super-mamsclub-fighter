// docs/FRAME-DATA.md is generated from the roster; fail when it is stale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
test('docs/FRAME-DATA.md matches tools/frame-data.mjs output', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('../../tools/frame-data.mjs', import.meta.url)), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr + r.stdout);
});
