// Odds and money. True chances come from running the race model many times; the betting public is
// good but biased; pari-mutuel pools set the odds and the payouts. The player's bets go in the pools.
import { simulate, type RaceRun, type RunnerIn, type SimOptions } from './race';
import { mix, normal, rng } from './rng';
import type { BetType, Horse, Payouts, RaceSpec, Ticket } from './types';
import { wins, type World } from './world';
import { venueOf } from '../content/venues';

export const TAKEOUT = { wps: 0.16, exotic: 0.2 };

export function raceInputs(world: World, spec: RaceSpec): RunnerIn[] {
  return spec.entries.map((e) => {
    const horse = world.horses[e.horse];
    return { post: e.post, horse, jockey: world.jockeys[e.jockey] ?? world.jockeys[horse.jockey], trainer: world.trainers[horse.trainer] };
  });
}

export function runRace(world: World, spec: RaceSpec, seed = spec.seed, opts: SimOptions = {}): RaceRun {
  return simulate(spec, venueOf(spec.venue), raceInputs(world, spec), seed, opts);
}

// ---------------------------------------------------------------- true chances

export interface Chances {
  win: number[]; // by entry index (post order)
  place: number[];
  show: number[];
  avg: number[]; // average finishing position
  runs: number;
}

/** Run the race `n` times (coarse steps) and count. Smoothed so nobody is ever exactly 0. */
export function estimate(world: World, spec: RaceSpec, n = 180): Chances {
  const k = spec.entries.length;
  const win = new Array(k).fill(0);
  const place = new Array(k).fill(0);
  const show = new Array(k).fill(0);
  const avg = new Array(k).fill(0);
  const idx = new Map(spec.entries.map((e, i) => [e.post, i]));
  for (let s = 0; s < n; s++) {
    const run = runRace(world, spec, mix(spec.seed, 'mc', s), { dt: 1 / 7 });
    run.runs.forEach((o, pos) => {
      const i = idx.get(o.post)!;
      if (pos === 0) win[i]++;
      if (pos < 2) place[i]++;
      if (pos < 3) show[i]++;
      avg[i] += pos + 1;
    });
  }
  const sm = (c: number, m: number) => (c + 0.5 * m) / (n + 0.5 * k);
  return {
    win: win.map((c) => sm(c, 1)),
    place: place.map((c) => sm(c, 2)),
    show: show.map((c) => sm(c, 3)),
    avg: avg.map((a) => a / n),
    runs: n,
  };
}

// ---------------------------------------------------------------- the public and the pools

export interface Tote {
  p: number[]; // true win chances
  ml: number[]; // morning line, odds to 1
  early: number[]; // public win shares when the windows open
  final: number[]; // public win shares at post
  pools: { win: number; place: number; show: number; exacta: number; trifecta: number };
}

const POOL_BASE: Record<RaceSpec['cls'], number> = { maiden: 60000, claiming: 45000, allowance: 90000, stakes: 160000, g3: 240000, g2: 380000, g1: 650000 };

function normalize(xs: number[]): number[] {
  const s = xs.reduce((a, b) => a + b, 0);
  return xs.map((x) => x / s);
}

export function makeTote(world: World, spec: RaceSpec, ch: Chances): Tote {
  const r = rng(mix(spec.seed, 'tote'));
  const hs: Horse[] = spec.entries.map((e) => world.horses[e.horse]);
  const topJockeys = new Set(Object.values(world.jockeys).filter((j) => j.skill >= 0.55).map((j) => j.id));
  // the public: overbets recent winners, star names, top jockeys; flattens the extremes
  const bias = hs.map((h, i) => {
    const last = h.history[h.history.length - 1];
    let b = 1;
    if (last?.finish === 1) b *= 1.3;
    else if (last && last.finish <= 3) b *= 1.1;
    if (h.look.star) b *= 1.15;
    if (topJockeys.has(spec.entries[i].jockey)) b *= 1.1;
    b *= 1 + 0.03 * Math.min(6, wins(h));
    return b;
  });
  const flat = normalize(ch.win.map((p) => Math.pow(p, 0.9)));
  const noisy = (sd: number) => normalize(flat.map((q, i) => q * bias[i] * Math.exp(normal(r, 0, sd))));
  // nobody goes off at 500-1: some money finds every horse
  const floored = (xs: number[]) => normalize(xs.map((x) => Math.max(x, 0.006)));
  const early = floored(noisy(0.32));
  const pub = floored(noisy(0.14));
  // sharp money arrives late and pulls the board toward the truth
  const final = normalize(pub.map((q, i) => 0.84 * q + 0.16 * ch.win[i]));
  // the track handicapper's morning line
  const mlShares = normalize(ch.win.map((p, i) => Math.pow(p, 0.9) * Math.exp(normal(r, 0, 0.14)) * Math.sqrt(bias[i])));
  const ml = mlShares.map((q) => ladder((1 - TAKEOUT.wps) / q - 1));
  const derby = spec.name === 'The Crown Derby';
  const W = (derby ? 2400000 : POOL_BASE[spec.cls]) * (1 + 0.05 * spec.day) * (0.85 + 0.3 * r());
  return { p: ch.win, ml, early, final, pools: { win: W, place: W * 0.42, show: W * 0.33, exacta: W * 0.95, trifecta: W * 0.85 } };
}

