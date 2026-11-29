// npx tsx scripts/levels.ts — builds the chapters and the daily gardens into src/content/.
// Each chapter has a few hand-made teaching gardens, then generated ones chosen to climb in
// difficulty. Daily gardens are made in advance for three years, easier early in the week, with a
// stone to spare on Wednesdays. Every garden has exactly one answer, counting answers that leave
// stones in the basket (a garden is finished the moment every plant is happy).
import { writeFileSync } from 'node:fs';
import { generate, type Spec } from '../src/engine/generate';
import type { Puzzle } from '../src/engine/garden';
import { mix } from '../src/engine/rng';
import { solve } from '../src/engine/solve';

const T = (w: number, x: number, y: number) => y * w + x;

/** A hand-made garden, checked for a single answer. */
function hand(id: string, name: string, w: number, h: number, stones: number[], plants: Puzzle['plants'], fixed: Puzzle['fixed'] = [], lanterns = 0): Puzzle {
  const p: Puzzle = { id, name, w, h, stones, lanterns, fixed, plants };
  const res = solve(p, 3);
  const strict = solve(p, 3, 4_000_000, true);
  if (res.count !== 1 || strict.count !== 1) throw new Error(`${id} has ${Math.max(res.count, strict.count)} answers`);
  return { ...p, solution: res.first!, diff: Math.round(Math.log2(1 + res.nodes) * 10) / 10 };
}

/** The simplest clean garden a spec can make: few plants, easy, for teaching a new idea. */
function lesson(id: string, name: string, spec: Spec, tries = 120): Puzzle {
  let best: Puzzle | null = null;
  for (let i = 0; i < tries; i++) {
    const p = generate(spec, mix(id, 'lesson', i));
    if (!p || p.loose) continue;
    const score = p.plants.length * 10 + (p.diff ?? 0);
    const bs = best ? best.plants.length * 10 + (best.diff ?? 0) : Infinity;
    if (score < bs) best = p;
  }
  if (!best) throw new Error(`no lesson garden for ${id}`);
  return { ...best, name };
}

interface Chapter {
  id: string;
  title: string;
  blurb: string;
  levels: Puzzle[];
}

function pickLevels(id: string, specs: Spec[], count: number, opts: { minPlants: number; maxPlants: number; minDiff?: number }, pool = 70): Puzzle[] {
  const out: Puzzle[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < pool * specs.length; i++) {
    const spec = specs[i % specs.length];
    const p = generate({ ...spec, minPlants: opts.minPlants, maxPlants: opts.maxPlants }, mix(id, i));
    if (!p) continue;
    const key = JSON.stringify(p.plants.map((x) => [x.at, x.shade, x.count, x.moon])) + p.w;
    if (seen.has(key)) continue;
    seen.add(key);
    if (opts.minDiff && (p.diff ?? 0) < opts.minDiff) continue;
    out.push(p);
  }
  out.sort((a, b) => (a.diff ?? 0) - (b.diff ?? 0));
  // spread across the difficulty range: easy to hard
  const chosen: Puzzle[] = [];
  // (gardens with a second answer that leaves a stone in the basket stay in the pool, so the
  // spread is the same, but are never chosen)
  const usable = (q: Puzzle) => !q.loose && !chosen.includes(q);
  for (let k = 0; k < count; k++) {
    const idx = Math.min(out.length - 1, Math.round((k / Math.max(1, count - 1)) * (out.length - 1) * 0.92 + out.length * 0.04));
    let j = idx;
    while (!usable(out[j]) && j < out.length - 1) j++;
    if (!usable(out[j])) for (j = idx; j > 0 && !usable(out[j]); j--);
    if (!usable(out[j])) throw new Error(`not enough gardens for ${id}`);
    chosen.push(out[j]);
  }
  return chosen;
}

const SINGLE = [0, 1, 2, 4];
const DOUBLE = [0, 1, 2, 4, 3, 5, 6];
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];

