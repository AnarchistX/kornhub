// The racing world: the roster, the people, the stables and their silks.
import { HORSE_NAMES, JOCKEYS, OWNERS, TRAINERS } from '../content/names';
import { STARS } from '../content/stars';
import { chance, normal, pick, range, rng, shuffle, weighted, type Rng } from './rng';
import type { Ability, Horse, Look, Person, Sex, SilksPattern } from './types';

export interface Silks {
  silks: string;
  trim: string;
  silksPattern: SilksPattern;
  cap: string;
}

export interface World {
  seed: number;
  season: number;
  horses: Record<string, Horse>;
  jockeys: Record<string, Person>;
  trainers: Record<string, Person>;
  owners: Record<string, Silks>;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------------------------------------------------------------- looks

const SILK_COLOURS = ['#c8393a', '#2d4fa3', '#f2c14e', '#1f7a4d', '#f3efe6', '#1d1f2a', '#ec8a2a', '#e0466a', '#2f8f91', '#6a3c78', '#8a3b2f', '#7bb05a', '#23415e', '#a8a29a', '#d9b2e0', '#6fb3d0'];
const SILK_PATTERNS: SilksPattern[] = ['solid', 'hoops', 'stripes', 'sash', 'diamonds', 'chevrons', 'quarters', 'spots', 'sleeves', 'braces'];

function makeSilks(r: Rng): Silks {
  const a = pick(r, SILK_COLOURS);
  let b = pick(r, SILK_COLOURS);
  while (b === a) b = pick(r, SILK_COLOURS);
  return { silks: a, trim: b, silksPattern: pick(r, SILK_PATTERNS), cap: chance(r, 0.6) ? b : a };
}

const shadeOf = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * k)));
  return '#' + [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)].map((c) => c.toString(16).padStart(2, '0')).join('');
};

type Coat = { name: string; coat: string[]; mane: string; points?: 'black' | 'same'; pattern?: Look['pattern']; pc?: string; w: number };
const COATS: Coat[] = [
  { name: 'bay', coat: ['#7a4426', '#8a4e2a', '#6c3a20'], mane: '#1a1210', points: 'black', w: 34 },
  { name: 'dark bay', coat: ['#4a2a1c', '#3f2418', '#55301f'], mane: '#130d0b', points: 'black', w: 18 },
  { name: 'chestnut', coat: ['#a5562a', '#b0612e', '#9a4a22', '#c06a32'], mane: '#8a4320', points: 'same', w: 27 },
  { name: 'grey', coat: ['#a8a4a0', '#bdb8b2', '#97928e'], mane: '#4a4644', points: 'same', pattern: 'dapple', pc: '#d6d2cc', w: 10 },
  { name: 'black', coat: ['#2a2624', '#26211f'], mane: '#141212', points: 'same', w: 4 },
  { name: 'roan', coat: ['#7d4a3a', '#6a5a58'], mane: '#2a1c18', points: 'black', pattern: 'roan', pc: '#b9a49a', w: 3 },
  { name: 'palomino', coat: ['#d9a35a'], mane: '#f1e3bf', points: 'same', w: 2 },
  { name: 'buckskin', coat: ['#c9a06a'], mane: '#221c1a', points: 'black', w: 1.5 },
  { name: 'pinto', coat: ['#7a4426'], mane: '#1a1210', points: 'black', pattern: 'pinto', pc: '#ece4d8', w: 0.5 },
];

function makeLook(r: Rng, silks: Silks): Look {
  const c = weighted(r, COATS, (x) => x.w);
  const coat = pick(r, c.coat);
  const mane = c.name === 'chestnut' && chance(r, 0.18) ? '#e8c98a' : c.mane;
  let socks = 0;
  for (let i = 0; i < 4; i++) if (chance(r, i >= 2 ? 0.28 : 0.18)) socks |= 1 << i;
  const face = weighted(r, ['none', 'star', 'blaze', 'stripe'] as const, (f) => ({ none: 40, star: 25, blaze: 20, stripe: 15 })[f]);
  return {
    coat,
    shade: shadeOf(coat, 0.68),
    mane,
    points: c.points === 'black' ? '#1a1210' : coat,
    pattern: c.pattern ?? 'plain',
    patternColor: c.pc ?? '#ffffff',
    face,
    socks,
    ...silks,
  };
}

// ---------------------------------------------------------------- abilities

type Tier = 'claim' | 'allow' | 'stakes' | 'maiden3' | 'allow3';
const CRUISE: Record<Tier, [number, number]> = {
  claim: [16.28, 0.12],
  allow: [16.6, 0.09],
  stakes: [16.84, 0.06],
  maiden3: [16.42, 0.1],
  allow3: [16.68, 0.08],
};

function makeAbility(r: Rng, tier: Tier): Ability {
  const [m, sd] = CRUISE[tier];
  const stamina = range(r, 0.15, 0.95);
  const early = range(r, 0.04, 0.98);
  return {
    cruise: Math.max(15.95, Math.min(17.0, normal(r, m, sd))),
    kick: range(r, 0.4, 0.8) + (1 - early) * range(r, 0.35, 0.8), // closers carry the strongest finish
    early,
    stamina,
    consistency: range(r, 0.45, 0.92),
    dirt: range(r, -0.5, 0.7),
    turf: range(r, -0.6, 0.7),
    wet: range(r, -0.7, 0.7),
    dist: Math.max(5.5, Math.min(12, 5.6 + stamina * 5.6 + normal(r, 0, 0.7))),
    gate: range(r, 0.55, 0.95),
  };
}

