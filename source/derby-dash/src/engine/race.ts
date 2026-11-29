// The race model. Runners move along an oval in real seconds: distance along the course (x, as
// if on the rail) and a lane (0 = rail). Speed comes from running style and race phase, limited
// by an energy budget; traffic, drafting and wide trips on the turns all matter. Deterministic
// for a given seed, so the broadcast can show exactly the race the odds were made from.
import type { Ability, Going, Horse, Person, RaceSpec, Style, Surface, Venue } from './types';
import { normal, rng, type Rng } from './rng';

export const FURLONG = 201.168;
export const LENGTH_M = 2.45; // one horse length, metres
export const LANE_M = 1.05; // lane width
const DT = 1 / 30;
const COST_EXP = 4; // energy per metre rises with the fourth power of speed over cruise

// ---------------------------------------------------------------- course geometry

export interface Course {
  C: number; // circumference (rail)
  R: number; // turn radius
  L: number; // straight length
  stretch: number; // far turn to the wire
  start: number; // u of the start (u: rail distance from the wire, in running direction)
  dist: number; // race distance, m
}

/** u along the oval, measured from the wire in the running direction. */
export function makeCourse(venue: Venue, surface: Surface, furlongs: number): Course {
  const C = surface === 'turf' ? venue.turfM : venue.ovalM;
  const L = C * 0.19; // each straight about a fifth of the lap
  const R = (C - 2 * L) / (2 * Math.PI);
  const stretch = Math.min(L * 0.92, venue.stretchM);
  const dist = furlongs * FURLONG;
  const start = (((-dist % C) + C) % C) + 0; // so that start + dist ≡ 0 (the wire)
  return { C, R, L, stretch, start, dist };
}

/**
 * Which part of the oval a rail position is on. Legs, from the wire in the running direction:
 * 0 home straight past the wire, 1 clubhouse turn, 2 backstretch, 3 far turn, 4 home straight
 * up to the wire. `d` is metres into the leg.
 */
export function segment(c: Course, u: number): { turn: boolean; leg: number; d: number; len: number } {
  const p = ((u % c.C) + c.C) % c.C;
  const after = c.L - c.stretch;
  const T = Math.PI * c.R;
  if (p < after) return { turn: false, leg: 0, d: p, len: after };
  if (p < after + T) return { turn: true, leg: 1, d: p - after, len: T };
  if (p < after + T + c.L) return { turn: false, leg: 2, d: p - after - T, len: c.L };
  if (p < after + 2 * T + c.L) return { turn: true, leg: 3, d: p - after - T - c.L, len: T };
  return { turn: false, leg: 4, d: p - after - 2 * T - c.L, len: c.stretch };
}

/**
 * Plan view of the oval for the mini-map: home straight along the bottom (runners move left to
 * right past the stands), clubhouse turn on the right, backstretch on top, far turn on the left.
 * `lane` moves the point outward. Units are metres, origin at the centre.
 */
export function ovalPoint(c: Course, u: number, lane = 0): { x: number; y: number } {
  const s = segment(c, u);
  const off = lane * LANE_M;
  const half = c.L / 2;
  const R = c.R + off;
  switch (s.leg) {
    case 4:
      return { x: -half + s.d, y: c.R + off };
    case 0:
      return { x: -half + c.stretch + s.d, y: c.R + off };
    case 1: {
      const f = s.d / c.R; // radians around the turn
      return { x: half + R * Math.sin(f), y: R * Math.cos(f) };
    }
    case 2:
      return { x: half - s.d, y: -(c.R + off) };
    default: {
      const f = s.d / c.R;
      return { x: -half - R * Math.sin(f), y: -R * Math.cos(f) };
    }
  }
}

// ---------------------------------------------------------------- runners

export interface RunnerIn {
  post: number;
  horse: Horse;
  jockey: Person;
  trainer: Person;
}

export interface Frame {
  t: number;
  x: Float32Array; // progress along the course, m
  lane: Float32Array;
  v: Float32Array;
  e: Float32Array; // energy left, as a share of the budget
}

export type RaceEventType = 'break' | 'slow' | 'stumble' | 'lead' | 'blocked' | 'move' | 'fade' | 'clear' | 'finish';

export interface RaceEvent {
  t: number;
  type: RaceEventType;
  post: number;
  other?: number;
  x: number;
}