// ---------------------------------------------------------------- chapter I: First Light
const W5 = 5;
const ch1Hand: Puzzle[] = [
  // the morning sun is in the east: a stone just east of the flower shades it
  hand('1-1', 'Morning', W5, W5, [1], [{ at: T(W5, 1, 2), shade: 1 }]),
  // the evening sun is in the west
  hand('1-2', 'Evening', W5, W5, [1], [{ at: T(W5, 3, 2), shade: 4 }]),
  // at noon the sun is high over the far side; shadows are short and fall toward you
  hand('1-3', 'Noon', W5, W5, [2], [{ at: T(W5, 2, 3), shade: 2 }]),
  // taller stones cast longer shadows; the sunflower must stay in the light
  hand(
    '1-4',
    'Reach',
    W5,
    W5,
    [3],
    [
      { at: T(W5, 0, 1), shade: 1 },
      { at: T(W5, 1, 2), shade: 0 },
      { at: T(W5, 2, 2), shade: 0 },
    ],
  ),
];
const ch1Gen = pickLevels(
  'first-light',
  [
    { w: 5, h: 5, stones: [2, 1], patterns: SINGLE, maxSunShare: 0.5 },
    { w: 5, h: 5, stones: [3, 1], patterns: SINGLE, maxSunShare: 0.5 },
    { w: 5, h: 5, stones: [3, 2], patterns: SINGLE, maxSunShare: 0.5 },
    { w: 5, h: 5, stones: [3, 2, 1], patterns: SINGLE, maxSunShare: 0.45 },
  ],
  6,
  { minPlants: 3, maxPlants: 5 },
);

// ---------------------------------------------------------------- chapter II: High Sun
const ch2Hand: Puzzle[] = [
  // one stone can't shade a flower both morning and evening: two are needed
  hand(
    '2-1',
    'Both Sides',
    5,
    5,
    [1, 1],
    [
      { at: T(5, 2, 2), shade: 5 },
      { at: T(5, 2, 3), shade: 0 },
    ],
  ),
];
const ch2Gen = pickLevels(
  'high-sun',
  [
    { w: 6, h: 6, stones: [3, 2], patterns: DOUBLE, maxSunShare: 0.4 },
    { w: 6, h: 6, stones: [3, 1, 1], patterns: DOUBLE, maxSunShare: 0.4 },
    { w: 6, h: 6, stones: [2, 2, 1], patterns: DOUBLE, maxSunShare: 0.4 },
    { w: 6, h: 6, stones: [3, 2, 1], patterns: DOUBLE, maxSunShare: 0.4 },
  ],
  9,
  { minPlants: 3, maxPlants: 6 },
);

// ---------------------------------------------------------------- chapter III: The Long Day
const ch3Hand: Puzzle[] = [
  // ruins cast shadows too, and can't be moved; ponds can't hold a stone
  hand(
    '3-1',
    'Old Stones',
    5,
    5,
    [1, 1],
    [{ at: T(5, 2, 1), shade: 7 }],
    [
      { at: T(5, 2, 0), kind: 'ruin', h: 2 },
      { at: T(5, 0, 3), kind: 'pond', h: 0 },
      { at: T(5, 3, 3), kind: 'pond', h: 0 },
    ],
  ),
];
const ch3Gen = pickLevels(
  'long-day',
  [
    { w: 6, h: 6, stones: [3, 2, 1], ruins: 1, ponds: 1, patterns: ALL, maxSunShare: 0.4 },
    { w: 6, h: 6, stones: [3, 3, 2], ruins: 1, patterns: ALL, maxSunShare: 0.4 },
    { w: 7, h: 6, stones: [3, 2, 2, 1], ruins: 1, ponds: 2, patterns: ALL, maxSunShare: 0.35 },
    { w: 7, h: 7, stones: [3, 3, 2, 1], ruins: 2, ponds: 1, patterns: ALL, maxSunShare: 0.35 },
  ],
  9,
  { minPlants: 4, maxPlants: 7 },
);

