// npx tsx scripts/calibrate.ts — runs many races to check the model: times, margins, style balance,
// how often the best horse wins.
import { VENUES } from '../src/content/venues';
import { simulate, styleOf, type RunnerIn } from '../src/engine/race';
import { newWorld, rating } from '../src/engine/world';
import type { Horse, RaceSpec } from '../src/engine/types';
import { rng, shuffle } from '../src/engine/rng';

const world = newWorld(42);
const all = Object.values(world.horses);
const r = rng(7);

function spec(dist: number, surface: 'dirt' | 'turf' = 'dirt', going: RaceSpec['going'] = 'fast'): RaceSpec {
  return { id: 't', season: 1, day: 0, num: 1, venue: 'bellwater', name: 'Test', cls: 'allowance', ages: '3+', fillies: false, dist, surface, going, weather: 'clear', purse: 0, points: [], entries: [], seed: 1, post: '1:00' };
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;

for (const [label, pool] of [
  ['claiming', all.filter((h) => rating(h) < 16.5)],
  ['allowance', all.filter((h) => rating(h) >= 16.55 && rating(h) < 16.85)],
  ['stakes', all.filter((h) => rating(h) >= 16.85)],
] as [string, Horse[]][]) {
  for (const dist of [6, 8, 10]) {
    const times: number[] = [];
    const margins: number[] = [];
    let photos = 0;
    let bestWins = 0;
    const styleWins: Record<string, number> = {};
    const N = 150;
    for (let k = 0; k < N; k++) {
      const field = shuffle(r, [...pool]).slice(0, 10);
      const inputs: RunnerIn[] = field.map((h, i) => ({ post: i + 1, horse: h, jockey: world.jockeys[h.jockey], trainer: world.trainers[h.trainer] }));
      const run = simulate(spec(dist), VENUES.bellwater, inputs, 1000 + k, { dt: 1 / 20 });
      times.push(run.runs[0].time);
      margins.push(run.runs[1].beaten);
      if (run.photo) photos++;
      const best = [...field].sort((a, b) => rating(b) - rating(a))[0];
      const winner = field[run.runs[0].post - 1];
      if (winner === best) bestWins++;
      const st = styleOf(winner.ab);
      styleWins[st] = (styleWins[st] ?? 0) + 1;
    }
    times.sort((a, b) => a - b);
    margins.sort((a, b) => a - b);
    console.log(
      `${label.padEnd(9)} ${dist}f  time med ${fmt(times[N >> 1])} (${fmt(times[0])}–${fmt(times[N - 1])})  margin med ${margins[N >> 1].toFixed(2)}L  photos ${((photos * 100) / N).toFixed(0)}%  top-rated wins ${((bestWins * 100) / N).toFixed(0)}%  styles ${Object.entries(styleWins)
        .map(([k, v]) => `${k} ${Math.round((v * 100) / N)}%`)
        .join(' ')}`,
    );
  }
}
