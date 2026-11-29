// Gardens are made backwards: stand the stones somewhere, see where their shadows fall through the
// day, plant a flower on every free tile that wants exactly what it gets, then pull flowers out one
// by one for as long as the answer stays unique. What's left is a small set of clues with one
// solution. A garden is finished the moment every plant is happy, so "unique" counts answers that
// leave stones in the basket too; a garden can also be made with a stone to spare, one the answer
// doesn't use and that has nowhere harmless to stand.
import { bits, lightMap, shadeMap, type Fixed, type Plant, type Puzzle, type Tile } from './garden';
import { rng, shuffle, type Rng } from './rng';
import { solve, type SolveResult } from './solve';

export interface Spec {
  w: number;
  h: number;
  stones: number[]; // heights
  lanterns?: number;
  ruins?: number;
  ponds?: number;
  /** Day patterns plants may want (bitmasks: 1 morning, 2 noon, 4 evening). */
  patterns: number[];
  /** How likely a free tile's plant is lichen (any k of three) instead of an exact pattern. */
  lichen?: number;
  /** Plants that want sun all day are common; keep at most this share of them. */
  maxSunShare?: number;
  minPlants?: number;
  maxPlants?: number;
  /** Stones offered that the answer doesn't use: how many (picked at random), or which heights. */
  spare?: number | number[];
}

const pick = <T>(r: Rng, xs: T[]) => xs[Math.floor(r() * xs.length)];

export function generate(spec: Spec, seed: number, tries = 60): Puzzle | null {
  const r = rng(seed);
  for (let attempt = 0; attempt < tries; attempt++) {
    const p = attemptOnce(spec, r, `${seed}`);
    if (p) return p;
  }
  return null;
}

function attemptOnce(spec: Spec, r: Rng, id: string): Puzzle | null {
  const { w, h } = spec;
  const N = w * h;
  const taken = new Uint8Array(N);
  const fixed: Fixed[] = [];
  const freeTile = (avoidEdge = false): Tile => {
    for (let k = 0; k < 200; k++) {
      const t = Math.floor(r() * N);
      const x = t % w;
      const y = (t / w) | 0;
      if (taken[t]) continue;
      if (avoidEdge && (x === 0 || y === 0 || x === w - 1 || y === h - 1)) continue;
      return t;
    }
    return -1;
  };
  for (let i = 0; i < (spec.ponds ?? 0); i++) {
    const t = freeTile();
    if (t < 0) return null;
    taken[t] = 1;
    fixed.push({ at: t, kind: 'pond', h: 0 });
  }
  for (let i = 0; i < (spec.ruins ?? 0); i++) {
    const t = freeTile(true);
    if (t < 0) return null;
    taken[t] = 1;
    fixed.push({ at: t, kind: 'ruin', h: 1 + Math.floor(r() * 2) });
  }
  // the answer's stones: all of them, or all but the spare ones
  const used = spec.stones.slice();
  if (Array.isArray(spec.spare)) {
    for (const h of spec.spare) {
      const k = used.indexOf(h);
      if (k < 0) throw new Error(`no stone of height ${h} to spare`);
      used.splice(k, 1);
    }
  } else for (let i = 0; i < (spec.spare ?? 0); i++) used.splice(Math.floor(r() * used.length), 1);
  const spare = used.length < spec.stones.length;
  const stones: { at: Tile; h: number }[] = [];
  for (const sh of used) {
    const t = freeTile();
    if (t < 0) return null;
    taken[t] = 1;
    stones.push({ at: t, h: sh });
  }
  const lanterns: Tile[] = [];
  for (let i = 0; i < (spec.lanterns ?? 0); i++) {
    const t = freeTile();
    if (t < 0) return null;
    taken[t] = 1;
    lanterns.push(t);
  }
  const base: Puzzle = { id, w, h, stones: spec.stones.slice(), lanterns: spec.lanterns ?? 0, fixed, plants: [] };
  const sh = shadeMap(base, stones);
  const li = base.lanterns ? lightMap(base, stones, lanterns) : null;

  // every stone should cast at least one shadow inside the garden
  const allowed = new Set(spec.patterns);
  const cands: Plant[] = [];
  for (let t = 0; t < N; t++) {
    if (taken[t]) continue;
    const m = sh[t] & 7;
    if (li && li[t] && r() < 0.55) {
      cands.push({ at: t, moon: true });
      continue;
    }
    if (spec.lichen && bits(m) > 0 && bits(m) < 3 && r() < spec.lichen) cands.push({ at: t, count: bits(m) });
    else if (allowed.has(m)) cands.push({ at: t, shade: m });
  }
  if (base.lanterns && !cands.some((c) => c.moon)) return null;

  // with every candidate planted, the hidden answer must be the only one. When the answer uses every
  // stone, the quick check only compares layouts that use every stone too; the finished garden is
  // checked against the full rule at the end (see `loose`)
  let plants = cands.slice();
  const check = (ps: Plant[]): SolveResult => solve({ ...base, plants: ps }, 2, spare ? 2_000_000 : 600_000, spare);
  const full = check(plants);
  if (full.count !== 1 || !full.complete) return null;

  // pull plants out while the answer stays unique; sun-lovers go first so the garden isn't a field of them
  const order = shuffle(r, plants.slice()).sort((a, b) => (a.shade === 0 ? 0 : 1) - (b.shade === 0 ? 0 : 1));
  for (const pl of order) {
    const without = plants.filter((x) => x !== pl);
    const res = check(without);
    if (res.count === 1 && res.complete) plants = without;
  }
  // keep the moonflower story: night gardens need a moonflower, and every stone must matter
  if (base.lanterns && !plants.some((p2) => p2.moon)) return null;
  const sun = plants.filter((p2) => p2.shade === 0).length;
  if (spec.maxSunShare !== undefined && sun > Math.max(1, Math.round(plants.length * spec.maxSunShare))) return null;
  if (spec.minPlants && plants.length < spec.minPlants) return null;
  if (spec.maxPlants && plants.length > spec.maxPlants) return null;
  if (!plants.some((p2) => p2.moon || (p2.shade ?? 1) !== 0 || (p2.count ?? 0) > 0)) return null;

  const final: Puzzle = { ...base, plants: plants.sort((a, b) => a.at - b.at), solution: { stones, lanterns } };
  final.diff = rate(final);
  // could it also be finished with a stone or lantern left in the basket? Then it has two answers
  // under the game's rule: callers must skip it
  if (!spare) {
    const strict = solve(final, 2, 20_000_000, true);
    if (strict.count !== 1 || !strict.complete) final.loose = true;
  }
  return final;
}

/** How hard a garden is: how much a plain search has to try. */
export function rate(p: Puzzle): number {
  const res = solve({ ...p }, 2, 4_000_000, hasSpare(p));
  return Math.round(Math.log2(1 + res.nodes) * 10) / 10;
}

/** Does the garden's answer leave a stone (or lantern) in the basket? */
const hasSpare = (p: Puzzle) => !!p.solution && (p.solution.stones.length < p.stones.length || p.solution.lanterns.length < p.lanterns);

export { pick };