// ---------------------------------------------------------------- chapter IV: Lichen
const ch4Hand: Puzzle[] = [
  // lichen only counts: shade exactly that many times of day, in any order
  lesson('4-1', 'Counting', { w: 5, h: 5, stones: [2, 1], patterns: [0], lichen: 1, maxPlants: 4 }),
];
const ch4Gen = pickLevels(
  'lichen',
  [
    { w: 6, h: 6, stones: [3, 2, 1], patterns: ALL, lichen: 0.55, maxSunShare: 0.35 },
    { w: 6, h: 6, stones: [3, 2, 2, 1], patterns: ALL, lichen: 0.5, maxSunShare: 0.35 },
    { w: 7, h: 6, stones: [3, 3, 2, 1], ruins: 1, patterns: ALL, lichen: 0.5, maxSunShare: 0.3 },
    { w: 7, h: 7, stones: [3, 2, 2, 1, 1], ruins: 1, ponds: 1, patterns: ALL, lichen: 0.45, maxSunShare: 0.3 },
  ],
  9,
  { minPlants: 4, maxPlants: 8 },
);

// ---------------------------------------------------------------- chapter V: Nightfall
const ch5Hand: Puzzle[] = [
  // after dark only lanterns give light: two tiles each way, and stones stop it
  lesson('5-1', 'Lantern', { w: 5, h: 5, stones: [2], lanterns: 1, patterns: SINGLE, maxPlants: 4 }),
];
const ch5Gen = pickLevels(
  'nightfall',
  [
    { w: 6, h: 6, stones: [3, 2], lanterns: 1, patterns: ALL, maxSunShare: 0.4 },
    { w: 6, h: 6, stones: [3, 2, 1], lanterns: 2, patterns: ALL, maxSunShare: 0.4 },
    { w: 7, h: 6, stones: [3, 2, 1], lanterns: 2, ruins: 1, patterns: ALL, maxSunShare: 0.35 },
    { w: 7, h: 7, stones: [3, 3, 2, 1], lanterns: 2, ruins: 1, ponds: 1, patterns: ALL, lichen: 0.3, maxSunShare: 0.3 },
  ],
  9,
  { minPlants: 5, maxPlants: 9 },
);

// ---------------------------------------------------------------- chapter VI: Fallow
const ch6Hand: Puzzle[] = [
  // a garden is finished the moment every plant is happy: the tall stone has nowhere to go
  lesson('6-1', 'Enough', { w: 5, h: 5, stones: [3, 1], spare: [3], patterns: SINGLE, maxPlants: 6 }),
];
// a stone to spare needs nowhere harmless to stand, so these gardens carry more flowers; a spare
// small stone needs far too many, so the spare is a tall or middling one. Gentle ones first, then
// lichen, lanterns and wider gardens.
const ch6Gen = [
  ...pickLevels(
    'fallow',
    [
      { w: 5, h: 5, stones: [3, 2, 1], spare: [3], patterns: SINGLE, maxSunShare: 0.5 },
      { w: 5, h: 5, stones: [3, 2, 1], spare: [2], patterns: SINGLE, maxSunShare: 0.5 },
      { w: 6, h: 6, stones: [3, 2, 1, 1], spare: [3], patterns: DOUBLE, maxSunShare: 0.4 },
      { w: 6, h: 6, stones: [3, 3, 2, 1], spare: [3], ruins: 1, ponds: 2, patterns: ALL, maxSunShare: 0.4 },
      { w: 6, h: 6, stones: [3, 2, 2, 1], spare: [2], ruins: 1, ponds: 2, patterns: ALL, maxSunShare: 0.4 },
    ],
    4,
    { minPlants: 5, maxPlants: 11 },
    50,
  ),
  ...pickLevels(
    'fallow-late',
    [
      { w: 6, h: 6, stones: [3, 3, 2, 1], spare: [3], ponds: 2, patterns: ALL, lichen: 0.5, maxSunShare: 0.35 },
      { w: 6, h: 6, stones: [3, 3, 2, 1], spare: [3], lanterns: 2, ponds: 2, patterns: ALL, maxSunShare: 0.4 },
      { w: 7, h: 6, stones: [3, 3, 2, 1, 1], spare: [3], ruins: 1, ponds: 3, patterns: ALL, lichen: 0.35, maxSunShare: 0.35 },
      { w: 7, h: 7, stones: [3, 3, 2, 2, 1], spare: [3], ruins: 2, ponds: 4, patterns: ALL, maxSunShare: 0.35 },
    ],
    5,
    { minPlants: 8, maxPlants: 13, minDiff: 8 },
    50,
  ),
];

