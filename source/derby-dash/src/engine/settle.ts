// After the wire: past-performance lines, Dash Figures, trip comments, purses, Derby points, form.
import { venueOf } from '../content/venues';
import { FURLONG, type RaceRun } from './race';
import { normal, rng, mix } from './rng';
import type { Finish, Going, PP, RaceSpec } from './types';
import type { World } from './world';

const GOING_PAR: Record<Going, number> = { fast: 1, good: 0.995, sloppy: 0.99, muddy: 0.985, firm: 1, soft: 0.982 };

/** Dash Figure: 100 is a good stakes performance at any distance; 10 points ≈ 1.25% of speed. */
export function dashFigure(spec: Pick<RaceSpec, 'dist' | 'surface' | 'going'>, time: number): number {
  const dd = spec.dist - 6;
  const pace = 1.022 - 0.018 * dd + 0.0012 * dd * dd;
  const vPar = 17.05 * pace * GOING_PAR[spec.going] * (spec.surface === 'turf' ? 1.004 : 1);
  const par = (spec.dist * FURLONG) / vPar;
  return Math.round(100 + ((par - time) / par) * 800);
}

export function tripComment(f: { pos: number; calls: number[]; beaten: number; blocked: number; wide: number; slow: boolean; stumble: boolean }, field: number, winBy: number): string {
  const [c0, c1, c2, cs] = f.calls;
  if (f.stumble) return 'Stumbled start';
  if (f.pos === 1) {
    if (c1 === 1 && c2 === 1) return winBy > 3 ? 'Wire to wire, easily' : 'Led throughout';
    if (cs >= 4) return 'Rallied wide, up late';
    if (winBy < 0.3) return 'Driving, just held';
    if (winBy > 4) return 'Drew off';
    return 'Took over, kept on';
  }
  if (f.slow) return 'Slow start';
  if (f.blocked > 1.2) return 'Blocked, steadied';
  if (c1 <= 2 && f.pos >= Math.max(4, field / 2)) return 'Pace, faded';
  if (c1 <= 2) return 'Chased pace, held';
  if (cs - f.pos >= 3) return 'Rallied';
  if (f.wide > 2.5) return 'Wide trip';
  if (f.beaten > 12) return 'Never a factor';
  if (f.pos <= 3) return 'Bid, missed';
  if (c0 >= field - 1 && f.pos < c0) return 'Passed tiring rivals';
  return 'Even trip';
}

const PURSE_SPLIT = [0.6, 0.2, 0.1, 0.05, 0.03, 0.02];

/** Apply an official race to the world. Returns the finishes, in order. */
export function settle(world: World, spec: RaceSpec, run: RaceRun, oddsByPost: Record<number, number>, absDay: number): Finish[] {
  const venue = venueOf(spec.venue);
  const field = spec.entries.length;
  const top3 = run.runs.slice(0, 3).map((o) => world.horses[spec.entries.find((e) => e.post === o.post)!.horse].name);
  const winBy = run.runs[1]?.beaten ?? 0;
  const slow = new Set(run.events.filter((e) => e.type === 'slow').map((e) => e.post));
  const stumble = new Set(run.events.filter((e) => e.type === 'stumble').map((e) => e.post));
  const r = rng(mix(spec.seed, 'settle'));
  const out: Finish[] = [];
  run.runs.forEach((o, k) => {
    const entry = spec.entries.find((e) => e.post === o.post)!;
    const h = world.horses[entry.horse];
    const fig = dashFigure(spec, o.time);
    const comment = k === 0 ? tripComment({ ...o, slow: slow.has(o.post), stumble: stumble.has(o.post) }, field, winBy) : tripComment({ ...o, slow: slow.has(o.post), stumble: stumble.has(o.post) }, field, 0);
    const pp: PP = {
      season: spec.season,
      day: spec.day,
      venue: venue.short,
      race: spec.name,
      cls: spec.cls,
      dist: spec.dist,
      surface: spec.surface,
      going: spec.going,
      post: o.post,
      field,
      finish: k + 1,
      beaten: Math.round(o.beaten * 4) / 4,
      calls: o.calls,
      fig,
      odds: oddsByPost[o.post] ?? 0,
      time: o.time,
      top3,
      comment,
      jockey: world.jockeys[entry.jockey]?.name ?? '',
    };
    h.history.push(pp);
    if (h.history.length > 14) h.history.splice(0, h.history.length - 14);
    h.earnings += Math.round(spec.purse * (PURSE_SPLIT[k] ?? 0));
    if (spec.points.length && k < spec.points.length) h.points += spec.points[k];
    h.lastDay = absDay;
    // form: a hard race takes something out of a horse; good trainers bring them back sharper
    const tr = world.trainers[h.trainer]?.skill ?? 0;
    h.fitness = Math.max(-1, Math.min(1, h.fitness * 0.8 - 0.06 + 0.05 * tr + normal(r, 0, 0.12)));
    out.push({ horse: h.id, post: o.post, pos: k + 1, time: o.time, beaten: pp.beaten, calls: o.calls, fig, comment });
  });
  return out;
}

/** Between race days: horses freshen up. */
export function restDay(world: World): void {
  for (const h of Object.values(world.horses)) {
    if (h.retired) continue;
    const tr = world.trainers[h.trainer]?.skill ?? 0;
    h.fitness = Math.max(-1, Math.min(1, h.fitness + 0.05 + 0.02 * tr));
  }
}
