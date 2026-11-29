// npx tsx scripts/verify.ts [step] — every shipped garden: its answer works, and it is the only one
// (counting answers that leave stones in the basket, since a garden is finished the moment every
// plant is happy). Checks every `step`th daily (default 7; 1 for all).
import { CHAPTERS, unpack } from '../src/content';
import { solved } from '../src/engine/garden';
import { solve } from '../src/engine/solve';
import daily from '../src/content/daily.json';

let bad = 0;
const step = Number(process.argv[2] ?? 7);
for (const c of CHAPTERS)
  for (const l of c.levels) {
    const ok = solved(l, l.solution!);
    const r = solve(l, 3, 40_000_000, true);
    if (!ok || r.count !== 1 || !r.complete) {
      bad++;
      console.log('BAD', l.id, ok, r.count, r.complete);
    }
  }
const days = (daily as unknown as { days: Parameters<typeof unpack>[0][] }).days;
for (let i = 0; i < days.length; i += step) {
  const p = unpack(days[i]);
  const ok = solved(p, p.solution!);
  const r = solve(p, 3, 40_000_000, true);
  if (!ok || r.count !== 1 || !r.complete) {
    bad++;
    console.log('BAD daily', i, ok, r.count, r.complete);
  }
}
console.log(bad ? `${bad} problems` : `all ${CHAPTERS.reduce((a, c) => a + c.levels.length, 0)} chapter gardens and ${Math.ceil(days.length / step)} dailies checked: all sound`);
