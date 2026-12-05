// Arcade ladder (ARCHITECTURE.md §4.5, §4.7): 8 regular opponents, then the sub-boss Jesse, then the final boss Kujo.
// LADDER is Ned's run (the story mode, and what src/levels/*.json mirror so botplay proves every match is winnable).
// ladderFor(p1) builds the run for any chosen fighter: the regulars in ORDER minus yourself, first eight, then the bosses.
import { ROSTER } from './roster.js';

const ORDER = ['pete', 'fencing-ferret', 'dumb-bunny', 'lady-melanie', 'super-colby', 'tripper-dipper', 'toilet-hat', 'fatniss', 'cujo', 'ned'];
const CPU_LEVELS = [2, 2, 3, 4, 4, 5, 6, 6, 7, 8]; // by ladder position (1-based stage k uses CPU_LEVELS[k-1])

export function ladderFor(p1 = 'ned') {
  let regs = ORDER.filter((id) => id !== p1);
  if (regs.length > 8) regs = [...regs.slice(0, 7), regs[regs.length - 1]]; // keep the closing regular (Cujo before his twin)
  const opps = [...regs.slice(0, 8), 'jesse', 'kujo']; // a boss picked as P1 meets its own mirror: fine for an unlock
  return opps.map((p2, i) => ({
    id: `arcade-${String(i + 1).padStart(2, '0')}-${p2}`, title: `Match ${i + 1}: ${ROSTER[p2].name}`,
    p1, p2, stage: ROSTER[p2].home, cpuLevel: CPU_LEVELS[i], rounds: 2, roundTime: 99, ...(ROSTER[p2].unlock ? { boss: true } : {}),
  }));
}
export const LADDER = Object.freeze(ladderFor('ned').map((e) => Object.freeze(e)));
