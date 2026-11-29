// npx tsx scripts/try.ts — generate sample gardens and print them.
import { generate, type Spec } from '../src/engine/generate';
import type { Puzzle } from '../src/engine/garden';
import { solve } from '../src/engine/solve';

const show = (p: Puzzle) => {
  const g: string[] = new Array(p.w * p.h).fill(' . ');
  for (const f of p.fixed) g[f.at] = f.kind === 'pond' ? ' ~ ' : ` R${f.h}`;
  for (const pl of p.plants) g[pl.at] = pl.moon ? ' m ' : pl.count !== undefined ? ` k${pl.count}` : ' ' + ['○○○', '●○○', '○●○', '●●○', '○○●', '●○●', '○●●', '●●●'][pl.shade!];
  for (const s of p.solution!.stones) g[s.at] = ` S${s.h}`;
  for (const l of p.solution!.lanterns) g[l] = ' L ';
  const rows: string[] = [];
  for (let y = 0; y < p.h; y++)
    rows.push(
      g
        .slice(y * p.w, y * p.w + p.w)
        .map((c) => c.padEnd(5))
        .join(''),
    );
  return rows.join('\n');
};

const specs: [string, Spec][] = [
  ['dawn', { w: 5, h: 5, stones: [2], patterns: [0, 1, 2, 4], maxSunShare: 0.5 }],
  ['dawn2', { w: 5, h: 5, stones: [3, 1], patterns: [0, 1, 2, 4], maxSunShare: 0.5 }],
  ['noon', { w: 6, h: 6, stones: [3, 2, 1], patterns: [0, 1, 2, 4, 3, 5, 6], maxSunShare: 0.4 }],
  ['long', { w: 6, h: 6, stones: [3, 3, 2, 1], ruins: 1, ponds: 1, patterns: [0, 1, 2, 3, 4, 5, 6, 7], maxSunShare: 0.4 }],
  ['lichen', { w: 6, h: 6, stones: [3, 2, 2, 1], patterns: [0, 1, 2, 3, 4, 5, 6, 7], lichen: 0.5, maxSunShare: 0.35 }],
  ['night', { w: 6, h: 6, stones: [3, 2, 1], lanterns: 2, patterns: [0, 1, 2, 3, 4, 5, 6, 7], maxSunShare: 0.4 }],
];
for (const [name, spec] of specs) {
  for (let s = 1; s <= 2; s++) {
    const t0 = Date.now();
    const p = generate(spec, s * 7919 + name.length);
    const ms = Date.now() - t0;
    if (!p) {
      console.log(`${name} #${s}: failed (${ms}ms)`);
      continue;
    }
    const re = solve(p, 3);
    console.log(`== ${name} #${s}: ${p.plants.length} plants, diff ${p.diff}, unique ${re.count === 1}, gen ${ms}ms`);
    console.log(show(p));
  }
}
