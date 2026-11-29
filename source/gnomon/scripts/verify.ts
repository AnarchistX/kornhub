// npx tsx scripts/verify.ts — every shipped garden: its answer works, and it is the only one.
import { CHAPTERS, unpack } from '../src/content';
import { solved } from '../src/engine/garden';
import { solve } from '../src/engine/solve';
import daily from '../src/content/daily.json';

let bad = 0;
for (const c of CHAPTERS)
  for (const l of c.levels) {
    const ok = solved(l, l.solution!);
    const n = solve(l, 3).count;
    if (!ok || n !== 1) {
      bad++;
      console.log('BAD', l.id, ok, n);
    }
  }
const days = (daily as unknown as { days: Parameters<typeof unpack>[0][] }).days;
for (let i = 0; i < days.length; i += Number(process.argv[2] ?? 7)) {
  const p = unpack(days[i]);
  const ok = solved(p, p.solution!);
  const n = solve(p, 3, 40_000_000).count;
  if (!ok || n !== 1) {
    bad++;
    console.log('BAD daily', i, ok, n);
  }
}
console.log(bad ? `${bad} problems` : `all ${CHAPTERS.reduce((a, c) => a + c.levels.length, 0)} chapter gardens and ${Math.ceil(days.length / Number(process.argv[2] ?? 7))} dailies checked: all sound`);
