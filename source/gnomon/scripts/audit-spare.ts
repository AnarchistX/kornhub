// npx tsx scripts/audit-spare.ts [from] [to] — a garden is finished the moment every plant is happy,
// so its one answer must be the only layout that works even when stones or lanterns stay in the
// basket. Counted two independent ways: the solver's spare mode, and the plain solver (every piece
// placed) run on every smaller set of pieces, added up. Both must say exactly one.
import { CHAPTERS, unpack } from '../src/content';
import { spareStones, type Puzzle } from '../src/engine/garden';
import { solve } from '../src/engine/solve';
import daily from '../src/content/daily.json';

const days = (daily as unknown as { days: Parameters<typeof unpack>[0][] }).days;
const all: { label: string; p: Puzzle }[] = [];
for (const c of CHAPTERS) for (const l of c.levels) all.push({ label: `${l.id} ${l.name}`, p: l });
days.forEach((d, i) => all.push({ label: `daily ${i}`, p: unpack(d) }));
const from = Number(process.argv[2] ?? 0);
const to = Math.min(all.length, Number(process.argv[3] ?? all.length));

/** Every sub-multiset of the stones, with every lantern count up to the given one. */
function subsets(p: Puzzle): { stones: number[]; lanterns: number }[] {
  const hs = [...new Set(p.stones)];
  const n = hs.map((h) => p.stones.filter((x) => x === h).length);
  const out: { stones: number[]; lanterns: number }[] = [];
  const rec = (i: number, acc: number[]) => {
    if (i === hs.length) {
      for (let l = 0; l <= p.lanterns; l++) out.push({ stones: acc.slice(), lanterns: l });
      return;
    }
    for (let k = 0; k <= n[i]; k++) rec(i + 1, [...acc, ...Array(k).fill(hs[i])]);
  };
  rec(0, []);
  return out;
}

let bad = 0;
let spare = 0;
const t0 = Date.now();
for (let i = from; i < to; i++) {
  const { label, p } = all[i];
  if (spareStones(p)) spare++;
  const sp = solve(p, 3, 60_000_000, true);
  let total = 0;
  let complete = sp.complete;
  for (const sub of subsets(p)) {
    const r = solve({ ...p, stones: sub.stones, lanterns: sub.lanterns }, 3, 60_000_000);
    complete &&= r.complete;
    total += r.count;
  }
  if (sp.count !== 1 || total !== 1 || !complete) {
    bad++;
    console.log('BAD', label, `${p.w}x${p.h} stones [${p.stones}] lanterns ${p.lanterns}: spare mode ${sp.count}, by subsets ${total}${complete ? '' : ' (incomplete)'}`);
  }
}
console.log(`checked ${to - from} gardens (${from}..${to - 1}, ${spare} with a stone to spare) in ${((Date.now() - t0) / 1000).toFixed(0)}s: ${bad ? `${bad} problems` : 'each has exactly one answer'}`);
