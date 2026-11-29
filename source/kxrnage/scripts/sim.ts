// npx tsx scripts/sim.ts [fights] — a bot plays Kaz's starter deck against every encounter, to see
// how hard each one is and how long fights run. (A human who plans ahead does better than this
// bot, which only looks one play ahead.)
import { greedyTurn } from '../src/engine/ai';
import { endTurn, newFight } from '../src/engine/fight';
import type { Inst } from '../src/engine/types';
import { STARTER } from '../src/content/cards';
import { allFoes } from '../src/content/foes';

const N = Number(process.argv[2] ?? 200);
const extra = (process.argv[3] ?? '').split(',').filter(Boolean);
const deck: Inst[] = [...STARTER.kaz, ...extra].map((d, i) => ({ iid: i + 1, def: d }));

console.log(`foe`.padEnd(28), 'win%', ' turns', ' nerve lost', ' raised');
for (const fo of allFoes()) {
  let wins = 0;
  let turns = 0;
  let lost = 0;
  let killed = 0;
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const { f } = newFight({ seed: 1000 + i, hero: 'kaz', deck, nerve: 40, maxNerve: 40, cash: 25, keepsakes: [], foe: fo.id });
    let guard = 0;
    while (!f.over && guard++ < 60) {
      greedyTurn(f, 0);
      if (f.over) break;
      endTurn(f);
    }
    if (f.over === 'won') wins++;
    turns += f.r[0].turns;
    lost += 40 - Math.max(0, f.r[0].nerve);
    killed += f.killed.length;
  }
  console.log(
    fo.name.padEnd(28),
    String(Math.round((wins / N) * 100)).padStart(4),
    (turns / N).toFixed(1).padStart(6),
    (lost / N).toFixed(1).padStart(11),
    (killed / N).toFixed(1).padStart(7),
    `  ${((Date.now() - t0) / N).toFixed(0)}ms/fight`,
  );
}