const name = (p: Puzzle, n: string) => ({ ...p, name: p.name ?? n });
const NAMES = [
  ['Sorrel', 'Thyme', 'Clover', 'Yarrow', 'Primrose', 'Bracken'],
  ['Marigold', 'Lupin', 'Foxglove', 'Borage', 'Mallow', 'Cornflower', 'Poppy', 'Larkspur', 'Chamomile'],
  ['Cairn', 'Henge', 'Barrow', 'Menhir', 'Dolmen', 'Lintel', 'Plinth', 'Obelisk', 'Sarsen'],
  ['Sphagnum', 'Fernbed', 'Damp Stone', 'Old Wall', 'Grey Cap', 'Pixie Cup', 'Map Lichen', 'Oakmoss', 'Silver Crust'],
  ['Glowworm', 'Nightjar', 'Moth', 'Owl Light', 'Vesper', 'Lantern Row', 'Nocturne', 'Starfall', 'Moonset'],
  ['Furrow', 'Gleaning', 'Teasel', 'Heather', 'Stubble', 'Thistledown', 'Hayrick', 'Sedge', 'Aftermath'],
];
const chapters: Chapter[] = [
  { id: 'first-light', title: 'First Light', blurb: 'Morning shadows fall west, evening shadows east, and noon’s are short.', levels: [...ch1Hand, ...ch1Gen.map((p, i) => name(p, NAMES[0][i]))] },
  { id: 'high-sun', title: 'High Sun', blurb: 'Some flowers want shade twice a day. One stone can’t be on both sides.', levels: [...ch2Hand, ...ch2Gen.map((p, i) => name(p, NAMES[1][i]))] },
  {
    id: 'long-day',
    title: 'The Long Day',
    blurb: 'Old ruins cast their own shadows. Ponds take no stone. Ferns want shade all day.',
    levels: [...ch3Hand, ...ch3Gen.map((p, i) => name(p, NAMES[2][i]))],
  },
  { id: 'lichen', title: 'Lichen', blurb: 'Lichen only counts: shade so many times a day, in any order.', levels: [...ch4Hand, ...ch4Gen.map((p, i) => name(p, NAMES[3][i]))] },
  { id: 'nightfall', title: 'Nightfall', blurb: 'After dark, lanterns light the moonflowers. Stones stand in the way.', levels: [...ch5Hand, ...ch5Gen.map((p, i) => name(p, NAMES[4][i]))] },
  { id: 'fallow', title: 'Fallow', blurb: 'Not every stone is needed. A garden is finished the moment every plant is happy.', levels: [...ch6Hand, ...ch6Gen.map((p, i) => name(p, NAMES[5][i]))] },
];
chapters.forEach((c) => c.levels.forEach((l, i) => (l.id = `${c.id}-${i + 1}`)));

