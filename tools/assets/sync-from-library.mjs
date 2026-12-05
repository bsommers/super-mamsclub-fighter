#!/usr/bin/env node
// Copy the fighters from the asset library (../super-mamsclub-fighter-assets) into the game as web-sized GLBs and regenerate
// assets/models/manifest.json (ARCHITECTURE.md §5). Re-runnable and deterministic: textures are shrunk to <= 1024 px with
// tools/3d/glb-shrink-textures.mjs (geometry, skins and clips are copied byte-for-byte); files without textures are copied as is.
// Bones/clips/forward/height come from tools/assets/lib/glb-rig-map.mjs plus the overrides in tools/assets/roster.json.
//   node tools/assets/sync-from-library.mjs [--library <dir>] [--only id,id] [--max 1024] [--manifest-only]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { rigMap, CANON, CLIP_KEYS } from './lib/glb-rig-map.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');
export const roster = () => JSON.parse(fs.readFileSync(path.join(here, 'roster.json'), 'utf8'));
export const MAX_BYTES = 6 * 1024 * 1024;

const glbJson = (buf) => JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'));

/** Manifest entry for one web GLB (bytes) + its roster row. */
export function manifestEntry(f, bytes) {
  const r = rigMap(bytes, { bones: f.bones, clips: f.clips, forward: f.forward, rig: f.rig });
  const bones = Object.fromEntries(CANON.map((k) => [k, r.bones[k] ?? null]));
  const clips = Object.fromEntries(CLIP_KEYS.map((k) => [k, r.clips[k] ?? null]));
  const e = { file: `assets/models/${f.id}.glb`, rig: r.rig, height: r.height, forward: r.forward, bones, clips, allClips: r.clipNames, tint: f.tint, source: f.credit };
  if (r.rig === 'parts') { // extra part nodes that move with a mapped part (prefix convention "<bone node>_*", or explicit lists)
    const nodes = (glbJson(Buffer.from(bytes)).nodes || []).map((n) => n.name).filter(Boolean), mapped = new Set(Object.values(bones).filter(Boolean)), attach = {};
    if (f.attachByPrefix) for (const [k, b] of Object.entries(bones)) { if (!b) continue; const kids = nodes.filter((n) => n !== b && n.startsWith(b + '_') && !mapped.has(n)); if (kids.length) attach[k] = kids; }
    Object.assign(attach, f.attach || {});
    if (Object.keys(attach).length) e.attach = attach;
  }
  return { entry: e, warnings: r.warnings };
}

export function sync({ library, only, max = 1024, manifestOnly = false, log = console.log } = {}) {
  const R = roster(), lib = path.resolve(ROOT, library || R.library), outDir = path.join(ROOT, 'assets/models');
  fs.mkdirSync(outDir, { recursive: true });
  const manPath = path.join(outDir, 'manifest.json');
  const manifest = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : {};
  const problems = [];
  for (const f of R.fighters) {
    if (only && !only.includes(f.id)) continue;
    const src = path.join(lib, 'assets', R.prefix + f.id, `${f.id}.glb`), dst = path.join(outDir, `${f.id}.glb`);
    if (!manifestOnly) {
      if (!fs.existsSync(src)) { problems.push(`${f.id}: missing in library (${src})`); continue; }
      const images = (glbJson(fs.readFileSync(src)).images || []).length;
      if (images) {
        const r = spawnSync(process.execPath, [path.join(ROOT, 'tools/3d/glb-shrink-textures.mjs'), src, dst, '--max', String(max)], { encoding: 'utf8' });
        if (r.status !== 0) { problems.push(`${f.id}: shrink failed ${r.stderr.slice(-300)}`); continue; }
      } else fs.copyFileSync(src, dst);
    }
    if (!fs.existsSync(dst)) { problems.push(`${f.id}: ${dst} missing`); continue; }
    const bytes = fs.readFileSync(dst), { entry, warnings } = manifestEntry(f, bytes);
    manifest[f.id] = entry;
    for (const w of warnings) problems.push(`${f.id}: ${w}`);
    if (bytes.length > MAX_BYTES) problems.push(`${f.id}: ${bytes.length} bytes > 6 MiB target`);
    log(`${f.id.padEnd(15)} ${(bytes.length / 1048576).toFixed(2).padStart(5)} MB  ${entry.rig.padEnd(7)} h=${entry.height} ${entry.forward}  clips=${entry.allClips.join(',') || '-'}`);
  }
  // roster order, stable output
  const ordered = {}; for (const f of R.fighters) if (manifest[f.id]) ordered[f.id] = manifest[f.id];
  fs.writeFileSync(manPath, JSON.stringify(ordered, null, 2) + '\n');
  for (const p of problems) log('warn ' + p);
  return { manifest: ordered, problems };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : undefined; };
  const { problems } = sync({ library: opt('library'), only: opt('only')?.split(','), max: Number(opt('max') || 1024), manifestOnly: a.includes('--manifest-only') });
  process.exit(problems.some((p) => /missing|failed/.test(p)) ? 1 : 0);
}
