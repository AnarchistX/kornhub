// Last season, simulated before you arrive, so every horse comes with form. The three-year-olds'
// starts become their juvenile season (no Derby races).
import { venueOf } from '../content/venues';
import { buildCard } from './cards';
import { runRace } from './odds';
import { suitability } from './race';
import { mix, normal, rng } from './rng';
import { settle } from './settle';
import { rating, type World } from './world';

const HISTORY_DAYS = 24;

/** Quick odds for history lines: a softmax on rating and suitability (no Monte Carlo). */
function quickOdds(world: World, specEntries: { horse: string; post: number }[], spec: Parameters<typeof suitability>[1], seed: number): Record<number, number> {
  const r = rng(seed);
  const score = specEntries.map((e) => {
    const h = world.horses[e.horse];
    return Math.exp(18 * (rating(h) * suitability(h, spec) - 16.6) + normal(r, 0, 0.35));
  });
  const tot = score.reduce((a, b) => a + b, 0);
  const out: Record<number, number> = {};
  specEntries.forEach((e, i) => {
    const p = score[i] / tot;
    out[e.post] = Math.max(0.4, Math.min(99, Math.round(((0.84 / p - 1) * 10)) / 10));
  });
  return out;
}

export function buildHistory(world: World): void {
  for (let d = 0; d < HISTORY_DAYS; d++) {
    const absDay = d - HISTORY_DAYS;
    const cardDay = d % 12;
    const specs = buildCard(world, 0, cardDay, absDay);
    for (const spec of specs) {
      if (spec.entries.length < 4) continue;
      // no classics last year: the crop were two-year-olds
      spec.points = [];
      if (spec.ages === '3') spec.name = spec.name.includes('Stakes') || spec.name.includes('Derby') || spec.name.includes('Mile') || spec.name.includes('Trial') || spec.name.includes('Classic') || spec.name.includes('Prince') || spec.name.includes('Bowl') || spec.name.includes('Oaks') || spec.name.includes('Hedgerow') ? `${venueOf(spec.venue).name} Juvenile` : spec.name;
      spec.season = 0;
      spec.seed = mix(world.seed, 'hist', d, spec.num);
      const run = runRace(world, spec, spec.seed, { dt: 1 / 10 });
      settle(world, spec, run, quickOdds(world, spec.entries, spec, spec.seed), absDay);
    }
  }
  const r = rng(mix(world.seed, 'preseason'));
  for (const h of Object.values(world.horses)) {
    h.points = 0;
    h.fitness = Math.max(-0.6, Math.min(0.8, normal(r, 0.1, 0.3)));
    for (const pp of h.history) pp.day -= HISTORY_DAYS; // shown as last season
  }
}
