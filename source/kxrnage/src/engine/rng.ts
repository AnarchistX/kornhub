// Seeded randomness, so a night can be saved, resumed and replayed exactly.

export type Rng = () => number;

/** mulberry32: small, fast, good enough for games. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed from any mix of strings and numbers. */
export function mix(...parts: (string | number)[]): number {
  let h = 2166136261 >>> 0;
  for (const p of parts) {
    const s = String(p);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= 0x9e3779b9;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function shuffle<T>(r: Rng, xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];

/** A random generator whose state can be saved: keeps its own counter. */
export class Stream {
  private n = 0;
  constructor(public seed: number) {}
  next(): number {
    return rng(mix(this.seed, this.n++))();
  }
  get count() {
    return this.n;
  }
  set count(v: number) {
    this.n = v;
  }
  fn(): Rng {
    return () => this.next();
  }
}
