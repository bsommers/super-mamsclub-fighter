#!/usr/bin/env node
// Render preview PNGs of GLBs under this repo, optionally posed at a clip time (headless Chrome via tools/shot.mjs).
//   node tools/assets/preview.mjs assets/models/cujo.glb [...] [--clip idle] [--t 0.3] [--yaw 25] [--size 512x512] --outdir dir [--suffix _idle]
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const size = opt('size', '512x512'), yaw = opt('yaw', '25'), clip = opt('clip', ''), t = opt('t', '0'), outdir = opt('outdir', null), suffix = opt('suffix', '');
process.env.SCRATCH ??= path.join(process.env.CLAUDE_CODE_TMPDIR || process.env.TMPDIR || '/tmp', 'game-shot');
let fail = 0;
for (const f of args) {
  const rel = path.relative(here, path.resolve(f)).split(path.sep).join('/');
  const out = path.join(outdir || path.dirname(path.resolve(f)), path.basename(f, '.glb') + suffix + '.png');
  const url = `/tools/assets/preview-pose.html?src=${encodeURIComponent(rel)}&yaw=${yaw}${clip ? `&clip=${encodeURIComponent(clip)}&t=${t}` : ''}`;
  const r = spawnSync(process.execPath, [path.join(root, 'tools/shot.mjs'), '--url', url, '--out', out, '--size', size, '--wait-for', 'window.__ready === true', '--eval', 'window.__error || "ok"'], { encoding: 'utf8', cwd: root });
  const ok = r.status === 0 && /"eval": "ok"/.test(r.stdout); if (!ok) fail++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${out}${ok ? '' : ' ' + (r.stdout + r.stderr).slice(-300)}`);
}
process.exit(fail ? 1 : 0);
