// Counts the ways to finish a garden, up to a limit. Used to make sure every puzzle has exactly one
// answer, to rate how hard it is, and to give hints. With `spare`, stones and lanterns may also stay
// in the basket (the game's rule: a garden is finished the moment every plant is happy); without
// it, every piece must be placed.
import { blocked, castInto, LANTERN_REACH, noonLen, type Layout, type Puzzle, type Tile } from './garden';

export interface SolveResult {
  count: number;
  first: Layout | null;
  nodes: number;
  /** False if the search gave up at the node limit, so the count may be short. */
  complete: boolean;
}

export function solve(p: Puzzle, limit = 2, maxNodes = 4_000_000, spare = false): SolveResult {
  const W = p.w;
  const H = p.h;
  const N = W * H;
  const block = blocked(p);
  const cnt = [new Int16Array(N), new Int16Array(N), new Int16Array(N)];
  const base = new Uint8Array(N);
  for (const f of p.fixed) if (f.h > 0) castInto(base, W, H, f.at, f.h);
  for (let i = 0; i < N; i++) for (let t = 0; t < 3; t++) if ((base[i] >> t) & 1) cnt[t][i]++;

  const mustSun = new Uint8Array(N);
  const mustShade = new Uint8Array(N);
  const lichen: { at: Tile; count: number }[] = [];
  const moons: Tile[] = [];
  for (const pl of p.plants) {
    if (pl.moon) moons.push(pl.at);
    else if (pl.count !== undefined) {
      if (pl.count === 0) mustSun[pl.at] = 7;
      else if (pl.count === 3) mustShade[pl.at] = 7;
      else lichen.push({ at: pl.at, count: pl.count });
    } else {
      mustSun[pl.at] = ~pl.shade! & 7;
      mustShade[pl.at] = pl.shade!;
    }
  }
  // ruins may already spoil a plant
  for (let i = 0; i < N; i++) if (base[i] & mustSun[i]) return { count: 0, first: null, nodes: 0, complete: true };

  // where a stone of each height may stand without shading a plant that wants sun
  const heights = [...new Set(p.stones)];
  const foot = new Map<number, Int32Array[]>(); // per height: per tile, pairs [tile, bit]
  const cand = new Map<number, Tile[]>();
  for (const h of heights) {
    const per: Int32Array[] = [];
    const ok: Tile[] = [];
    for (let at = 0; at < N; at++) {
      const m = new Uint8Array(N);
      castInto(m, W, H, at, h);
      const pairs: number[] = [];
      let bad = block[at] === 1;
      for (let i = 0; i < N; i++)
        if (m[i]) {
          if (m[i] & mustSun[i]) bad = true;
          for (let t = 0; t < 3; t++) if ((m[i] >> t) & 1) pairs.push(i, t);
        }
      per.push(Int32Array.from(pairs));
      if (!bad) ok.push(at);
    }
    foot.set(h, per);
    cand.set(h, ok);
  }
  const hs = [...p.stones].sort((a, b) => b - a);
  const occ = new Uint8Array(N);
  const placed: { at: Tile; h: number }[] = [];
  let count = 0;
  let nodes = 0;
  let first: Layout | null = null;
  const needs: Tile[] = [];
  for (let i = 0; i < N; i++) if (mustShade[i]) needs.push(i);

  const lichenOver = () => {
    for (const l of lichen) {
      const c = (cnt[0][l.at] > 0 ? 1 : 0) + (cnt[1][l.at] > 0 ? 1 : 0) + (cnt[2][l.at] > 0 ? 1 : 0);
      if (c > l.count) return true;
    }
    return false;
  };

  /** Could the stones still to come shade everything that needs shade? */
  const feasible = (k: number): boolean => {
    if (k >= hs.length) return true;
    const rem = [...new Set(hs.slice(k))];
    for (const i of needs) {
      const x = i % W;
      const y = (i / W) | 0;
      for (let t = 0; t < 3; t++) {
        if (!((mustShade[i] >> t) & 1) || cnt[t][i] > 0) continue;
        let can = false;
        for (const h of rem) {
          const okSet = cand.get(h)!;
          const len = t === 1 ? noonLen(h) : h;
          for (let d = 1; d <= len && !can; d++) {
            let s = -1;
            if (t === 0 && x + d < W) s = i + d;
            else if (t === 2 && x - d >= 0) s = i - d;
            else if (t === 1 && y - d >= 0) s = i - d * W;
            if (s >= 0 && !occ[s] && okSet.includes(s)) can = true;
          }
          if (can) break;
        }
        if (!can) return false;
      }
    }
    return true;
  };

  const dayDone = (): boolean => {
    for (const i of needs) for (let t = 0; t < 3; t++) if ((mustShade[i] >> t) & 1 && cnt[t][i] === 0) return false;
    for (const l of lichen) {
      const c = (cnt[0][l.at] > 0 ? 1 : 0) + (cnt[1][l.at] > 0 ? 1 : 0) + (cnt[2][l.at] > 0 ? 1 : 0);
      if (c !== l.count) return false;
    }
    return true;
  };

  // night: lanterns on free tiles so every moonflower is lit
  const lanternsFor = (): void => {
    if (p.lanterns === 0) {
      if (moons.length) return;
      count++;
      if (!first) first = { stones: placed.map((s) => ({ ...s })), lanterns: [] };
      return;
    }
    const stoneAt = new Uint8Array(N);
    for (const s of placed) stoneAt[s.at] = 1;
    for (const f of p.fixed) if (f.h > 0) stoneAt[f.at] = 1;
    // which tiles each possible lantern lights
    const free: Tile[] = [];
    for (let i = 0; i < N; i++) if (!block[i] && !occ[i]) free.push(i);
    const litBy = new Map<Tile, Set<Tile>>();
    for (const l of free) {
      const set = new Set<Tile>([l]);
      const x = l % W;
      const y = (l / W) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        for (let d = 1; d <= LANTERN_REACH; d++) {
          const nx = x + dx * d;
          const ny = y + dy * d;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) break;
          const tt = ny * W + nx;
          if (stoneAt[tt]) break;
          set.add(tt);
        }
      }
      litBy.set(l, set);
    }
    const chosen: Tile[] = [];
    const allLit = () => moons.every((m) => chosen.some((l) => litBy.get(l)!.has(m)));
    const found = () => {
      count++;
      if (!first) first = { stones: placed.map((s) => ({ ...s })), lanterns: [...chosen] };
    };
    const rec2 = (k: number, from: number) => {
      if (count >= limit) return;
      nodes++;
      // with spare lanterns allowed, any set that lights every moonflower is an answer (and each
      // lantern added to it is another, since light never hurts)
      if (spare && allLit()) found();
      if (k === p.lanterns) {
        if (!spare && allLit()) found();
        return;
      }
      for (let j = from; j < free.length; j++) {
        chosen.push(free[j]);
        rec2(k + 1, j + 1);
        chosen.pop();
      }
    };
    rec2(0, 0);
  };

  const rec = (k: number, minTile: number) => {
    if (count >= limit || nodes > maxNodes) return;
    nodes++;
    if (k === hs.length) {
      if (dayDone()) lanternsFor();
      return;
    }
    const h = hs[k];
    const from = k > 0 && hs[k - 1] === h ? minTile : 0;
    const per = foot.get(h)!;
    for (const at of cand.get(h)!) {
      if (at < from || occ[at]) continue;
      const fp = per[at];
      occ[at] = 1;
      for (let j = 0; j < fp.length; j += 2) cnt[fp[j + 1]][fp[j]]++;
      placed.push({ at, h });
      if (!lichenOver() && feasible(k + 1)) rec(k + 1, at + 1);
      placed.pop();
      for (let j = 0; j < fp.length; j += 2) cnt[fp[j + 1]][fp[j]]--;
      occ[at] = 0;
      if (count >= limit) return;
    }
    // or leave this stone, and the rest of the stones this tall, in the basket
    if (spare) {
      let j = k + 1;
      while (j < hs.length && hs[j] === h) j++;
      if (feasible(j)) rec(j, 0);
    }
  };
  rec(0, 0);
  return { count, first, nodes, complete: nodes <= maxNodes };
}