/** The tote board at `tau` (0 = windows open, 1 = post): win odds by entry index and the win pool. */
export function boardAt(t: Tote, tau: number, extraWin: number[] = []): { odds: number[]; pool: number } {
  const k = Math.pow(Math.max(0, Math.min(1, tau)), 0.7);
  const shares = normalize(t.early.map((e, i) => e + (t.final[i] - e) * k));
  const pool = t.pools.win * (0.12 + 0.88 * Math.pow(Math.max(0, Math.min(1, tau)), 1.8));
  const odds = shares.map((s, i) => {
    const on = s * pool + (extraWin[i] ?? 0);
    return Math.max(0.05, ((pool + extraWin.reduce((a, b) => a + b, 0)) * (1 - TAKEOUT.wps)) / on - 1);
  });
  return { odds, pool };
}

// ---------------------------------------------------------------- odds display

const LADDER = [0.2, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.4, 1.5, 1.6, 1.8, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 99];

/** Snap odds to the board's ladder (rounding down, as the tote does). */
export function ladder(x: number): number {
  let best = LADDER[0];
  for (const l of LADDER) if (l <= x + 1e-9) best = l;
  return best;
}

export function oddsText(x: number): string {
  const v = ladder(x);
  const frac: Record<number, string> = { 0.2: '1-5', 0.4: '2-5', 0.5: '1-2', 0.6: '3-5', 0.8: '4-5', 1: '1-1', 1.2: '6-5', 1.4: '7-5', 1.5: '3-2', 1.6: '8-5', 1.8: '9-5', 2.5: '5-2', 3.5: '7-2', 4.5: '9-2' };
  return frac[v] ?? `${v}-1`;
}

// ---------------------------------------------------------------- tickets

/** All combinations a ticket covers, as ordered post lists. */
export function combos(type: BetType, picks: number[][], box: boolean): number[][] {
  const legs = type === 'exacta' ? 2 : type === 'trifecta' ? 3 : 1;
  if (legs === 1) return picks[0].map((p) => [p]);
  if (box) {
    const set = [...new Set(picks.flat())];
    const out: number[][] = [];
    const rec = (cur: number[]) => {
      if (cur.length === legs) return void out.push(cur);
      for (const p of set) if (!cur.includes(p)) rec([...cur, p]);
    };
    rec([]);
    return out;
  }
  let out: number[][] = [[]];
  for (let l = 0; l < legs; l++) {
    const next: number[][] = [];
    for (const c of out) for (const p of picks[l] ?? []) if (!c.includes(p)) next.push([...c, p]);
    out = next;
  }
  return out;
}

export function makeTicket(race: string, type: BetType, picks: number[][], box: boolean, base: number): Ticket {
  const n = combos(type, picks, box).length;
  return { id: `${race}-${type}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`, race, type, picks, box, base, combos: n, cost: n * base };
}

// ---------------------------------------------------------------- payouts

const floorDime = (x: number) => Math.floor(x * 10 + 1e-9) / 10;

