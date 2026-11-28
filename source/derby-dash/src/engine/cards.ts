// Race cards: who runs where. Features are drawn first (the stars go to the stakes), then the
// undercard; horses get at least a race day off between starts, except into the Derby.
import { BASE_PURSE, CLASS_LABEL, POST_TIMES, PROGRAM, type RacePlan } from '../content/program';
import { CALENDAR, venueOf } from '../content/venues';
import { chance, mix, rng, shuffle, type Rng } from './rng';
import { suitability } from './race';
import type { Going, Horse, RaceSpec, Weather } from './types';
import { female, isMaiden, rating, type World } from './world';

export interface DayConditions {
  weather: Weather;
  dirt: Going;
  turf: Going;
}

export function dayConditions(world: World, season: number, day: number): DayConditions {
  const v = venueOf(CALENDAR[day % CALENDAR.length]);
  const r = rng(mix(world.seed, season, day, 'weather'));
  const roll = r();
  const weather: Weather = roll < v.rain ? 'rain' : roll < v.rain + v.fog ? 'fog' : roll < v.rain + v.fog + v.cloud ? 'cloudy' : 'clear';
  const wet = weather === 'rain';
  return {
    weather,
    dirt: wet ? (chance(r, 0.55) ? 'sloppy' : 'muddy') : weather === 'cloudy' && chance(r, 0.2) ? 'good' : 'fast',
    turf: wet ? 'soft' : weather === 'cloudy' && chance(r, 0.35) ? 'good' : 'firm',
  };
}

/** Rating cut-offs for a group of horses: the share of the group at or above which counts as a class. */
function cut(hs: Horse[], topShare: number): number {
  const rs = hs.map(rating).sort((a, b) => b - a);
  return rs[Math.min(rs.length - 1, Math.max(0, Math.floor(rs.length * topShare) - 1))] ?? 0;
}

function fits(h: Horse, plan: RacePlan, groups: { older: Horse[]; crop: Horse[] }): number {
  const age3 = h.age === 3;
  if (plan.ages === '3' && !age3) return -1;
  if (plan.ages === '4+' && age3) return -1;
  if (plan.fillies && !female(h)) return -1;
  const rt = rating(h);
  const pool = age3 ? groups.crop : groups.older;
  switch (plan.cls) {
    case 'maiden':
      return isMaiden(h) ? 1 : -1;
    case 'claiming':
      return !age3 && rt <= cut(pool, 0.5) ? 1 : age3 && rt <= cut(pool, 0.6) && !isMaiden(h) ? 0.6 : -1;
    case 'allowance':
      return rt <= cut(pool, 0.18) && rt >= cut(pool, 0.85) && !isMaiden(h) ? 1 : -1;
    case 'stakes':
      return rt >= cut(pool, 0.4) ? 1 : -1;
    case 'g3':
      return rt >= cut(pool, 0.32) ? 1 : -1;
    case 'g2':
      return rt >= cut(pool, 0.26) ? 1 : -1;
    case 'g1':
      return rt >= cut(pool, 0.2) ? 1 : -1;
  }
}

const daysOff = (h: Horse, absDay: number) => absDay - h.lastDay;

/** Close enough to the class to fill a short field: one level either side, same age and sex rules. */
function near(h: Horse, plan: RacePlan, groups: { older: Horse[]; crop: Horse[] }): number {
  const age3 = h.age === 3;
  if (plan.ages === '3' && !age3) return -1;
  if (plan.ages === '4+' && age3) return -1;
  if (plan.fillies && !female(h)) return -1;
  if (plan.cls === 'maiden') return -1;
  const pool = age3 ? groups.crop : groups.older;
  const rt = rating(h);
  const lo: Record<string, number> = { claiming: 0.75, allowance: 0.95, stakes: 0.6, g3: 0.5, g2: 0.45, g1: 0.4 };
  const hi: Record<string, number> = { claiming: 0.3, allowance: 0.08, stakes: 0, g3: 0, g2: 0, g1: 0 };
  return rt >= cut(pool, lo[plan.cls]) && rt <= cut(pool, Math.max(0.001, hi[plan.cls])) + (hi[plan.cls] === 0 ? 99 : 0) ? 0.5 : -1;
}

