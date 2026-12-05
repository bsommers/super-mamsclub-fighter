#!/usr/bin/env node
// (Re)build the dedicated asset library ../super-mamsclub-fighter-assets from the sibling repos and the procedural specs, then
// sync the web copies + manifest into the game and attach previews and SOURCE.md notes to every library asset. Re-runnable.
//   node tools/assets/import-sources.mjs [--only id,id] [--no-preview]
// Needs game-factory (GAME_FACTORY, default ../game-factory) for `library.add` and the asset-library tools, ImageMagick and
// headless Chrome (previews). Full-quality GLBs go to the library; the game only gets the shrunk copies.
import fs from 'node:fs';
import os from 'node:os';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT, roster, sync } from './sync-from-library.mjs';
import { rigMap } from './lib/glb-rig-map.mjs';
import { splitGLB, joinGLB } from '../../src/lib/gltf-anim.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : undefined; };
const only = opt('only')?.split(','), noPreview = a.includes('--no-preview');
const R = roster(), LIB = path.resolve(ROOT, R.library), FACTORY = path.resolve(process.env.GAME_FACTORY || path.join(ROOT, '../game-factory'));
const STAGE = path.join(process.env.CLAUDE_CODE_TMPDIR || os.tmpdir(), 'smf-asset-stage'); fs.mkdirSync(STAGE, { recursive: true });
const run = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...o }); if (r.status !== 0) throw new Error(`${cmd} ${args.slice(0, 3).join(' ')}: ${(r.stderr || r.stdout).slice(-600)}`); return r.stdout; };

// library manifest: model assets, raised caps (Pete's source is 45 MB)
const libJson = path.join(LIB, 'library.json'), lj = JSON.parse(fs.readFileSync(libJson, 'utf8'));
Object.assign(lj, { assetTypes: ['model'], tags: ['super-mamsclub-fighter', 'fighter', 'character', '3d'], limits: { fileBytes: 64 * 1048576, libraryBytes: 1024 * 1048576 } });
fs.writeFileSync(libJson, JSON.stringify(lj, null, 2) + '\n');

