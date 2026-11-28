// Seeded random numbers: every race, card and season can be rebuilt exactly from its seed.

export type Rng = () => number;

/** sfc32: fast, good quality, 32-bit state words. */
export function rng(seed: number): Rng {
  let a = 0x9e3779b9 ^ seed;
  let b = 0x243f6a88 + seed * 31;
  let c = 0xb7e15162 ^ (seed >>> 3);
  let d = 1;
  const next = () => {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  return next;
}

/** A stable 32-bit hash of a string, for deriving seeds from ids. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const mix = (...parts: (number | string)[]) => hash(parts.join('|'));

export const range = (r: Rng, lo: number, hi: number) => lo + (hi - lo) * r();
export const int = (r: Rng, lo: number, hi: number) => Math.floor(lo + (hi - lo + 1) * r());
export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export const chance = (r: Rng, p: number) => r() < p;

/** Standard normal (Box–Muller). */
export function normal(r: Rng, mean = 0, sd = 1): number {
  const u = Math.max(1e-12, r());
  const v = r();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function shuffle<T>(r: Rng, xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

/** Weighted pick by non-negative weights. */
export function weighted<T>(r: Rng, xs: readonly T[], w: (x: T) => number): T {
  let total = 0;
  for (const x of xs) total += Math.max(0, w(x));
  let k = r() * total;
  for (const x of xs) {
    k -= Math.max(0, w(x));
    if (k <= 0) return x;
  }
  return xs[xs.length - 1];
}