/** Official $2 payouts for an order of finish (posts), with the player's tickets in the pools. */
export function payouts(t: Tote, spec: RaceSpec, order: number[], tickets: Ticket[]): Payouts {
  const posts = spec.entries.map((e) => e.post);
  const idx = (p: number) => posts.indexOf(p);
  const q = t.final;
  // player's money by pool
  const mine = { win: new Array(posts.length).fill(0), place: new Array(posts.length).fill(0), show: new Array(posts.length).fill(0), ex: new Map<string, number>(), tri: new Map<string, number>() };
  let exTotal = 0;
  let triTotal = 0;
  for (const tk of tickets) {
    for (const c of combos(tk.type, tk.picks, tk.box)) {
      if (tk.type === 'win') mine.win[idx(c[0])] += tk.base;
      else if (tk.type === 'place') mine.place[idx(c[0])] += tk.base;
      else if (tk.type === 'show') mine.show[idx(c[0])] += tk.base;
      else if (tk.type === 'exacta') {
        mine.ex.set(c.join('-'), (mine.ex.get(c.join('-')) ?? 0) + tk.base);
        exTotal += tk.base;
      } else {
        mine.tri.set(c.join('-'), (mine.tri.get(c.join('-')) ?? 0) + tk.base);
        triTotal += tk.base;
      }
    }
  }
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const pay = (x: number) => Math.max(2.1, floorDime(x));

  // win
  const W = t.pools.win + sum(mine.win);
  const onW = (i: number) => t.pools.win * q[i] + mine.win[i];
  const win = [{ post: order[0], pays: pay((2 * W * (1 - TAKEOUT.wps)) / onW(idx(order[0]))) }];
  // place: top two split the profit
  const placeShare = normalize(q.map((x) => Math.pow(x, 0.85)));
  const P = t.pools.place + sum(mine.place);
  const onP = (i: number) => t.pools.place * placeShare[i] + mine.place[i];
  const pNet = P * (1 - TAKEOUT.wps);
  const pProfit = Math.max(0, pNet - onP(idx(order[0])) - onP(idx(order[1])));
  const place = order.slice(0, 2).map((p) => ({ post: p, pays: pay(2 + (2 * (pProfit / 2)) / onP(idx(p))) }));
  // show: top three
  const showShare = normalize(q.map((x) => Math.pow(x, 0.75)));
  const S = t.pools.show + sum(mine.show);
  const onS = (i: number) => t.pools.show * showShare[i] + mine.show[i];
  const sNet = S * (1 - TAKEOUT.wps);
  const sProfit = Math.max(0, sNet - order.slice(0, 3).reduce((a, p) => a + onS(idx(p)), 0));
  const show = order.slice(0, 3).map((p) => ({ post: p, pays: pay(2 + (2 * (sProfit / 3)) / onS(idx(p))) }));
  // exacta and trifecta: the public spreads its money by Harville chances, plus the wheels and
  // boxes that put a little on every combination
  const nR = posts.length;
  const uni2 = 1 / Math.max(1, nR * (nR - 1));
  const uni3 = 1 / Math.max(1, nR * (nR - 1) * (nR - 2));
  const harv2 = (a: number, b: number) => 0.9 * ((q[a] * q[b]) / Math.max(1e-6, 1 - q[a])) + 0.1 * uni2;
  const harv3 = (a: number, b: number, c: number) => 0.9 * (((q[a] * q[b]) / Math.max(1e-6, 1 - q[a])) * (q[c] / Math.max(1e-6, 1 - q[a] - q[b]))) + 0.1 * uni3;
  const [a, b, c] = order.map(idx);
  const E = t.pools.exacta + exTotal;
  const exKey = `${order[0]}-${order[1]}`;
  const onE = t.pools.exacta * harv2(a, b) + (mine.ex.get(exKey) ?? 0);
  const exacta = order.length > 1 ? { combo: order.slice(0, 2), pays: pay((2 * E * (1 - TAKEOUT.exotic)) / onE) } : null;
  const T = t.pools.trifecta + triTotal;
  const triKey = `${order[0]}-${order[1]}-${order[2]}`;
  const onT = t.pools.trifecta * harv3(a, b, c) + (mine.tri.get(triKey) ?? 0);
  const trifecta = order.length > 2 ? { combo: order.slice(0, 3), pays: pay((2 * T * (1 - TAKEOUT.exotic)) / onT) } : null;
  return { win, place, show, exacta, trifecta };
}

/** What a ticket returns, given the official payouts. */
export function ticketReturn(tk: Ticket, pays: Payouts): number {
  const per = tk.base / 2;
  let total = 0;
  for (const c of combos(tk.type, tk.picks, tk.box)) {
    if (tk.type === 'win') total += pays.win.find((w) => w.post === c[0])?.pays ?? 0;
    else if (tk.type === 'place') total += pays.place.find((w) => w.post === c[0])?.pays ?? 0;
    else if (tk.type === 'show') total += pays.show.find((w) => w.post === c[0])?.pays ?? 0;
    else if (tk.type === 'exacta' && pays.exacta && c.join('-') === pays.exacta.combo.join('-')) total += pays.exacta.pays;
    else if (tk.type === 'trifecta' && pays.trifecta && c.join('-') === pays.trifecta.combo.join('-')) total += pays.trifecta.pays;
  }
  return Math.round(total * per * 100) / 100;
}