/** The six races for a race day. `absDay` counts race days across seasons (used for rest). */
export function buildCard(world: World, season: number, day: number, absDay: number): RaceSpec[] {
  const venue = venueOf(CALENDAR[day % CALENDAR.length]);
  const plans = PROGRAM[day % PROGRAM.length];
  const cond = dayConditions(world, season, day);
  const r = rng(mix(world.seed, season, day, 'card'));
  const live = Object.values(world.horses).filter((h) => !h.retired);
  const groups = { older: live.filter((h) => h.age > 3), crop: live.filter((h) => h.age === 3) };
  const used = new Set<string>();
  const specs: RaceSpec[] = new Array(plans.length);

  // stakes first, then the undercard
  const order = plans.map((_, i) => i).sort((a, b) => (b >= 4 ? 10 + b : b) - (a >= 4 ? 10 + a : a));
  for (const i of order) {
    const plan = plans[i];
    const surface = venue.surfaces.includes(plan.surface) ? plan.surface : venue.surfaces[0];
    const going = surface === 'turf' ? cond.turf : cond.dirt;
    const isDerby = plan.field === 14;
    const want = plan.field ?? (plan.cls === 'maiden' || plan.cls === 'claiming' ? 8 + Math.floor(r() * 4) : 8 + Math.floor(r() * 5));
    let field: Horse[];
    if (isDerby) {
      field = groups.crop
        .filter((h) => !used.has(h.id))
        .sort((a, b) => b.points - a.points || rating(b) - rating(a))
        .slice(0, 14);
    } else {
      // the right class and a day's rest; if that leaves a short field, relax both a little
      let pool = live.filter((h) => !used.has(h.id) && daysOff(h, absDay) >= 2).map((h) => ({ h, f: fits(h, plan, groups) })).filter((c) => c.f > 0);
      if (pool.length < 7) {
        const extra = live
          .filter((h) => !used.has(h.id) && daysOff(h, absDay) >= 1 && !pool.some((c) => c.h === h))
          .map((h) => ({ h, f: fits(h, plan, groups) > 0 ? 0.8 : near(h, plan, groups) }))
          .filter((c) => c.f > 0);
        pool = pool.concat(extra);
      }
      const cands = pool
        .map((c) => {
          const s = suitability(c.h, { surface, going, dist: plan.dist });
          const rest = Math.min(4, daysOff(c.h, absDay)) / 4;
          // star three-year-olds point at the preps; everyone likes their best trip
          const target = plan.points && c.h.age === 3 ? 0.6 * (rating(c.h) - 16.5) : 0;
          return { h: c.h, score: c.f + 40 * (s - 1) + 0.6 * rest + target + r() * 0.9 };
        })
        .sort((a, b) => b.score - a.score);
      field = cands.slice(0, want).map((c) => c.h);
    }
    for (const h of field) used.add(h.id);
    const posts = shuffle(r, field.map((_, k) => k + 1));
    // jockeys ride one horse per race: the better horse keeps the rider
    const taken = new Set<string>();
    const byRating = [...field].sort((a, b) => rating(b) - rating(a));
    const jockeyFor = new Map<string, string>();
    for (const h of byRating) {
      let j = h.jockey;
      if (taken.has(j)) j = Object.keys(world.jockeys).find((id) => !taken.has(id)) ?? j;
      taken.add(j);
      jockeyFor.set(h.id, j);
    }
    const label = plan.name ?? `${plan.fillies ? 'Fillies & Mares ' : ''}${CLASS_LABEL[plan.cls]}`;
    const purse = Math.round(((plan.purse ?? BASE_PURSE[plan.cls]) * (1 + 0.06 * day)) / 1000) * 1000;
    specs[i] = {
      id: `${season}-${day}-${i + 1}`,
      season,
      day,
      num: i + 1,
      venue: venue.id,
      name: label,
      cls: plan.cls,
      ages: plan.ages,
      fillies: !!plan.fillies,
      dist: plan.dist,
      surface,
      going,
      weather: cond.weather,
      purse,
      points: plan.points ?? [],
      entries: field
        .map((h, k) => ({ horse: h.id, post: posts[k], jockey: jockeyFor.get(h.id)!, ml: 0 }))
        .sort((a, b) => a.post - b.post),
      seed: mix(world.seed, season, day, i, 'race'),
      post: POST_TIMES[venue.tod][i],
    };
  }
  return specs;
}

export const CLASS_NAME = CLASS_LABEL;
export type { Rng };
