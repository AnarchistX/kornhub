// Per running style: energy left, blocked seconds, width on turns, average finish and stretch-call position.
import { VENUES } from '../src/content/venues';
import { simulate, styleOf, type RunnerIn } from '../src/engine/race';
import { newWorld, rating } from '../src/engine/world';
import type { RaceSpec } from '../src/engine/types';
import { rng, shuffle } from '../src/engine/rng';
const world = newWorld(42);
const pool = Object.values(world.horses).filter((h) => rating(h) >= 16.55 && rating(h) < 16.85);
const r = rng(3);
const dist = Number(process.argv[2] ?? 8);
const acc: Record<string, { n: number; e: number; b: number; w: number; fin: number; str: number; first: number; wins: number }> = {};
for (let k = 0; k < 120; k++) {
  const field = shuffle(r, [...pool]).slice(0, 10);
  const inputs: RunnerIn[] = field.map((h, i) => ({ post: i + 1, horse: h, jockey: world.jockeys[h.jockey], trainer: world.trainers[h.trainer] }));
  const spec = { dist, surface: 'dirt', going: 'fast', venue: 'bellwater' } as RaceSpec;
  const run = simulate(spec, VENUES.bellwater, inputs, 500 + k, { dt: 1 / 20 });
  for (const o of run.runs) {
    const st = styleOf(field[o.post - 1].ab);
    const a = (acc[st] ??= { n: 0, e: 0, b: 0, w: 0, fin: 0, str: 0, first: 0, wins: 0 });
    a.n++;
    a.e += o.energyLeft;
    a.b += o.blocked;
    a.w += o.wide;
    a.fin += o.pos;
    a.str += o.calls[3];
    a.first += o.calls[1];
    if (o.pos === 1) a.wins++;
  }
}
for (const [st, a] of Object.entries(acc)) console.log(`${st.padEnd(6)} n${a.n} energyLeft ${(a.e / a.n).toFixed(3)} blocked ${(a.b / a.n).toFixed(2)}s wide ${(a.w / a.n).toFixed(2)} 1stcall ${(a.first / a.n).toFixed(1)} strcall ${(a.str / a.n).toFixed(1)} finish ${(a.fin / a.n).toFixed(1)} win% ${((a.wins * 100) / a.n).toFixed(0)}`);
