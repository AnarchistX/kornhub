// The rules of the garden. Stones cast shadows away from the sun as it crosses the sky above the
// garden: in the morning the sun is in the east and shadows fall west; at noon it is high over
// the far side and short shadows fall toward you (south); in the evening they fall east. A stone's shadow is as long as the stone is tall (half that, rounded
// up, at noon). At night only lanterns give light, two tiles each way, stopped by stones.
// Every plant wants a particular pattern of sun and shade through the day. A garden is finished the
// moment every plant is happy, whether or not every stone has been used.

export const MORNING = 0;
export const NOON = 1;
export const EVENING = 2;
export const DAY = 7; // all three day bits
export const LANTERN_REACH = 2;

export type Tile = number; // y * w + x

export interface Plant {
  at: Tile;
  /** Exact wish for the day: bit t set = wants shade at time t (0 morning, 1 noon, 2 evening). */
  shade?: number;
  /** Lichen: wants shade exactly this many of the three times, in any order. */
  count?: number;
  /** Moonflower: wants lantern light at night; doesn't mind the day. */
  moon?: boolean;
}

export interface Fixed {
  at: Tile;
  kind: 'ruin' | 'pond';
  h: number; // a ruin's height (it casts shadows like a stone); 0 for a pond
}

export interface Puzzle {
  id: string;
  w: number;
  h: number;
  stones: number[]; // heights of the stones the player places
  lanterns: number;
  fixed: Fixed[];
  plants: Plant[];
  solution?: Layout;
  name?: string;
  diff?: number; // how hard the solver found it
  /** Made by the generator but unusable: another answer leaves a stone in the basket. */
  loose?: boolean;
}

export interface Layout {
  stones: { at: Tile; h: number }[];
  lanterns: Tile[];
}

export const noonLen = (h: number) => Math.ceil(h / 2);
export const bits = (m: number) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);

/** Shadow length of a stone of height h at each time, in tiles. */
export const reach = (h: number, t: number) => (t === NOON ? noonLen(h) : h);

/** Every tile a stone at `at` with height `h` shades, with the time bit. */
export function castInto(m: Uint8Array, w: number, hgt: number, at: Tile, h: number) {
  const x = at % w;
  const y = (at / w) | 0;
  for (let d = 1; d <= h; d++) {
    if (x - d >= 0) m[at - d] |= 1;
    if (x + d < w) m[at + d] |= 4;
  }
  const n = noonLen(h);
  for (let d = 1; d <= n; d++) if (y + d < hgt) m[at + d * w] |= 2;
}

/** Shade masks for every tile (bit t set if in shadow at time t). */
export function shadeMap(p: Puzzle, stones: { at: Tile; h: number }[]): Uint8Array {
  const m = new Uint8Array(p.w * p.h);
  for (const f of p.fixed) if (f.h > 0) castInto(m, p.w, p.h, f.at, f.h);
  for (const s of stones) castInto(m, p.w, p.h, s.at, s.h);
  return m;
}

/** Lantern light at night: 1 where lit. Stones and ruins stop the light. */
export function lightMap(p: Puzzle, stones: { at: Tile }[], lanterns: Tile[]): Uint8Array {
  const lit = new Uint8Array(p.w * p.h);
  const block = new Uint8Array(p.w * p.h);
  for (const f of p.fixed) if (f.h > 0) block[f.at] = 1;
  for (const s of stones) block[s.at] = 1;
  for (const l of lanterns) {
    lit[l] = 1;
    const x = l % p.w;
    const y = (l / p.w) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      for (let d = 1; d <= LANTERN_REACH; d++) {
        const nx = x + dx * d;
        const ny = y + dy * d;
        if (nx < 0 || ny < 0 || nx >= p.w || ny >= p.h) break;
        const t = ny * p.w + nx;
        if (block[t]) break;
        lit[t] = 1;
      }
    }
  }
  return lit;
}

export function plantHappy(pl: Plant, shade: Uint8Array, light: Uint8Array | null): boolean {
  if (pl.moon) return !!light && light[pl.at] === 1;
  const s = shade[pl.at] & DAY;
  if (pl.count !== undefined) return bits(s) === pl.count;
  return s === pl.shade;
}

/** Is the garden finished: every plant happy? Stones and lanterns left in the basket don't matter. */
export function solved(p: Puzzle, lay: Layout): boolean {
  const sh = shadeMap(p, lay.stones);
  const li = p.lanterns ? lightMap(p, lay.stones, lay.lanterns) : null;
  return p.plants.every((pl) => plantHappy(pl, sh, li));
}

/** How many stones the garden's answer leaves in the basket. */
export const spareStones = (p: Puzzle) => (p.solution ? p.stones.length - p.solution.stones.length : 0);

/** Tiles where nothing can be placed: plants, ruins, ponds. */
export function blocked(p: Puzzle): Uint8Array {
  const b = new Uint8Array(p.w * p.h);
  for (const f of p.fixed) b[f.at] = 1;
  for (const pl of p.plants) b[pl.at] = 1;
  return b;
}
