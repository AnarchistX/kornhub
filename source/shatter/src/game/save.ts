// Progress and settings in localStorage. Everything still works if storage is unavailable.
import type { Charms, CharmId } from '../engine/charms';
import { baseMarbles } from '../engine/chapels';

export interface WindowRecord {
  clean: boolean;
  best: number;
}

export interface SaveData {
  v: 1;
  chapel: number;
  window: number;
  /** Marbles and charms at the start of the current window. */
  marbles: number;
  charms: Charms;
  /** A charm is owed before the current window starts; the offer is kept so a reload doesn't reroll it. */
  pick: boolean;
  offer: CharmId[] | null;
  glitter: number;
  gallery: Record<string, WindowRecord>;
  style: string;
  tips: string[];
  stats: { windows: number; clean: number; bestCombo: number; breaks: number; volleys: number };
  started: boolean;
}

export interface Settings {
  music: number;
  sfx: number;
  reduced: boolean;
}

const SAVE = 'kxrnage.shatter.v1';
const SETTINGS = 'kxrnage.shatter.settings.v1';

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private mode */
  }
}

export function freshSave(): SaveData {
  return {
    v: 1,
    chapel: 0,
    window: 0,
    marbles: baseMarbles(0),
    charms: {},
    // the very first window starts straight away; the first charm comes after it
    pick: false,
    offer: null,
    glitter: 0,
    gallery: {},
    style: 'pearl',
    tips: [],
    stats: { windows: 0, clean: 0, bestCombo: 0, breaks: 0, volleys: 0 },
    started: false,
  };
}

export function loadSave(): SaveData {
  const s = read<SaveData>(SAVE);
  if (s && s.v === 1 && typeof s.chapel === 'number') return { ...freshSave(), ...s, stats: { ...freshSave().stats, ...(s.stats ?? {}) } };
  return freshSave();
}

export const storeSave = (s: SaveData) => write(SAVE, s);

export const DEFAULT_SETTINGS: Settings = { music: 0.7, sfx: 0.8, reduced: false };
export const loadSettings = (): Settings => ({ ...DEFAULT_SETTINGS, ...(read<Partial<Settings>>(SETTINGS) ?? {}) });
export const storeSettings = (s: Settings) => write(SETTINGS, s);
