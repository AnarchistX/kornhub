// The gardens: five chapters shipped with the game, and the daily gardens (loaded when first needed).
import raw from './levels.json';
import type { Fixed, Plant, Puzzle } from '../engine/garden';

type Packed = {
  id: string;
  n?: string;
  w: number;
  h: number;
  s: number[];
  l?: number;
  f?: [number, number][];
  p: (number | string)[][];
  a: [[number, number][], number[]];
  d?: number;
};

export function unpack(x: Packed): Puzzle {
  const fixed: Fixed[] = (x.f ?? []).map(([at, h]) => ({ at, kind: h > 0 ? 'ruin' : 'pond', h }));
  const plants: Plant[] = x.p.map((q) => {
    const at = q[0] as number;
    if (q[1] === 'm') return { at, moon: true };
    if (q[1] === 'c') return { at, count: q[2] as number };
    return { at, shade: q[1] as number };
  });
  return {
    id: x.id,
    name: x.n,
    w: x.w,
    h: x.h,
    stones: x.s,
    lanterns: x.l ?? 0,
    fixed,
    plants,
    solution: { stones: x.a[0].map(([at, h]) => ({ at, h })), lanterns: x.a[1] },
    diff: x.d,
  };
}

export interface Chapter {
  id: string;
  title: string;
  blurb: string;
  levels: Puzzle[];
}

export const CHAPTERS: Chapter[] = (raw as unknown as { id: string; title: string; blurb: string; levels: Packed[] }[]).map((c) => ({
  id: c.id,
  title: c.title,
  blurb: c.blurb,
  levels: c.levels.map(unpack),
}));

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** The palette (and musical key) for the daily garden: the one after the chapters'. */
export const DAILY_PALETTE = 6;

/** Days since the first daily garden, in the player's own calendar. */
export function dayIndex(d = new Date()): number {
  const start = Date.UTC(2026, 10, 29);
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 86400000);
}

let dailyCache: Packed[] | null = null;

export async function daily(index: number): Promise<Puzzle> {
  if (!dailyCache) dailyCache = ((await import('./daily.json')).default as unknown as { days: Packed[] }).days;
  const n = dailyCache.length;
  const i = ((index % n) + n) % n;
  const p = unpack(dailyCache[i]);
  return { ...p, id: `daily-${index}` };
}