export interface RunOut {
  post: number;
  time: number; // finish time, s
  calls: number[]; // positions at the calls
  pos: number; // finishing position
  beaten: number; // lengths
  wide: number; // average lane on the turns
  blocked: number; // seconds spent checked
  energyLeft: number;
}

export interface RaceRun {
  runs: RunOut[]; // in finishing order
  frames: Frame[]; // only when recording
  events: RaceEvent[];
  fractions: number[]; // leader's times at each quarter-mile, then the final time
  course: Course;
  duration: number;
  photo: boolean; // first two within a quarter length
}

export interface SimOptions {
  record?: boolean;
  dt?: number;
}

export function styleOf(ab: Ability): Style {
  if (ab.early > 0.72) return 'front';
  if (ab.early > 0.52) return 'press';
  if (ab.early > 0.3) return 'stalk';
  return 'close';
}

const isWet = (g: Going) => g === 'sloppy' || g === 'muddy' || g === 'soft';
const goingSpeed: Record<Going, number> = { fast: 1, good: 0.995, sloppy: 0.99, muddy: 0.985, firm: 1, soft: 0.982 };

/** How well this horse suits today: a multiplier on its cruising speed. */
export function suitability(h: Horse, spec: Pick<RaceSpec, 'surface' | 'going' | 'dist'>, jockey?: Person, trainer?: Person): number {
  const ab = h.ab;
  let m = 1;
  m += 0.011 * (spec.surface === 'turf' ? ab.turf : ab.dirt);
  if (isWet(spec.going)) m += 0.01 * ab.wet;
  // distance: speed horses lose a little at long trips, stayers a little short
  const d = spec.dist - ab.dist;
  m -= 0.0016 * d * d * (d > 0 ? 1.15 - ab.stamina * 0.7 : 0.8);
  m += 0.006 * h.fitness;
  if (jockey) m += 0.0028 * jockey.skill;
  if (trainer) m += 0.002 * trainer.skill;
  return m;
}

interface R {
  i: number;
  post: number;
  ab: Ability;
  style: Style;
  vc: number; // today's cruise speed
  vk: number; // today's top speed
  x: number;
  lane: number;
  v: number;
  energy: number; // metres of cruising left
  cap: number;
  done: boolean;
  time: number;
  blockedT: number;
  checked: boolean;
  breakDelay: number;
  stumble: number; // time remaining of a stumble slowdown
  wideSum: number;
  wideN: number;
  calls: number[];
  noise: number;
  prefLane: number;
  comfort: number; // the lane this horse settles in when it can
  lastPos: number;
  skill: number;
  kickAt: number;
  want: number;
  baseEarly: number;
  baseMid: number;
  baseMove: number;
}

