#!/usr/bin/env node
// Validate assets/models/manifest.json against ARCHITECTURE.md §5: every roster id present, every file exists and parses as a
// GLB, rig/forward/height are sane, every referenced bone (and attach part) is a node in its file, every clip exists, size budget.
//   node tools/assets/check-manifest.mjs [--json]        exit 1 on any error
//   import { checkManifest } from '../../tools/assets/check-manifest.mjs'; const { ok, errors } = checkManifest();
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');
export const ROSTER_IDS = ['ned', 'pete', 'super-colby', 'lady-melanie', 'dumb-bunny', 'fatniss', 'toilet-hat', 'fencing-ferret', 'cujo', 'tripper-dipper', 'jesse', 'kujo'];
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'lUpperArm', 'lForearm', 'lHand', 'rUpperArm', 'rForearm', 'rHand', 'lThigh', 'lShin', 'lFoot', 'rThigh', 'rShin', 'rFoot', 'tail'];
export const CLIPS = ['idle', 'walk', 'run', 'win', 'special', 'intro'];
const RIGS = ['mixamo', 'rigify', 'skinned', 'parts'], FORWARD = ['+Z', '-Z', '+X', '-X'], MAX_BYTES = 6 * 1024 * 1024;

/** Parse the JSON chunk of a GLB (throws on a malformed file). */
export function readGLBJson(buf) {
  if (buf.length < 20 || buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB (bad magic)');
  if (buf.readUInt32LE(8) !== buf.length) throw new Error(`GLB length header ${buf.readUInt32LE(8)} != file size ${buf.length}`);
  const n = buf.readUInt32LE(12); if (buf.readUInt32LE(16) !== 0x4e4f534a) throw new Error('first chunk is not JSON');
  const json = JSON.parse(buf.subarray(20, 20 + n).toString('utf8'));
  const binOff = 20 + n; if (binOff < buf.length) { const bl = buf.readUInt32LE(binOff); for (const bv of json.bufferViews || []) if ((bv.byteOffset || 0) + bv.byteLength > bl) throw new Error('bufferView outside BIN chunk'); }
  return json;
}

export function checkManifest({ root = ROOT, manifestPath = 'assets/models/manifest.json', ids = ROSTER_IDS } = {}) {
  const errors = [], warnings = [], abs = path.resolve(root, manifestPath);
  let man; try { man = JSON.parse(fs.readFileSync(abs, 'utf8')); } catch (e) { return { ok: false, errors: [`manifest: ${e.message}`], warnings }; }
  for (const id of ids) if (!man[id]) errors.push(`${id}: missing from manifest`);
  for (const [id, e] of Object.entries(man)) {
    const err = (m) => errors.push(`${id}: ${m}`);
    if (e.file !== `assets/models/${id}.glb`) err(`file should be assets/models/${id}.glb, got ${e.file}`);
    if (!RIGS.includes(e.rig)) err(`rig ${e.rig} not one of ${RIGS.join('|')}`);
    if (!FORWARD.includes(e.forward)) err(`forward ${e.forward} not one of ${FORWARD.join('|')}`);
    if (!(e.height > 0)) err(`height ${e.height} not > 0`);
    if (!e.bones || typeof e.bones !== 'object') { err('bones map missing'); continue; }
    for (const k of BONES) if (!(k in e.bones) && k !== 'tail') err(`bones.${k} missing (use null)`);
    if (!e.clips || typeof e.clips !== 'object') { err('clips map missing'); continue; }
    const f = path.resolve(root, e.file || ''); if (!e.file || !fs.existsSync(f)) { err(`file not found: ${e.file}`); continue; }
    const buf = fs.readFileSync(f); let json; try { json = readGLBJson(buf); } catch (x) { err(`does not parse: ${x.message}`); continue; }
    if (buf.length > MAX_BYTES) err(`${buf.length} bytes > 6 MiB budget`);
    const nodes = new Set((json.nodes || []).map((n) => n.name)), anims = new Set((json.animations || []).map((a) => a.name));
    const joints = new Set((json.skins?.[0]?.joints || []).map((j) => json.nodes[j].name));
    if ((e.rig === 'parts') !== !json.skins?.length) err(`rig ${e.rig} but the file has ${json.skins?.length || 0} skins`);
    for (const [k, v] of Object.entries(e.bones)) {
      if (!BONES.includes(k)) err(`unknown bone key ${k}`);
      if (v === null) continue;
      if (!nodes.has(v)) err(`bones.${k} = "${v}" is not a node in the file`);
      else if (e.rig !== 'parts' && !joints.has(v)) err(`bones.${k} = "${v}" is not a skin joint`);
    }
    if (!e.bones.hips && !e.bones.chest) warnings.push(`${id}: neither hips nor chest mapped`);
    for (const [k, v] of Object.entries(e.attach || {})) for (const n of v) if (!nodes.has(n)) err(`attach.${k}: "${n}" is not a node`);
    for (const [k, v] of Object.entries(e.clips)) { if (!CLIPS.includes(k)) err(`unknown clip key ${k}`); if (v !== null && !anims.has(v)) err(`clips.${k} = "${v}" not in file`); }
    for (const c of e.allClips || []) if (!anims.has(c)) err(`allClips: "${c}" not in file`);
  }
  return { ok: errors.length === 0, errors, warnings, ids: Object.keys(man) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = checkManifest();
  if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else { for (const e of r.errors) console.log('FAIL ' + e); for (const w of r.warnings) console.log('warn ' + w); console.log(r.ok ? `ok   manifest: ${r.ids.length} fighters` : `${r.errors.length} errors`); }
  process.exit(r.ok ? 0 : 1);
}