const fighters = R.fighters.filter((f) => !only || only.includes(f.id));
const files = [];
for (const f of fighters) {
  const out = path.join(STAGE, `${f.id}.glb`), s = f.source;
  if (s.spec) run(process.execPath, ['--import', path.join(ROOT, 'tools/3d/three-node-loader.mjs'), path.join(here, 'lib/build-character-glb.mjs'), path.join(here, s.spec), out]);
  else if (s.merge) { // Meshy exports one clip per file: merge the files that share a rig
    run(path.join(FACTORY, 'bin/factory'), ['call', 'anim.merge', JSON.stringify({ project: STAGE, base: path.resolve(ROOT, s.merge.base), inputs: s.merge.inputs.map((p) => path.resolve(ROOT, p)), out: `${f.id}.glb`, overwrite: true }), '--json']);
  } else {
    const buf = fs.readFileSync(path.resolve(ROOT, s.path));
    if (s.rename) { const { json, bin } = splitGLB(new Uint8Array(buf)); s.rename.forEach((n, i) => { if (json.nodes[i]) json.nodes[i].name = n; if (json.nodes[i]?.mesh !== undefined) json.meshes[json.nodes[i].mesh].name = n; });
      fs.writeFileSync(out, joinGLB(json, bin)); } else fs.writeFileSync(out, buf);
    if (s.patch) { // post-process the source (e.g. replace an emblem); patch scripts take <in.glb> <out.glb>
      const tmp = out.replace(/\.glb$/, '.src.glb'); fs.renameSync(out, tmp); console.log(run(process.execPath, [path.join(here, s.patch), tmp, out]).trim()); fs.rmSync(tmp); }
  }
  const rm = rigMap(fs.readFileSync(out), { bones: f.bones, clips: f.clips, forward: f.forward });
  f._rig = rm;
  const spec = s.spec ? JSON.parse(fs.readFileSync(path.join(here, s.spec), 'utf8')) : null;
  const description = `${f.name}: ${spec?.description ? spec.description + '. ' : ''}${rm.rig === 'parts' ? 'Unskinned part model (pose by pivoting the part nodes)' : `${rm.rig} skinned rig`}, ${rm.height} m tall, faces ${rm.forward}${rm.clipNames.length ? `, clips ${rm.clipNames.join(', ')}` : ', no clips'}`;
  files.push({ path: out, id: R.prefix + f.id, type: 'model', name: f.name, description, tags: ['super-mamsclub-fighter', 'fighter', 'character', '3d', 'glb', `rig:${rm.rig}`, s.spec ? 'procedural' : 'imported'],
    source: s.spec ? `tools/assets/specs/${path.basename(s.spec)} via game-factory build-character-glb.mjs` : s.path.replace(/^\.\.\//, ''),
    licenseInfo: { spdx: 'CC0-1.0', status: 'needs-review', redistribute: true, commercialUse: true, evidence: [f.credit] } });
}
// only (re)add assets whose GLB bytes changed: keeps versions stable across re-runs (previews/notes are re-attached below anyway)
const sha = (p) => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const changed = files.filter((x) => { const cur = path.join(LIB, 'assets', x.id, path.basename(x.path)); return !fs.existsSync(cur) || sha(cur) !== sha(x.path); });
const add = changed.length ? JSON.parse(run(path.join(FACTORY, 'bin/factory'), ['call', 'library.add', JSON.stringify({ library: LIB, files: changed, update: true, author: 'bsommers', license: 'CC0-1.0' }), '--json']))
  : { ok: true, data: { added: [], updated: [], unchanged: files.map((x) => x.id) } };
if (!add.ok) throw new Error('library.add: ' + JSON.stringify(add.error));
console.log('library.add', JSON.stringify({ added: add.data.added, updated: add.data.updated, unchanged: add.data.unchanged }));

// web copies + manifest
const { problems } = sync({ only });

// previews (rendered from the web copies: same geometry, smaller textures) + SOURCE.md, then re-fingerprint and re-index
const fmt = await import(pathToFileURL(path.join(LIB, 'tools/library/format.mjs')).href);
const pdir = path.join(STAGE, 'previews'); fs.mkdirSync(pdir, { recursive: true });
for (const f of fighters) {
  const dir = path.join(LIB, 'assets', R.prefix + f.id), web = path.join(ROOT, 'assets/models', `${f.id}.glb`), extra = [];
  if (!noPreview) {
    const yaw0 = { '+Z': 0, '-Z': 180, '+X': -90, '-X': 90 }[f._rig.forward] ?? 0; // face the camera whatever the model's forward axis
    run(process.execPath, [path.join(here, 'preview.mjs'), web, '--yaw', String(yaw0 + 25), '--outdir', pdir]);
    fs.copyFileSync(path.join(pdir, `${f.id}.png`), path.join(dir, 'preview.png')); extra.push('preview.png');
    const clip = f._rig.clips.idle || f._rig.clips.walk || f._rig.clips.special || f._rig.clipNames[0];
    if (clip) { run(process.execPath, [path.join(here, 'preview.mjs'), web, '--yaw', String(yaw0 + 50), '--clip', clip, '--t', '0.35', '--outdir', pdir, '--suffix', '_pose']);
      fs.mkdirSync(path.join(dir, 'views'), { recursive: true }); fs.copyFileSync(path.join(pdir, `${f.id}_pose.png`), path.join(dir, 'views/pose.png')); extra.push('views/pose.png'); }
  } else for (const p of ['preview.png', 'views/pose.png']) if (fs.existsSync(path.join(dir, p))) extra.push(p);
  const r = f._rig, s = f.source;
  fs.writeFileSync(path.join(dir, 'SOURCE.md'), [`# ${f.name} (\`${f.id}\`)`, '',
    `- File: \`${f.id}.glb\` (full quality; the game ships a copy with textures shrunk to <= 1024 px)`,
    `- Source: ${s.spec ? `procedural, \`super-mamsclub-fighter/tools/assets/specs/${path.basename(s.spec)}\` built with \`game-factory/tools/web/3d/build-character-glb.mjs\`` : `\`${s.path.replace(/^\.\.\//, '')}\`${s.rename ? ' (part nodes renamed for posing; geometry unchanged)' : ''}${s.patch ? ` (patched by \`tools/assets/${s.patch}\`)` : ''}`}`,
    `- Credit: ${f.credit}`, ...(f.note ? [`- Note: ${f.note}`] : []),
    `- License: CC0-1.0 (library default, like the sibling libraries). \`licenseInfo.status\` is \`needs-review\` until the owner signs off with \`library.license-set ... confirm:true\`.`,
    `- Rig: ${r.rig}, ${r.joints.length} ${r.rig === 'parts' ? 'part nodes' : 'joints'}, height ${r.height} m, faces ${r.forward}`,
    `- Clips: ${r.clipNames.join(', ') || 'none'}`,
    `- Canonical bones: ${Object.entries(r.bones).map(([k, v]) => `${k}=${v ?? '-'}`).join(', ')}`, ''].join('\n'));
  extra.push('SOURCE.md');
  const descPath = path.join(dir, 'asset.json'), d = JSON.parse(fs.readFileSync(descPath, 'utf8'));
  // same as the library's fingerprint() but without its 16 MiB read cap (library.json raises the cap; Pete's source is 45 MB)
  const ff = [...new Set([`${f.id}.glb`, ...extra])].sort().map((p) => { const b = fs.readFileSync(path.join(dir, p)); return { path: p, sha256: createHash('sha256').update(b).digest('hex'), bytes: b.length }; });
  const hash = fmt.assetHash(ff);
  Object.assign(d, { files: ff, hash, contentId: hash, ...(extra.includes('preview.png') ? { preview: 'preview.png' } : {}) });
  fs.writeFileSync(descPath, JSON.stringify(d, null, 2) + '\n');
}
console.log(run(process.execPath, [path.join(LIB, 'tools/library/validate-cli.mjs'), 'index', LIB]).trim());
console.log(run(process.execPath, [path.join(LIB, 'tools/library/validate-cli.mjs'), 'validate', LIB]).trim());
if (problems.length) process.exitCode = 0;