/** Run one race. `inputs` in post order. */
export function simulate(spec: RaceSpec, venue: Venue, inputs: RunnerIn[], seed: number, opts: SimOptions = {}): RaceRun {
  const r: Rng = rng(seed);
  const course = makeCourse(venue, spec.surface, spec.dist);
  const D = course.dist;
  const dt = opts.dt ?? DT;
  const n = inputs.length;
  const goingM = goingSpeed[spec.going] * (spec.surface === 'turf' ? 1.004 : 1);
  // races get slower per furlong as they get longer (about 17.4 m/s at six furlongs, 16.6 at ten)
  const dd = spec.dist - 6;
  const paceM = 1.022 - 0.018 * dd + 0.0012 * dd * dd;

  const rs: R[] = inputs.map((inp, i) => {
    const ab = inp.horse.ab;
    const sd = 0.009 + 0.018 * (1 - ab.consistency);
    const form = normal(r, 1, sd);
    const vc = ab.cruise * suitability(inp.horse, spec, inp.jockey, inp.trainer) * goingM * paceM * form;
    const st = styleOf(ab);
    // stamina budget in metres of cruising: about the race distance at the horse's best trip,
    // less when the race is longer than that, a little more when it is shorter
    const best = ab.dist * FURLONG;
    const over = Math.max(0, (D - best) / best);
    const under = Math.max(0, (best - D) / best);
    const cap = D * (1.035 + 0.05 * ab.stamina - 0.16 * over + 0.05 * under);
    const bad = r() > 0.55 + 0.45 * ab.gate;
    const breakDelay = (bad ? 0.15 + r() * 0.45 : r() * 0.12) * (1.2 - 0.4 * ab.early);
    return {
      i,
      post: inp.post,
      ab,
      style: st,
      vc,
      vk: vc + ab.kick * paceM * (0.92 + 0.16 * r()),
      x: 0,
      lane: i * 1.0 + (n > 10 ? 0 : 0.2),
      v: 0,
      energy: cap,
      cap,
      done: false,
      time: 0,
      blockedT: 0,
      checked: false,
      breakDelay,
      stumble: r() < 0.012 * (1.2 - ab.gate) ? 1.2 + r() : 0,
      wideSum: 0,
      wideN: 0,
      calls: [],
      noise: 0,
      prefLane: i,
      comfort: 0.2 + r() * 1.0,
      lastPos: i + 1,
      skill: inp.jockey.skill,
      kickAt: D - Math.min(course.stretch * (0.8 + 0.5 * ab.kick), D * 0.34), // big finishers go sooner
      want: { front: 0.3, press: 1.3, stalk: 2.5, close: 3.7 }[st] * (n / 10 + 0.3),
      baseEarly: { front: 1.012, press: 1.004, stalk: 0.998, close: 0.993 }[st],
      baseMid: { front: 1.0, press: 1.0, stalk: 0.998, close: 0.996 }[st],
      baseMove: { front: 1.0, press: 1.004, stalk: 1.006, close: 1.008 }[st],
    };
  });
  // fields are closer on the day than on paper: pull everyone a little toward the field's average
  const SPREAD = 0.75;
  const meanVc = rs.reduce((acc, q) => acc + q.vc, 0) / n;
  for (const q of rs) {
    const nv = meanVc + (q.vc - meanVc) * SPREAD;
    q.vk += nv - q.vc;
    q.vc = nv;
  }
  const homeAt = D - Math.min(course.stretch + 0.6 * Math.PI * course.R, D * 0.42); // the turn for home
  const pos = new Int32Array(n); // index of each runner in the running order

  const events: RaceEvent[] = [];
  const frames: Frame[] = [];
  const callX = [Math.min(110, D * 0.08), D * 0.25, D * 0.5, D - FURLONG, D];
  const fracMarks: number[] = [];
  for (let m = 2 * FURLONG; m < D - 1; m += 2 * FURLONG) fracMarks.push(m);
  const fractions: number[] = [];
  let t = 0;
  let leader = -1;
  let finished = 0;
  const order: number[] = rs.map((_, i) => i);

  for (const q of rs) {
    if (q.breakDelay > 0.35) events.push({ t: 0, type: 'slow', post: q.post, x: 0 });
    if (q.stumble > 0) events.push({ t: 0.4, type: 'stumble', post: q.post, x: 0 });
  }

  const record = () => {
    if (!opts.record) return;
    const f: Frame = { t, x: new Float32Array(n), lane: new Float32Array(n), v: new Float32Array(n), e: new Float32Array(n) };
    for (const q of rs) {
      f.x[q.i] = q.x;
      f.lane[q.i] = q.lane;
      f.v[q.i] = q.v;
      f.e[q.i] = q.energy / q.cap;
    }
    frames.push(f);
  };
  record();

  const maxT = D / 12 + 30;
  while (finished < n && t < maxT) {
    // running order by distance (finished runners keep their finishing order)
    order.sort((a, b) => (rs[b].done ? 1e6 - rs[b].time : rs[b].x) - (rs[a].done ? 1e6 - rs[a].time : rs[a].x));
    const lead = rs[order[0]];
    const leadX = lead.x;
    for (let k = 0; k < n; k++) pos[order[k]] = k;

    for (let oi = 0; oi < n; oi++) {
      const q = rs[order[oi]];
      if (q.done) continue;
      const f = q.x / D;
      const toGo = D - q.x;
      const u = course.start + q.x;
      const seg = segment(course, u);

      // ------------------------------------------------ desired speed
      // The leader sets the pace; everyone else races to hold a preferred gap behind it, so a hot
      // pace taxes the whole field and a slow one suits the speed. Big finishers go in the stretch.
      let target: number;
      const gapLen = (leadX - q.x) / LENGTH_M;
      const kickAt = q.kickAt;
      const want = q.want;
      let duel = false;
      if (t < q.breakDelay) target = 0;
      else if (q.x < 70) target = q.vc * (1.02 + 0.035 * q.ab.early);
      else if (q.x < kickAt) {
        const early = q.x < D * 0.3;
        const moving = q.x >= homeAt;
        if (order[0] === q.i) {
          // on the lead: speed horses press on early; anyone else in front just cruises. Pressed by
          // another speed horse, the leader fights back and the pace heats up for both.
          const second = rs[order[1]];
          const pressed = second && !second.done && second.style === 'front' && (q.x - second.x) / LENGTH_M < 1.2 && !moving;
          target = q.vc * (early ? (q.style === 'front' ? 1.008 + 0.012 * q.ab.early : 1.0) : moving ? 1.004 : 0.998) * (pressed ? 1.01 : 1);
          if (pressed) duel = true;
        } else if (q.style === 'front' && gapLen < 1.6 && !moving) {
          // a speed duel: take the leader on, and both pay for it later
          duel = true;
          target = lead.v * 1.006;
        } else {
          // everyone else runs their own even race, adjusting gently to stay in touch
          const own = q.vc * (early ? q.baseEarly : moving ? q.baseMove : q.baseMid);
          const g = moving ? want * 0.5 : want;
          const k = (gapLen - g) / 40;
          const lim = moving ? 0.008 : 0.012;
          target = own * (1 + Math.max(-lim, Math.min(lim, k)));
        }
      } else target = q.vk;
      if (q.x >= 70) {
        // energy: the sustainable pace for the rest of the trip. Riders ask for only a little more
        // than that before the stretch (speed horses a little more early on), then ride to it.
        const sus = q.vc * Math.pow(Math.max(0, q.energy) / Math.max(30, toGo), 1 / COST_EXP);
        if (q.x >= kickAt) target = Math.min(target, Math.max(sus * (1.0 + 0.012 * q.skill), q.vc * 0.93));
        else target = Math.min(target, sus * (duel ? 1.045 : q.style === 'front' && q.x < D * 0.3 ? 1.025 : 1.006 + 0.005 * q.skill));
        if (q.energy <= 0) target = Math.min(target, q.vc * (0.95 - 0.03 * Math.min(1, -q.energy / 120)));
        if (f > 0.55 && q.energy < q.cap * 0.06 && q.v > q.vc * 0.96 && r() < 0.002) events.push({ t, type: 'fade', post: q.post, x: q.x });
      }
      if (q.stumble > 0 && t > 0.3) {
        target *= 0.55;
        q.stumble -= dt;
      }
      // a little life in every stride
      q.noise += ((r() + r() + r() - 1.5) * 2 * 0.004 - q.noise) * 0.08;
      target *= 1 + q.noise;

      // ------------------------------------------------ traffic
      q.checked = false;
      // neighbours come from the running order: only horses within a few lengths matter
      let ahead: R | null = null;
      let aheadGap = Infinity;
      const me = pos[q.i];
      for (let j = me - 1; j >= 0; j--) {
        const o = rs[order[j]];
        const gx = o.x - q.x;
        if (gx > LENGTH_M * 1.25) break;
        if (o.done || gx <= 0) continue;
        if (Math.abs(o.lane - q.lane) < 0.75 && gx < aheadGap) {
          ahead = o;
          aheadGap = gx;
        }
      }
      const free = (ln: number) => {
        if (ln < 0 || ln > 12) return false;
        for (let j = me - 1; j >= 0; j--) {
          const o = rs[order[j]];
          const gx = o.x - q.x;
          if (gx >= LENGTH_M * 1.1) break;
          if (!o.done && Math.abs(o.lane - ln) < 0.8) return false;
        }
        for (let j = me + 1; j < n; j++) {
          const o = rs[order[j]];
          const gx = o.x - q.x;
          if (gx <= -LENGTH_M * 0.7) break;
          if (!o.done && Math.abs(o.lane - ln) < 0.8) return false;
        }
        return true;
      };
      const stretchRun = q.x > D - course.stretch - 40;
      if (ahead && target > ahead.v * 1.002 && q.x > 60) {
        // go around: outside first in the stretch, for closers, and for speed wanting the lead;
        // otherwise take the inside if the rail opens up
        const out = free(q.lane + 1);
        const inn = q.lane > 0.5 && free(q.lane - 1);
        const preferOut = stretchRun || q.style === 'close' || q.style === 'front';
        const dir = preferOut ? (out ? 1 : inn ? -1 : 0) : inn ? -1 : out ? 1 : 0;
        if (dir !== 0) q.prefLane = Math.max(0, Math.min(12, q.lane + dir));
        else {
          target = Math.min(target, ahead.v * 0.998);
          if (toGo < D * 0.45) {
            q.checked = true;
            q.blockedT += dt;
          }
          if (q.blockedT > 0.8 && q.blockedT - dt <= 0.8 && toGo < D * 0.45) events.push({ t, type: 'blocked', post: q.post, other: ahead.post, x: q.x });
        }
      } else if (!ahead && !(stretchRun && q.style !== 'front')) {
        // save ground: drift back toward the horse's comfortable lane when the inside is clear
        if (q.lane > q.comfort + 0.3 && free(q.lane - 1)) q.prefLane = Math.max(q.comfort, q.lane - 1);
      }

      // ------------------------------------------------ move
      const acc = q.x < 60 ? 6 + 4 * q.ab.early : 1.6;
      const dv = target - q.v;
      q.v += Math.max(-2.6 * dt, Math.min(acc * dt, dv));
      q.v = Math.max(0, q.v);
      // lateral
      const dl = q.prefLane - q.lane;
      q.lane += Math.max(-1.4 * dt, Math.min(1.4 * dt, dl));
      if (q.x < 25) q.lane += 0; // straight out of the gate
      // ground: wide trips cost distance on the turns
      const ground = seg.turn ? course.R / (course.R + q.lane * LANE_M) : 1;
      const step = q.v * dt;
      q.x += step * ground;
      if (seg.turn) {
        q.wideSum += q.lane;
        q.wideN++;
      }
      // energy: cost rises steeply above cruise; drafting saves; checking wastes a little
      let cost = Math.pow(q.v / q.vc, COST_EXP);
      // shelter: tucked in behind horses saves real effort; the leader breaks the wind
      let shelter = 1;
      for (let j = me - 1; j >= 0; j--) {
        const o = rs[order[j]];
        const gx = o.x - q.x;
        if (gx >= LENGTH_M * 2.8) break;
        if (!o.done && gx > 0.3 && Math.abs(o.lane - q.lane) < 1.1) shelter = Math.min(shelter, 0.89 + 0.04 * (gx / (LENGTH_M * 2.8)));
      }
      cost *= shelter;
      if (q.checked) cost *= 1.04;
      q.energy -= step * cost;

      // calls
      while (q.calls.length < callX.length - 1 && q.x >= callX[q.calls.length]) q.calls.push(-1); // filled below
      if (q.x >= D) {
        const over = (q.x - D) / Math.max(0.1, step * ground);
        q.time = t + dt * (1 - over);
        q.done = true;
        finished++;
      }
    }

    // positions at the calls (by distance when each runner passes the call)
    for (let c = 0; c < callX.length - 1; c++) {
      for (const q of rs) {
        if (q.calls[c] === -1) {
          let pos = 1;
          for (const o of rs) if (o !== q && (o.x > q.x || (o.done && !q.done))) pos++;
          q.calls[c] = pos;
        }
      }
    }
    // fractions: the leader's time at each quarter mile
    while (fracMarks.length && lead.x >= fracMarks[0]) {
      fractions.push(t);
      fracMarks.shift();
    }
    // lead changes and big moves, for the call
    if (order[0] !== leader && t > 2) {
      if (leader >= 0) events.push({ t, type: 'lead', post: rs[order[0]].post, other: rs[leader].post, x: leadX });
      leader = order[0];
    } else if (leader < 0) leader = order[0];
    if (Math.round(t / dt) % 30 === 0) {
      order.forEach((qi, k) => {
        const q = rs[qi];
        if (!q.done && q.x > D * 0.35 && q.lastPos - (k + 1) >= 3) events.push({ t, type: 'move', post: q.post, x: q.x });
        q.lastPos = k + 1;
      });
    }
    t += dt;
    record();
  }

  // results
  const fin = [...rs].sort((a, b) => a.time - b.time);
  const win = fin[0];
  const vWin = D / win.time;
  const runs: RunOut[] = fin.map((q, k) => ({
    post: q.post,
    time: q.time,
    calls: [...q.calls.slice(0, 4).map((c) => (c < 0 ? n : c)), k + 1],
    pos: k + 1,
    beaten: ((q.time - win.time) * vWin) / LENGTH_M,
    wide: q.wideN ? q.wideSum / q.wideN : 0,
    blocked: q.blockedT,
    energyLeft: q.energy / q.cap,
  }));
  fractions.push(win.time);
  events.push({ t: win.time, type: 'finish', post: win.post, other: fin[1]?.post, x: D });
  events.sort((a, b) => a.t - b.t);
  return { runs, frames, events, fractions, course, duration: t, photo: fin.length > 1 && runs[1].beaten < 0.25 };
}