// ---------------------------------------------------------------- the world

export function newWorld(seed: number): World {
  const r = rng(seed);
  const jockeys: Record<string, Person> = {};
  for (const [name, skill, note] of JOCKEYS) jockeys[slug(name)] = { id: slug(name), name, skill, note };
  const trainers: Record<string, Person> = {};
  for (const [name, skill, note] of TRAINERS) trainers[slug(name)] = { id: slug(name), name, skill, note };
  const owners: Record<string, Silks> = {};
  for (const s of STARS) owners[s.owner] = { silks: s.look.silks, trim: s.look.trim, silksPattern: s.look.silksPattern, cap: s.look.cap };
  for (const o of OWNERS) if (!owners[o]) owners[o] = makeSilks(r);

  const horses: Record<string, Horse> = {};
  const add = (h: Horse) => (horses[h.id] = h);

  for (const s of STARS) {
    add({
      id: slug(s.name),
      name: s.name,
      age: s.age,
      sex: s.sex,
      look: { ...s.look, star: s.star },
      owner: s.owner,
      trainer: slug(s.trainer),
      jockey: slug(s.jockey),
      ab: { ...s.ab },
      fitness: normal(r, 0.1, 0.25),
      lastDay: -99,
      points: 0,
      earnings: 0,
      history: [],
      debut: 0,
    });
  }

  const names = shuffle(r, HORSE_NAMES.filter((n) => !STARS.some((s) => s.name === n)));
  let ni = 0;
  const trainerIds = Object.keys(trainers);
  const jockeyIds = Object.keys(jockeys);
  const plan: [Tier, number, number][] = [
    // tier, count, age (0 = older, random 4..7)
    ['claim', 40, 0],
    ['allow', 34, 0],
    ['stakes', 20, 0],
    ['maiden3', 20, 3],
    ['allow3', 18, 3],
  ];
  for (const [tier, count, age0] of plan) {
    for (let k = 0; k < count; k++) {
      const age = age0 || Math.floor(range(r, 4, 7.99));
      const female = chance(r, 0.36);
      const sex: Sex = age === 3 ? (female ? 'filly' : chance(r, 0.15) ? 'gelding' : 'colt') : female ? 'mare' : chance(r, 0.55) ? 'gelding' : 'horse';
      const owner = pick(r, Object.keys(owners));
      const ab = makeAbility(r, tier);
      // better horses tend to land in better barns and get better riders
      const q = (ab.cruise - 16.0) / 1.0;
      const tPick = trainerIds[Math.max(0, Math.min(trainerIds.length - 1, Math.floor((1 - q) * trainerIds.length * 0.8 + range(r, -3, 3))))];
      const jPick = jockeyIds[Math.max(0, Math.min(jockeyIds.length - 1, Math.floor((1 - q) * jockeyIds.length * 0.8 + range(r, -4, 4))))];
      const name = names[ni++ % names.length];
      add({
        id: slug(name),
        name,
        age,
        sex,
        look: makeLook(r, owners[owner]),
        owner,
        trainer: tPick,
        jockey: jPick,
        ab,
        fitness: normal(r, 0, 0.3),
        lastDay: -99,
        points: 0,
        earnings: 0,
        history: [],
        debut: 0,
      });
    }
  }
  return { seed, season: 1, horses, jockeys, trainers, owners };
}

// ---------------------------------------------------------------- reading a horse

/** A single number for class: what level this horse belongs at. */
export const rating = (h: Horse) => h.ab.cruise + 0.12 * h.ab.kick + 0.05 * h.ab.consistency;

export const wins = (h: Horse) => h.history.filter((p) => p.finish === 1).length;
export const isMaiden = (h: Horse) => wins(h) === 0;
export const female = (h: Horse) => h.sex === 'filly' || h.sex === 'mare';

export const styleLabel = (early: number) => (early > 0.72 ? 'Front-runner' : early > 0.52 ? 'Presser' : early > 0.3 ? 'Stalker' : 'Closer');

export function coatName(l: Look): string {
  if (l.pattern === 'pinto') return 'pinto';
  if (l.pattern === 'appaloosa') return 'appaloosa';
  if (l.pattern === 'dapple') return 'grey';
  if (l.pattern === 'roan') return 'roan';
  const n = parseInt(l.coat.slice(1), 16);
  const R = (n >> 16) & 255;
  const G = (n >> 8) & 255;
  const B = n & 255;
  const lum = 0.3 * R + 0.59 * G + 0.11 * B;
  if (lum > 200) return 'cremello';
  if (lum < 45) return 'black';
  if (R > 190 && G > 140) return l.points !== l.coat ? 'buckskin' : 'palomino';
  if (l.points !== l.coat) return lum < 70 ? 'dark bay' : 'bay';
  return 'chestnut';
}
