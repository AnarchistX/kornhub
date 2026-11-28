import { VENUES } from '../src/content/venues';
import { simulate, styleOf, FURLONG, type RunnerIn } from '../src/engine/race';
import { newWorld } from '../src/engine/world';
import type { Horse, RaceSpec } from '../src/engine/types';
const world = newWorld(42);
const base = Object.values(world.horses)[30];
const dist = Number(process.argv[2] ?? 8);
const earlies = [0.9, 0.82, 0.65, 0.58, 0.45, 0.38, 0.25, 0.15, 0.85, 0.2];
const field: Horse[] = earlies.map((e, i) => ({ ...base, id: 'h' + i, name: 'H' + i, ab: { ...base.ab, cruise: 16.7, early: e, kick: 0.3 + 0.45 + (1 - e) * 0.47, stamina: 0.6, dist, consistency: 0.75, gate: 0.85 } }));
const inputs: RunnerIn[] = field.map((h, i) => ({ post: i + 1, horse: h, jockey: world.jockeys['calum-reid'], trainer: world.trainers['otis-granger'] }));
const run = simulate({ dist, surface: 'dirt', going: 'fast', venue: 'bellwater' } as RaceSpec, VENUES.bellwater, inputs, Number(process.argv[3] ?? 9001), { record: true });
console.log(field.map((h, i) => `#${i + 1}${styleOf(h.ab)[0]}`).join(' '));
const D = dist * FURLONG;
for (let mark = FURLONG; mark <= D + 1; mark += FURLONG) {
  const f = run.frames.find((fr) => Math.max(...fr.x) >= mark)!;
  const lead = Math.max(...f.x);
  console.log(`${(mark / FURLONG).toFixed(0)}f  ` + field.map((h, i) => `${styleOf(h.ab)[0]}${((lead - f.x[i]) / 2.45).toFixed(1).padStart(4)}L ${f.v[i].toFixed(1)} e${(f.e[i] * 100).toFixed(0)}% ln${f.lane[i].toFixed(1)}`).join(' | '));
}
console.log('result', run.runs.map((o) => `#${o.post}${styleOf(field[o.post - 1].ab)[0]} ${o.beaten.toFixed(1)}L E${o.energyLeft.toFixed(2)}`).join('  '));
