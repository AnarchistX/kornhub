// Words and numbers for the program: ages, records, form, figures, race conditions.
import { CLASS_LABEL } from '../content/program';
import { venueOf } from '../content/venues';
import type { Going, Horse, PP, RaceSpec, Surface, Weather } from '../engine/types';
import { coatName, styleLabel, type World } from '../engine/world';

export const furlongs = (f: number) => {
  const whole = Math.floor(f);
  const half = f - whole >= 0.5;
  if (f === 8) return '1 mile';
  if (f === 9) return '1⅛ miles';
  if (f === 10) return '1¼ miles';
  if (f === 11) return '1⅜ miles';
  if (f === 12) return '1½ miles';
  if (f === 8.5) return '1¹⁄₁₆ miles';
  return `${whole}${half ? '½' : ''} furlongs`;
};

export const distShort = (f: number) => `${Math.floor(f)}${f % 1 >= 0.5 ? '½' : ''}f`;

export const GOING: Record<Going, string> = { fast: 'Fast', good: 'Good', sloppy: 'Sloppy', muddy: 'Muddy', firm: 'Firm', soft: 'Soft' };
export const WEATHER: Record<Weather, string> = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', fog: 'Fog' };
export const WEATHER_ICON: Record<Weather, string> = { clear: '☀', cloudy: '☁', rain: '☂', fog: '≋' };
export const SURFACE: Record<Surface, string> = { dirt: 'Dirt', turf: 'Turf' };

export const classLabel = (r: RaceSpec) => {
  const base = CLASS_LABEL[r.cls];
  if (r.cls === 'maiden') return `Maiden${r.ages === '3' ? ' · 3yo' : ''}`;
  if (r.cls === 'claiming' || r.cls === 'allowance') return `${base} · ${r.ages === '3' ? '3yo' : r.ages === '4+' ? '4yo+' : '3yo+'}${r.fillies ? ' fillies & mares' : ''}`;
  return base;
};

export const undercard = (r: RaceSpec) => r.cls === 'maiden' || r.cls === 'claiming' || r.cls === 'allowance';

export const raceTitle = (r: RaceSpec) => (undercard(r) ? `${CLASS_LABEL[r.cls]}${r.fillies ? ' · Fillies & Mares' : ''}` : r.name);

export const agesText = (r: RaceSpec) => `${r.ages === '3' ? '3yo' : r.ages === '4+' ? '4yo & up' : '3yo & up'}${r.fillies ? ' f&m' : ''}`;

export const grade = (r: RaceSpec) => (r.cls === 'g1' ? 'G1' : r.cls === 'g2' ? 'G2' : r.cls === 'g3' ? 'G3' : r.cls === 'stakes' ? 'Stakes' : null);

export const sexWord = (h: Horse) => h.sex;

export const describe = (h: Horse) => `${h.age}yo ${coatName(h.look)} ${h.sex}`;

export const personName = (w: World, kind: 'jockeys' | 'trainers', id: string) => w[kind][id]?.name ?? id;

/** The horse's last `n` finishes, most recent first. */
export const lastRuns = (h: Horse, n = 5): PP[] => h.history.slice(-n).reverse();

export function record(h: Horse, filter?: (p: PP) => boolean) {
  const ps = filter ? h.history.filter(filter) : h.history;
  return { starts: ps.length, wins: ps.filter((p) => p.finish === 1).length, seconds: ps.filter((p) => p.finish === 2).length, thirds: ps.filter((p) => p.finish === 3).length };
}

export const recordText = (r: ReturnType<typeof record>) => `${r.starts}: ${r.wins}-${r.seconds}-${r.thirds}`;

export const bestFig = (h: Horse) => (h.history.length ? Math.max(...h.history.map((p) => p.fig)) : null);
export const lastFig = (h: Horse) => (h.history.length ? h.history[h.history.length - 1].fig : null);

export const style = (h: Horse) => styleLabel(h.ab.early);

export const ppWhen = (p: PP) => (p.day < 0 ? `Prev.` : `S${p.season} D${p.day + 1}`);

export const ppVenue = (p: PP) => venueOf(p.venue).short;

export function marginShort(l: number): string {
  if (l < 0.05) return 'nose';
  if (l < 0.15) return 'head';
  if (l < 0.3) return 'neck';
  const whole = Math.floor(l);
  const frac = l - whole;
  const f = frac < 0.125 ? '' : frac < 0.375 ? '¼' : frac < 0.625 ? '½' : frac < 0.875 ? '¾' : '';
  const n = frac >= 0.875 ? whole + 1 : whole;
  return `${n || ''}${f}`.trim() || '¼';
}

export const raceTime = (t: number) => {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return m ? `${m}:${s.toFixed(2).padStart(5, '0')}` : `:${s.toFixed(2).padStart(5, '0')}`;
};

export const BET_LABEL = { win: 'Win', place: 'Place', show: 'Show', exacta: 'Exacta', trifecta: 'Trifecta' } as const;

export const BET_EXPLAIN = {
  win: 'Your horse has to finish first.',
  place: 'Your horse has to finish first or second. Pays less than a win.',
  show: 'Your horse has to finish in the top three. The safest bet, the smallest payout.',
  exacta: 'Pick the first two in exact order. Box them to cover either order.',
  trifecta: 'Pick the first three in exact order. Hard to hit, pays the most.',
} as const;
