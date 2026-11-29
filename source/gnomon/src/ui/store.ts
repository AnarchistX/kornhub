// Progress, saved in the browser: gardens finished (and how fast), the daily streak, settings, and
// any garden left half-made.
import type { Layout } from '../engine/garden';

const KEY = 'kxrnage.gnomon.v1';

export interface Settings {
  sound: boolean;
  music: boolean;
  volume: number;
  reduced: boolean;
}

export interface Saved {
  solved: Record<string, { time: number; hints: number; at: string }>;
  daily: Record<string, { time: number; hints: number }>; // by day index
  wip: Record<string, Layout>;
  settings: Settings;
  seenHelp: boolean;
}

const fresh = (): Saved => ({
  solved: {},
  daily: {},
  wip: {},
  settings: { sound: true, music: true, volume: 0.8, reduced: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches },
  seenHelp: false,
});

export function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = JSON.parse(raw) as Partial<Saved>;
    const f = fresh();
    return { ...f, ...s, settings: { ...f.settings, ...(s.settings ?? {}) }, solved: s.solved ?? {}, daily: s.daily ?? {}, wip: s.wip ?? {} };
  } catch {
    return fresh();
  }
}

export function save(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode or full: play on */
  }
}

/** Consecutive days solved, ending today (or yesterday, if today isn't done yet). */
export function streak(s: Saved, today: number): number {
  let d = s.daily[today] ? today : today - 1;
  let n = 0;
  while (s.daily[d]) {
    n++;
    d--;
  }
  return n;
}

export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