// ---------------------------------------------------------------- daily gardens
const START = Date.UTC(2026, 10, 29); // 29 November 2026
const DAYS = 1131; // to the end of 2029
const weekday: Spec[] = [
  // Sunday: the big one
  { w: 7, h: 7, stones: [3, 3, 2, 1], lanterns: 2, ruins: 1, ponds: 1, patterns: ALL, lichen: 0.3, maxSunShare: 0.3, minPlants: 5, maxPlants: 9 },
  // Monday: gentle
  { w: 5, h: 5, stones: [3, 2, 1], patterns: SINGLE, maxSunShare: 0.45, minPlants: 3, maxPlants: 5 },
  { w: 6, h: 6, stones: [3, 2, 1], patterns: DOUBLE, maxSunShare: 0.4, minPlants: 3, maxPlants: 6 },
  { w: 6, h: 6, stones: [3, 2, 2, 1], ruins: 1, ponds: 1, patterns: ALL, maxSunShare: 0.4, minPlants: 4, maxPlants: 7 },
  { w: 6, h: 6, stones: [3, 2, 2, 1], patterns: ALL, lichen: 0.5, maxSunShare: 0.35, minPlants: 4, maxPlants: 8 },
  { w: 6, h: 6, stones: [3, 2, 1], lanterns: 2, patterns: ALL, maxSunShare: 0.4, minPlants: 5, maxPlants: 9 },
  // Saturday
  { w: 7, h: 7, stones: [3, 3, 2, 2, 1], ruins: 1, ponds: 1, patterns: ALL, lichen: 0.35, maxSunShare: 0.3, minPlants: 5, maxPlants: 9 },
];
// Wednesday: a stone to spare (a tall one, or a middling one, week about)
const spareDay: Spec[] = [
  { w: 6, h: 6, stones: [3, 3, 2, 1], spare: [3], ruins: 1, ponds: 2, patterns: ALL, maxSunShare: 0.4, minPlants: 5, maxPlants: 11 },
  { w: 6, h: 6, stones: [3, 2, 2, 1], spare: [2], ruins: 1, ponds: 2, patterns: ALL, maxSunShare: 0.4, minPlants: 5, maxPlants: 11 },
];
const daily: Puzzle[] = [];
const t0 = Date.now();
for (let d = 0; d < DAYS; d++) {
  const date = new Date(START + d * 86400000);
  const wd = date.getUTCDay();
  const spec = wd === 3 ? spareDay[Math.floor(d / 7) % 2] : weekday[wd];
  let best: Puzzle | null = null;
  // a few tries, keeping the hardest that came out clean
  for (let k = 0; k < 3 || (!best && k < 40); k++) {
    const p = generate(spec, mix('daily', d, k));
    if (p && !p.loose && (!best || (p.diff ?? 0) > (best.diff ?? 0))) best = p;
  }
  if (!best) throw new Error(`no daily garden for day ${d}`);
  best.id = `d${d}`;
  daily.push(best);
}

/** Compact for shipping: drop the default fields. */
const pack = (p: Puzzle) => ({
  id: p.id,
  n: p.name,
  w: p.w,
  h: p.h,
  s: p.stones,
  l: p.lanterns || undefined,
  f: p.fixed.length ? p.fixed.map((f) => [f.at, f.kind === 'pond' ? 0 : f.h]) : undefined,
  p: p.plants.map((pl) => (pl.moon ? [pl.at, 'm'] : pl.count !== undefined ? [pl.at, 'c', pl.count] : [pl.at, pl.shade])),
  a: [p.solution!.stones.map((s) => [s.at, s.h]), p.solution!.lanterns],
  d: p.diff,
});

writeFileSync(new URL('../src/content/levels.json', import.meta.url), JSON.stringify(chapters.map((c) => ({ id: c.id, title: c.title, blurb: c.blurb, levels: c.levels.map(pack) }))));
writeFileSync(new URL('../src/content/daily.json', import.meta.url), JSON.stringify({ start: '2026-11-29', days: daily.map(pack) }));
for (const c of chapters) console.log(c.title.padEnd(14), c.levels.map((l) => `${l.w}x${l.h}/${l.stones.length}s/${l.plants.length}p d${l.diff}`).join('  '));
console.log(
  `daily: ${daily.length} gardens in ${((Date.now() - t0) / 1000).toFixed(1)}s; diff by weekday:`,
  [0, 1, 2, 3, 4, 5, 6]
    .map((wd) => {
      const ds = daily.filter((_, i) => new Date(START + i * 86400000).getUTCDay() === wd).map((p) => p.diff ?? 0);
      return (ds.reduce((a, b) => a + b, 0) / ds.length).toFixed(1);
    })
    .join(' '),
);
