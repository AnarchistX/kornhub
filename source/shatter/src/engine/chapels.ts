// The chapels: five windows each (four pictures and a rose window), each with its own key, chords and light.
import type { Rng } from './rng';

export interface ChapelDef {
  id: string;
  name: string;
  pictures: string[];
  /** Rose window colors, ring by ring from the center out; each ring repeats its pattern around. */
  rose: string[][];
  /** The tonic as a MIDI note, around middle C. */
  root: number;
  key: string;
  /** Four chords as pitch classes relative to the tonic, the chord's own root first. */
  chords: number[][];
  bg: [string, string];
  light: string;
}

export const CHAPELS: ChapelDef[] = [
  {
    id: 'morning',
    name: 'Morning',
    pictures: ['heart', 'tulip', 'sun', 'butterfly'],
    rose: [['y'], ['r', 'o'], ['k', 'y', 'k'], ['b', 't'], ['r', 'p', 'r', 'o']],
    root: 60,
    key: 'C major',
    chords: [
      [0, 4, 7, 11, 2], // C maj9
      [9, 0, 4, 7, 11], // A m9
      [5, 9, 0, 4, 7], // F maj9
      [7, 11, 2, 4, 9], // G 6/9
    ],
    bg: ['#140d28', '#2b1631'],
    light: '#ffd9a0',
  },
  {
    id: 'garden',
    name: 'Garden',
    pictures: ['mushroom', 'bird', 'tree', 'ladybug'],
    rose: [['w'], ['g', 'l'], ['y', 'g', 'y'], ['r', 'l'], ['g', 'o', 'g', 'y']],
    root: 55,
    key: 'G major',
    chords: [
      [0, 4, 7, 11, 2], // G maj9
      [5, 9, 0, 4, 7], // C maj9
      [9, 0, 4, 7, 11], // E m9
      [7, 11, 2, 4, 9], // D 6/9
    ],
    bg: ['#0b1915', '#1e2b19'],
    light: '#eaffb4',
  },
  {
    id: 'sea',
    name: 'Sea',
    pictures: ['fish', 'whale', 'shell', 'boat'],
    rose: [['w'], ['t', 'b'], ['s', 't', 's'], ['b', 'n'], ['t', 'w', 't', 'b']],
    root: 62,
    key: 'D minor',
    chords: [
      [0, 3, 7, 10, 2], // D m9
      [8, 0, 3, 7, 10], // Bb maj7 add9
      [3, 7, 10, 2, 5], // F maj9
      [10, 2, 5, 9, 0], // C add9
    ],
    bg: ['#08132a', '#0c283a'],
    light: '#a6ecff',
  },
  {
    id: 'night',
    name: 'Night',
    pictures: ['moon', 'owl', 'cat', 'star'],
    rose: [['y'], ['n', 'p'], ['v', 'n', 'v'], ['b', 'p'], ['n', 'y', 'n', 'p']],
    root: 57,
    key: 'A minor',
    chords: [
      [0, 3, 7, 10, 2], // A m9
      [5, 8, 0, 3, 7], // D m9
      [10, 2, 5, 7, 0], // G 6/9
      [3, 7, 10, 2, 5], // C maj9
    ],
    bg: ['#0d0a24', '#1d1239'],
    light: '#d6c6ff',
  },
  {
    id: 'star',
    name: 'Star',
    pictures: ['crown', 'rocket', 'rainbow', 'gem'],
    rose: [['w'], ['k', 'y'], ['r', 'k', 'r'], ['p', 'b'], ['k', 'w', 'k', 'y']],
    root: 64,
    key: 'E major',
    chords: [
      [0, 4, 7, 11, 2], // E maj9
      [4, 7, 11, 2, 6], // G# m7 add11
      [5, 9, 0, 4, 7], // A maj9
      [5, 8, 0, 2, 7], // A m6/9
    ],
    bg: ['#170c20', '#2c1029'],
    light: '#ffc6e4',
  },
];

export const WINDOWS_PER_CHAPEL = 5;

export function chapelDef(i: number): ChapelDef {
  return CHAPELS[i % CHAPELS.length];
}

/** Which round of the chapels this is (0 the first time through). */
export const cycleOf = (i: number) => Math.floor(i / CHAPELS.length);

export function chapelName(i: number): string {
  const c = cycleOf(i);
  return c === 0 ? chapelDef(i).name : `${chapelDef(i).name} ${roman(c + 1)}`;
}

function roman(n: number): string {
  const r: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let s = '';
  for (const [v, t] of r) while (n >= v) {
    s += t;
    n -= v;
  }
  return s;
}

export interface Difficulty {
  /** The average strength of the glass (hits to break). */
  hp: number;
  /** How far the glass slides each volley, in panes. */
  creep: number;
  seeds: number;
  suns: number;
  prisms: number;
  bells: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** The strength of the glass climbs through each chapel and from chapel to chapel. */
const HP_STEPS = [1, 1.6, 2, 2.4, 2.9];

export function difficulty(chapel: number, win: number): Difficulty {
  const c = chapel;
  const w = win;
  return {
    hp: Math.min(5, HP_STEPS[Math.min(w, HP_STEPS.length - 1)] + 0.55 * c),
    creep: clamp(0.6 + 0.08 * c + 0.03 * w, 0.6, 1.1),
    seeds: c < 2 ? 2 : 2,
    suns: c === 0 && w < 2 ? 0 : c >= 3 ? 2 : 1,
    prisms: c >= 1 ? 1 : 0,
    bells: c >= 2 ? 1 + (c >= 4 ? 1 : 0) : 0,
  };
}

export const baseMarbles = (chapel: number) => Math.min(16, 8 + 2 * chapel);

/** A strength near the window's average: whole numbers from 1 to 6, spread a little either way. */
export function rollHp(d: Difficulty, rng: Rng): number {
  if (d.hp <= 1) return 1;
  const v = d.hp + rng.range(-0.85, 0.85);
  return clamp(Math.round(v), 1, 6);
}
