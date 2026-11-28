import { VENUES } from '../src/content/venues';
import { simulate, styleOf, FURLONG, type RunnerIn } from '../src/engine/race';
import { newWorld, rating } from '../src/engine/world';
import type { RaceSpec } from '../src/engine/types';
import { rng, shuffle } from '../src/engine/rng';
const world = newWorld(42);
const pool = Object.values(world.horses).filter((h) => rating(h) >= 16.55 && rating(h) < 16.85);
const r = rng(Number(process.argv[3] ?? 5));
const dist = Number(process.argv[2] ?? 8);
const field = shuffle(r, [...pool]).slice(0, 8);
const inputs: RunnerIn[] = field.map((h, i) => ({ post: i + 1, horse: h, jockey: world.jockeys[h.jockey], trainer: world.trainers[h.trainer] }));
const spec = { dist, surface: 'dirt', going: 'fast', venue: 'bellwater' } as RaceSpec;
const run = simulate(spec, VENUES.bellwater, inputs, 77, { record: true });
for (const [i, h] of field.entries()) console.log(`#${i + 1} ${styleOf(h.ab).padEnd(6)} cruise ${h.ab.cruise.toFixed(2)} kick ${h.ab.kick.toFixed(2)} early ${h.ab.early.toFixed(2)} stam ${h.ab.stamina.toFixed(2)} dist ${h.ab.dist.toFixed(1)}`);
const D = dist * FURLONG;
for (let mark = FURLONG; mark <= D + 1; mark += FURLONG) {
  const f = run.frames.find((fr) => Math.max(...fr.x) >= mark)!;
  const lead = Math.max(...f.x);
  const row = field.map((_, i) => `#${i + 1} ${((lead - f.x[i]) / 2.45).toFixed(1).padStart(4)}L v${f.v[i].toFixed(2)} ln${f.lane[i].toFixed(1)}`);
  console.log(`${(mark / FURLONG).toFixed(0)}f t${f.t.toFixed(1)}  ${row.join(' | ')}`);
}
console.log('result', run.runs.map((o) => `#${o.post} (${o.beaten.toFixed(1)}L E${o.energyLeft.toFixed(2)})`).join(' '));
