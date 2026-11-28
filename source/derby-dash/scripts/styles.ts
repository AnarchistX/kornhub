// Equal horses, different styles: a fair model gives each style a fair share of wins.
import { VENUES } from '../src/content/venues';
import { simulate, styleOf, type RunnerIn } from '../src/engine/race';
import { newWorld } from '../src/engine/world';
import type { Horse, RaceSpec } from '../src/engine/types';
const world = newWorld(42);
const base = Object.values(world.horses)[30];
const dist = Number(process.argv[2] ?? 8);
const earlies = [0.9, 0.82, 0.65, 0.58, 0.45, 0.38, 0.25, 0.15, 0.85, 0.2];
const field: Horse[] = earlies.map((e, i) => ({ ...base, id: 'h' + i, name: 'H' + i, ab: { ...base.ab, cruise: 16.7, early: e, kick: 0.3 + 0.45 + (1 - e) * 0.47, stamina: 0.6, dist, consistency: 0.75, gate: 0.85 } }));
const wins: Record<string, number> = {};
const avg: Record<string, number[]> = {};
const N = 300;
for (let k = 0; k < N; k++) {
  const order = [...field].sort(() => Math.sin(k * 99 + field.indexOf(field[0])) - 0.5);
  const inputs: RunnerIn[] = order.map((h, i) => ({ post: i + 1, horse: h, jockey: world.jockeys['calum-reid'], trainer: world.trainers['otis-granger'] }));
  const run = simulate({ dist, surface: 'dirt', going: 'fast', venue: 'bellwater' } as RaceSpec, VENUES.bellwater, inputs, 9000 + k, { dt: 1 / 20 });
  const w = order[run.runs[0].post - 1];
  const st = styleOf(w.ab);
  wins[st] = (wins[st] ?? 0) + 1;
  for (const o of run.runs) (avg[styleOf(order[o.post - 1].ab)] ??= []).push(o.pos);
}
const counts: Record<string, number> = {};
for (const h of field) counts[styleOf(h.ab)] = (counts[styleOf(h.ab)] ?? 0) + 1;
for (const st of Object.keys(counts)) console.log(`${st.padEnd(6)} horses ${counts[st]}  wins ${(((wins[st] ?? 0) * 100) / N).toFixed(0)}% (fair ${((counts[st] * 100) / field.length).toFixed(0)}%)  avg finish ${(avg[st].reduce((a, b) => a + b, 0) / avg[st].length).toFixed(1)}`);
