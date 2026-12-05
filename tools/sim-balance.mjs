#!/usr/bin/env node
// CPU-vs-CPU balance matrix for the fighter roster (ARCHITECTURE.md §4.6). tools/balance.mjs measures bot clear rates per level;
// this measures matchups: every fighter pair, both sides, N seeds, both CPUs at the same level.
//   node tools/sim-balance.mjs [--level 6] [--seeds 8] [--ids a,b,...] [--max-t 300] [--strict]
// Prints row-vs-column win % and each fighter's overall win %. Flags pairings beyond 75/25 (exit 1 with --strict).
import { createMatchFromSelection } from '../src/sim/game.js';
import { ROSTER_IDS } from '../src/data/roster.js';

const args = { level: 6, seeds: 8, ids: ROSTER_IDS, maxT: 300, strict: false, bar: 0.75 };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i], v = process.argv[i + 1];
  if (a === '--level') { args.level = Number(v); i++; } else if (a === '--seeds') { args.seeds = Number(v); i++; }
  else if (a === '--ids') { args.ids = v.split(','); i++; } else if (a === '--max-t') { args.maxT = Number(v); i++; }
  else if (a === '--strict') args.strict = true;
  else { console.error('sim-balance: unknown arg ' + a); process.exit(2); }
}
const DT = 1 / 60;
function play(p1, p2, seed) {
  const g = createMatchFromSelection({ seed, p1, p2, cpu: [args.level, args.level] });
  for (let i = 0, n = args.maxT / DT; i < n && !g.outcome; i++) g.update(DT, []);
  return g.outcome?.winner ?? null; // 0 | 1 | null (draw / unfinished)
}
const ids = args.ids, n = ids.length, W = ids.map(() => ids.map(() => 0)), G = ids.map(() => ids.map(() => 0));
for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
  for (let s = 1; s <= args.seeds; s++) {
    const swap = s % 2 === 0, w = swap ? play(ids[j], ids[i], s) : play(ids[i], ids[j], s);
    G[i][j]++; G[j][i]++;
    if (w === null) { W[i][j] += 0.5; W[j][i] += 0.5; continue; }
    const iWon = swap ? w === 1 : w === 0;
    if (iWon) W[i][j]++; else W[j][i]++;
  }
}
const short = (id) => id.slice(0, 7).padEnd(8);
console.log(`sim-balance: CPU level ${args.level} vs ${args.level}, ${args.seeds} seeds per pair (sides alternate); row win %`);
console.log(''.padEnd(9) + ids.map(short).join('') + 'overall');
let bad = [];
ids.forEach((a, i) => {
  let tw = 0, tg = 0;
  const cells = ids.map((b, j) => {
    if (i === j) return '   -    ';
    tw += W[i][j]; tg += G[i][j];
    const p = W[i][j] / G[i][j];
    if (p > args.bar && i < j || p < 1 - args.bar && i < j) bad.push(`${a} vs ${b} ${Math.round(p * 100)}/${Math.round((1 - p) * 100)}`);
    return `${String(Math.round(p * 100)).padStart(4)}%   `;
  });
  console.log(short(a) + ' ' + cells.join('') + `${Math.round((tw / tg) * 100)}%`);
});
console.log(bad.length ? `beyond ${Math.round(args.bar * 100)}/${Math.round((1 - args.bar) * 100)}: ${bad.length}\n  ${bad.join('\n  ')}` : `no pairing beyond ${Math.round(args.bar * 100)}/${Math.round((1 - args.bar) * 100)}`);
process.exitCode = args.strict && bad.length ? 1 : 0;
