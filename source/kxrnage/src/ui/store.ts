// Saved in the browser: the night in progress (resume anywhere), settings, and what you've done.
import type { Run } from '../engine/run';

const KEY = 'kxrnage.v1';

/** Bump when the opening scene is rewritten, so everyone sees the new one once. */
export const INTRO_VERSION = 2;

export interface Settings {
  music: number;
  sfx: number;
  voice: boolean;
  fast: boolean;
  reduced: boolean;
}

export interface Save {
  v: 1;
  run: Run | null;
  settings: Settings;
  seenIntro: boolean;
  introV?: number; // which version of the opening you've seen (it was rewritten, so it plays again)
  seenTip?: boolean; // the old first-fight tip (no longer used)
  tips?: string[]; // Grandma's notes you've read
  lessonDone?: boolean; // Grandma's lesson, the first fight, finished or skipped
  nights: number; // first nights survived
  deaths: number;
  best: number | null; // fewest minutes to dawn
}

export const freshSave = (): Save => ({
  v: 1,
  run: null,
  settings: { music: 0.7, sfx: 0.8, voice: true, fast: false, reduced: false },
  seenIntro: false,
  nights: 0,
  deaths: 0,
  best: null,
});

export function load(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshSave();
    const s = JSON.parse(raw) as Partial<Save>;
    const f = freshSave();
    return { ...f, ...s, settings: { ...f.settings, ...(s.settings ?? {}) } };
  } catch {
    return freshSave();
  }
}

export function save(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode or full: the night just won't resume */
  }
}

export function wipe() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}
