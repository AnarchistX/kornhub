// npx tsx scripts/first-daily.ts — the very first daily garden is a gentle welcome, whatever the weekday.
import { readFileSync, writeFileSync } from 'node:fs';
import { generate } from '../src/engine/generate';
import { mix } from '../src/engine/rng';
import { solve } from '../src/engine/solve';
import { unpack } from '../src/content';

const path = new URL('../src/content/daily.json', import.meta.url);
const data = JSON.parse(readFileSync(path, 'utf8'));
let best = null as ReturnType<typeof generate>;
for (let k = 0; k < 12; k++) {
  const p = generate({ w: 6, h: 6, stones: [3, 2, 1], patterns: [0, 1, 2, 4, 3, 5, 6], maxSunShare: 0.4, minPlants: 4, maxPlants: 6 }, mix('daily-first', k));
  if (p && !p.loose && (!best || Math.abs((p.diff ?? 0) - 9) < Math.abs((best.diff ?? 0) - 9))) best = p;
}
if (!best) throw new Error('no first garden');
const pk = {
  id: 'd0',
  w: best.w,
  h: best.h,
  s: best.stones,
  l: best.lanterns || undefined,
  f: best.fixed.length ? best.fixed.map((f) => [f.at, f.kind === 'pond' ? 0 : f.h]) : undefined,
  p: best.plants.map((pl) => (pl.moon ? [pl.at, 'm'] : pl.count !== undefined ? [pl.at, 'c', pl.count] : [pl.at, pl.shade])),
  a: [best.solution!.stones.map((s) => [s.at, s.h]), best.solution!.lanterns],
  d: best.diff,
};
const check = solve(unpack(pk as never), 3, 40_000_000, true);
if (check.count !== 1) throw new Error('first garden not unique');
data.days[0] = pk;
writeFileSync(path, JSON.stringify(data));
console.log('first daily:', best.w + 'x' + best.h, best.stones, 'lanterns', best.lanterns, 'plants', best.plants.length, 'diff', best.diff);
