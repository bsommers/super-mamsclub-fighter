// The botplay contract (docs/BOTPLAY.md): 5 modules, a trivial level a lookahead bot clears >=80%, a novice that does not, and the
// smoke autostart convention. Runs in the factory template and in a scaffolded game (tools/botplay.mjs is found either way).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SRC = path.join(ROOT, 'src');
const imp = (f) => import(pathToFileURL(path.join(SRC, f)).href);

// In a game the tools sit in <game>/tools; in the factory template they live in <factory>/tools/web and expect a sibling src/.
function toolPath(name) {
  const game = path.join(ROOT, 'tools', name);
  if (fs.existsSync(game)) return game;
  const fac = path.join(ROOT, '..', '..', 'tools', 'web', name);
  if (!fs.existsSync(fac)) return null;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-'));
  process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
  fs.mkdirSync(path.join(tmp, 'tools'));
  fs.symlinkSync(SRC, path.join(tmp, 'src'), 'dir');
  fs.copyFileSync(fac, path.join(tmp, 'tools', name));
  return path.join(tmp, 'tools', name);
}
const run = (tool, ...a) => spawnSync(process.execPath, [tool, ...a], { encoding: 'utf8', cwd: ROOT, timeout: 120000 });

test('the 5 contract modules exist and export what botplay imports', async () => {
  for (const f of ['levels/load-node.js', 'sim/game.js', 'sim/autopilot.js', 'core/events.js', 'core/defs.js']) assert.ok(fs.existsSync(path.join(SRC, f)), f);
  assert.equal(typeof (await imp('levels/load-node.js')).loadLevel, 'function');
  assert.equal(typeof (await imp('sim/game.js')).createGame, 'function');
  assert.equal(typeof (await imp('sim/autopilot.js')).createBot, 'function');
  assert.equal(typeof (await imp('core/events.js')).createBus, 'function');
  assert.ok((await imp('core/defs.js')).DT > 0);
});

test('the browser DEFAULT_LEVEL is the first arcade level json', async () => {
  const { loadLevel, listLevels } = await imp('levels/load-node.js'), { DEFAULT_LEVEL } = await imp('sim/game.js');
  assert.deepEqual(JSON.parse(JSON.stringify(DEFAULT_LEVEL)), loadLevel(listLevels()[0]));
});

test('game is deterministic, cloneable and clone() does not touch the original', async () => {
  const { createGame } = await imp('sim/game.js'), { DT } = await imp('core/defs.js');
  const a = createGame({ seed: 7 }), b = createGame({ seed: 7 });
  for (let i = 0; i < 300; i++) { a.update(DT, { x: 1, y: 0, lp: i % 9 === 0 }); b.update(DT, { x: 1, y: 0, lp: i % 9 === 0 }); }
  assert.deepEqual(a.snapshot(), b.snapshot());
  const t0 = a.t, c = a.clone(); for (let i = 0; i < 60; i++) c.update(DT, { x: 1, y: 0 });
  assert.equal(a.t, t0); assert.ok(c.t > t0);
  assert.equal(typeof a.snapshot().player.x, 'number');
});

test('botplay.mjs passes on the first ladder level (exit 0) and balance.mjs prints a skill x seed table', { skip: !toolPath('botplay.mjs') }, async () => {
  const { listLevels } = await imp('levels/load-node.js'); const id = listLevels()[0];
  const r = run(toolPath('botplay.mjs'), '--level', id, '--seeds', '1,2,3,4,5');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /cleared \d+\/5/);
  const b = run(toolPath('balance.mjs'), '--level', id, '--skills', '0,1', '--seeds', '1,2');
  assert.equal(b.status, 0, b.stdout + b.stderr);
  assert.match(b.stdout, /skill 0\s+skill 1/);
});

test('botplay exits 1 below the 80% bar: a novice bot against the final boss', { skip: !toolPath('botplay.mjs') }, async () => {
  const { listLevels } = await imp('levels/load-node.js'); const ids = listLevels();
  const r = run(toolPath('botplay.mjs'), '--level', ids[ids.length - 1], '--seeds', '1,2,3,4,5', '--skill', '0', '--diff', 'insane');
  assert.equal(r.status, 1, r.stdout + r.stderr);
});

test('verify.mjs fails when botplay exits nonzero (no `|| true`)', () => {
  const v = fs.readFileSync(path.join(ROOT, 'scripts/verify.mjs'), 'utf8');
  assert.doesNotMatch(v, /botplay[^\n]*\|\|\s*true/);
  assert.match(v, /process\.exit\(b\.status\)/);
});

// The ?autostart=1 smoke convention is checked in the browser by tools/smoke_web.sh (main.js imports three.js, so not in node).
