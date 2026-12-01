// The simulation: marbles moving at a fixed step with continuous collision against the walls and the convex
// panes, damage and breaking, special panes, charm effects, the end of a volley, the glass sliding down, and the
// window sliding back up when it reaches the sill. It is deterministic, so the bots in scripts/ play the same game.
import { pointInConvex, type V } from './geom';
import { lvl, type Charms } from './charms';
import { CELL, TOP, type PaneKind, type PaneSpec } from './glass';
import { Rng } from './rng';

export const W = 360;
export const H = 640;
export const CEIL = 0;
export const FLOOR = 598;
export const SILL = 542;
export const SPEED = 720;
export const DT = 1 / 240;
export const R0 = 5;
const MIN_VY = 0.12;
const GRAV = 900;
const G = 40;
const GX = Math.ceil(W / G);
const GY0 = -80;
const GY = Math.ceil((H - GY0) / G);
const SPARK_CAP = 160;
export const MIN_ANGLE = (8 * Math.PI) / 180;
export const BIG_R = [0, 1.5, 3, 4.5];
export const LIGHT = 4;
const SPENT_GRAV = 1500;

export interface Pane {
  id: number;
  pts: V[];
  nx: number[];
  ny: number[];
  cx: number;
  cy: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  key: string;
  hex: string;
  hp: number;
  maxHp: number;
  kind: PaneKind;
  bg: boolean;
  tone: number;
  alive: boolean;
  stamp: number;
}

export type MarbleKind = 'main' | 'spark' | 'rainbow';
export type Look = 'plain' | 'iron' | 'gold' | 'prism';

export interface Marble {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  kind: MarbleKind;
  look: Look;
  state: 'wait' | 'fly' | 'landed' | 'home' | 'gone';
  at: number;
  bounces: number;
  prism: number;
  hits: number;
  /** Glow left: each pane it hits uses one. With none left it fades, falls, and passes through the glass. */
  light: number;
  maxLight: number;
}

export interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hex: string;
  alive: boolean;
}

export type Cause = 'marble' | 'spark' | 'kin' | 'fire' | 'sun' | 'bell' | 'rain' | 'greatbell';

interface Pending {
  at: number;
  pane: number;
  dmg: number;
  cause: Cause;
}

export type Ev =
  | { e: 'launch'; i: number; n: number; x: number }
  | { e: 'hit'; p: Pane; x: number; y: number; dmg: number; broke: boolean; cause: Cause; crit: boolean }
  | { e: 'break'; p: Pane; x: number; y: number; dx: number; dy: number; combo: number; cause: Cause }
  | { e: 'wall'; x: number; y: number }
  | { e: 'land'; x: number; first: boolean; kind: MarbleKind }
  | { e: 'spring'; x: number }
  | { e: 'split'; x: number; y: number; n: number; kind: 'twin' | 'prism' | 'pane' }
  | { e: 'kin'; x0: number; y0: number; x1: number; y1: number; hex: string }
  | { e: 'fire'; x: number; y: number; r: number; hex: string }
  | { e: 'sun'; x: number; y: number; r: number }
  | { e: 'bell'; x: number; y: number; hex: string; n: number }
  | { e: 'greatbell'; n: number }
  | { e: 'seed'; x: number; y: number }
  | { e: 'fade'; x: number; y: number }
  | { e: 'end'; combo: number; hits: number; score: number }
  | { e: 'creep'; dy: number; near: boolean }
  | { e: 'slip'; dy: number }
  | { e: 'clear'; x: number; y: number };

export interface WorldInit {
  panes: PaneSpec[];
  marbles: number;
  charms: Charms;
  creep: number;
  seed: number;
  launcherX?: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function clampAngle(a: number): number {
  return clamp(a, MIN_ANGLE, Math.PI - MIN_ANGLE);
}

export class World {
  panes: Pane[] = [];
  marbles: Marble[] = [];
  drops: Drop[] = [];
  events: Ev[] = [];
  charms: Charms;
  rng: Rng;
  /** Marbles owned. */
  count: number;
  /** Seeds broken this volley: they join at the end of it. */
  gained = 0;
  launcherX = W / 2;
  nextX: number | null = null;
  state: 'aim' | 'fly' | 'clear' = 'aim';
  time = 0;
  volleyT = 0;
  volley = 0;
  slips = 0;
  combo = 0;
  hits = 0;
  score = 0;
  volleyScore = 0;
  bestCombo = 0;
  breaks = 0;
  alive = 0;
  creep: number;
  /** How far the glass has moved since it was cut (for drawing things that move with it). */
  offsetY = 0;
  private pending: Pending[] = [];
  private grid: number[][] = [];
  private stampN = 1;
  private nextId = 1;
  // the result of the last cast
  private hT = 0;
  private hNx = 0;
  private hNy = 0;
  private hPane: Pane | null = null;
  private hWall = 0;

  constructor(init: WorldInit) {
    this.rng = new Rng(init.seed);
    this.charms = { ...init.charms };
    this.count = init.marbles;
    this.creep = init.creep;
    if (init.launcherX !== undefined) this.launcherX = init.launcherX;
    init.panes.forEach((s, id) => {
      const pts = s.pts.map((p) => ({ x: p.x, y: p.y }));
      this.panes.push(this.makePane(id, pts, s));
    });
    this.alive = this.panes.length;
    this.rebuildGrid();
  }

  private makePane(id: number, pts: V[], s: PaneSpec): Pane {
    let cx = 0;
    let cy = 0;
    for (const p of pts) {
      cx += p.x;
      cy += p.y;
    }
    cx /= pts.length;
    cy /= pts.length;
    const nx: number[] = [];
    const ny: number[] = [];
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      let ex = b.y - a.y;
      let ey = -(b.x - a.x);
      const len = Math.hypot(ex, ey) || 1;
      ex /= len;
      ey /= len;
      if (ex * (cx - a.x) + ey * (cy - a.y) > 0) {
        ex = -ex;
        ey = -ey;
      }
      nx.push(ex);
      ny.push(ey);
      x0 = Math.min(x0, a.x);
      y0 = Math.min(y0, a.y);
      x1 = Math.max(x1, a.x);
      y1 = Math.max(y1, a.y);
    }
    return { id, pts, nx, ny, cx, cy, x0, y0, x1, y1, key: s.key, hex: s.hex, hp: s.hp, maxHp: s.hp, kind: s.kind, bg: s.bg, tone: s.tone, alive: true, stamp: 0 };
  }

  // ---- broadphase ----

  private rebuildGrid() {
    this.grid = Array.from({ length: GX * GY }, () => []);
    for (const p of this.panes) {
      if (!p.alive) continue;
      const i0 = clamp(Math.floor(p.x0 / G), 0, GX - 1);
      const i1 = clamp(Math.floor(p.x1 / G), 0, GX - 1);
      const j0 = clamp(Math.floor((p.y0 - GY0) / G), 0, GY - 1);
      const j1 = clamp(Math.floor((p.y1 - GY0) / G), 0, GY - 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.grid[j * GX + i].push(p.id);
    }
  }

  private paneAt(x: number, y: number): Pane | null {
    const i = Math.floor(x / G);
    const j = Math.floor((y - GY0) / G);
    if (i < 0 || i >= GX || j < 0 || j >= GY) return null;
    for (const id of this.grid[j * GX + i]) {
      const p = this.panes[id];
      if (p.alive && x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1 && pointInConvex(p.pts, x, y)) return p;
    }
    return null;
  }

  // ---- collision ----

  /** Earliest contact of a moving circle within tmax seconds: walls, ceiling, floor, or a pane edge or corner. */
  private cast(px: number, py: number, vx: number, vy: number, r: number, tmax: number, glass = true): boolean {
    let best = tmax;
    let found = false;
    this.hPane = null;
    this.hWall = 0;
    if (vx < 0) {
      const t = Math.max(0, (px - r) / -vx);
      if (t < best) {
        best = t;
        found = true;
        this.hWall = 1;
        this.hNx = 1;
        this.hNy = 0;
      }
    } else if (vx > 0) {
      const t = Math.max(0, (W - r - px) / vx);
      if (t < best) {
        best = t;
        found = true;
        this.hWall = 2;
        this.hNx = -1;
        this.hNy = 0;
      }
    }
    if (vy < 0) {
      const t = Math.max(0, (py - r - CEIL) / -vy);
      if (t < best) {
        best = t;
        found = true;
        this.hWall = 3;
        this.hNx = 0;
        this.hNy = 1;
      }
    } else if (vy > 0) {
      const t = Math.max(0, (FLOOR - r - py) / vy);
      if (t < best) {
        best = t;
        found = true;
        this.hWall = 4;
        this.hNx = 0;
        this.hNy = -1;
      }
    }
    if (!glass) {
      this.hT = best;
      return found;
    }
    const ex = px + vx * best;
    const ey = py + vy * best;
    const bx0 = Math.min(px, ex) - r;
    const by0 = Math.min(py, ey) - r;
    const bx1 = Math.max(px, ex) + r;
    const by1 = Math.max(py, ey) + r;
    const i0 = clamp(Math.floor(bx0 / G), 0, GX - 1);
    const i1 = clamp(Math.floor(bx1 / G), 0, GX - 1);
    const j0 = clamp(Math.floor((by0 - GY0) / G), 0, GY - 1);
    const j1 = clamp(Math.floor((by1 - GY0) / G), 0, GY - 1);
    const stamp = ++this.stampN;
    const s2 = vx * vx + vy * vy;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        for (const id of this.grid[j * GX + i]) {
          const p = this.panes[id];
          if (!p.alive || p.stamp === stamp) continue;
          p.stamp = stamp;
          if (p.x1 < bx0 || p.x0 > bx1 || p.y1 < by0 || p.y0 > by1) continue;
          const pts = p.pts;
          const n = pts.length;
          for (let k = 0; k < n; k++) {
            const nx = p.nx[k];
            const ny = p.ny[k];
            const vn = vx * nx + vy * ny;
            if (vn >= -1e-9) continue;
            const a = pts[k];
            const d = (px - a.x) * nx + (py - a.y) * ny;
            if (d < 0) continue;
            let t = (d - r) / -vn;
            if (t < 0) t = 0;
            if (t >= best) continue;
            const b = pts[(k + 1) % n];
            const cx = px + vx * t - a.x;
            const cy = py + vy * t - a.y;
            const qx = b.x - a.x;
            const qy = b.y - a.y;
            const s = (cx * qx + cy * qy) / (qx * qx + qy * qy);
            if (s < 0 || s > 1) continue;
            best = t;
            found = true;
            this.hPane = p;
            this.hWall = 0;
            this.hNx = nx;
            this.hNy = ny;
          }
          for (let k = 0; k < n; k++) {
            const q = pts[k];
            const wx = px - q.x;
            const wy = py - q.y;
            const hb = wx * vx + wy * vy;
            if (hb >= 0) continue;
            const c = wx * wx + wy * wy - r * r;
            let t: number;
            if (c <= 0) t = 0;
            else {
              const disc = hb * hb - s2 * c;
              if (disc < 0) continue;
              t = (-hb - Math.sqrt(disc)) / s2;
            }
            if (t >= best || t < 0) continue;
            const cx = wx + vx * t;
            const cy = wy + vy * t;
            const len = Math.hypot(cx, cy) || 1;
            best = t;
            found = true;
            this.hPane = p;
            this.hWall = 0;
            this.hNx = cx / len;
            this.hNy = cy / len;
          }
        }
      }
    this.hT = best;
    return found;
  }

  // ---- the turn ----

  aimRadius(): number {
    return R0 + BIG_R[lvl(this.charms, 'big')];
  }

  /** The aiming line: the path from the launcher through up to `bounces` bounces (nothing breaks). */
  trace(angle: number, bounces: number): V[] {
    const a = clampAngle(angle);
    const r = this.aimRadius();
    let x = this.launcherX;
    let y = FLOOR - r;
    let vx = Math.cos(a) * SPEED;
    let vy = -Math.sin(a) * SPEED;
    const pts: V[] = [{ x, y }];
    for (let b = 0; b <= bounces; b++) {
      if (!this.cast(x, y, vx, vy, r, 4)) break;
      x += vx * this.hT;
      y += vy * this.hT;
      pts.push({ x, y });
      if (this.hWall === 4) break;
      const dn = vx * this.hNx + vy * this.hNy;
      vx -= 2 * dn * this.hNx;
      vy -= 2 * dn * this.hNy;
    }
    return pts;
  }

  fire(angle: number): boolean {
    if (this.state !== 'aim') return false;
    const a = clampAngle(angle);
    this.state = 'fly';
    this.volleyT = 0;
    this.combo = 0;
    this.hits = 0;
    this.volleyScore = 0;
    this.nextX = null;
    this.marbles = [];
    this.drops = [];
    this.pending = [];
    const n = this.count;
    const interval = n <= 12 ? 0.075 : Math.max(0.035, 0.9 / n);
    const r = this.aimRadius();
    const c = this.charms;
    const ironEvery = [0, 4, 3, 2][lvl(c, 'iron')];
    const golds = lvl(c, 'gold');
    const prisms = lvl(c, 'prism') >= 2 ? 2 : lvl(c, 'prism');
    const prismN = lvl(c, 'prism') >= 3 ? 7 : 5;
    const springs = lvl(c, 'springs');
    const light = LIGHT + 2 * lvl(c, 'lantern');
    for (let i = 0; i < n; i++) {
      const m: Marble = {
        id: this.nextId++,
        x: this.launcherX,
        y: FLOOR - r,
        vx: Math.cos(a) * SPEED,
        vy: -Math.sin(a) * SPEED,
        r,
        dmg: 1,
        kind: 'main',
        look: 'plain',
        state: 'wait',
        at: i * interval,
        bounces: springs >= 3 ? 2 : springs === 2 ? 1 : springs === 1 && i % 2 === 0 ? 1 : 0,
        prism: 0,
        hits: 0,
        light,
        maxLight: light,
      };
      if (i < prisms) {
        m.prism = prismN;
        m.look = 'prism';
      }
      if (ironEvery && i % ironEvery === ironEvery - 1) {
        m.dmg = 2;
        m.look = 'iron';
      }
      if (i >= n - golds) {
        m.dmg = 3;
        m.look = 'gold';
      }
      this.marbles.push(m);
    }
    return true;
  }

  /** One fixed step of DT seconds. */
  step() {
    if (this.state !== 'fly') return;
    this.time += DT;
    this.volleyT += DT;
    let i = 0;
    for (const m of this.marbles) {
      if (m.state === 'wait' && this.volleyT >= m.at) {
        m.state = 'fly';
        this.events.push({ e: 'launch', i, n: this.count, x: m.x });
      }
      if (m.kind === 'main') i++;
    }
    const n = this.marbles.length;
    for (let k = 0; k < n; k++) {
      const m = this.marbles[k];
      if (m.state === 'fly') this.move(m, DT);
      if (this.state !== 'fly') return;
    }
    if (this.drops.length) this.stepDrops();
    if (this.state !== 'fly') return;
    if (this.pending.length) this.stepPending();
    if (this.state !== 'fly') return;
    if (this.volleyT > 45) this.recall();
    else if (this.done()) this.endVolley();
  }

  private done(): boolean {
    if (this.pending.length || this.drops.length) return false;
    for (const m of this.marbles) if (m.state === 'wait' || m.state === 'fly') return false;
    return true;
  }

  private move(m: Marble, dt: number) {
    let rem = dt;
    const spent = m.light <= 0;
    if (spent) m.vy += SPENT_GRAV * dt;
    for (let it = 0; it < 10 && rem > 0; it++) {
      if (!this.cast(m.x, m.y, m.vx, m.vy, m.r, rem, !spent)) {
        m.x += m.vx * rem;
        m.y += m.vy * rem;
        return;
      }
      const t = this.hT;
      m.x += m.vx * t;
      m.y += m.vy * t;
      rem -= t;
      const nx = this.hNx;
      const ny = this.hNy;
      if (this.hWall === 4) {
        if (m.bounces > 0 && !spent) {
          m.bounces--;
          m.vy = -Math.abs(m.vy);
          this.events.push({ e: 'spring', x: m.x });
          continue;
        }
        this.land(m);
        return;
      }
      if (this.hWall) {
        if (spent) {
          const dn = m.vx * nx + m.vy * ny;
          m.vx -= 2 * dn * nx;
          m.vy -= 2 * dn * ny;
          continue;
        }
        this.reflect(m, nx, ny);
        this.events.push({ e: 'wall', x: m.x, y: m.y });
        continue;
      }
      const p = this.hPane!;
      const pass = this.hitPane(m, p, nx, ny);
      if (this.state !== 'fly') return;
      if (!pass) this.reflect(m, nx, ny);
    }
  }

  private reflect(m: { vx: number; vy: number }, nx: number, ny: number) {
    const dn = m.vx * nx + m.vy * ny;
    m.vx -= 2 * dn * nx;
    m.vy -= 2 * dn * ny;
    // never let a marble run flat forever
    const s = Math.hypot(m.vx, m.vy);
    if (Math.abs(m.vy) < MIN_VY * s) {
      const vy = (m.vy < 0 ? -1 : 1) * MIN_VY * s;
      const vx = (m.vx < 0 ? -1 : 1) * Math.sqrt(s * s - vy * vy);
      m.vx = vx;
      m.vy = vy;
    }
  }

  private hitPane(m: Marble, p: Pane, nx: number, ny: number): boolean {
    const c = this.charms;
    let dmg = m.dmg;
    let crit = false;
    const dl = lvl(c, 'diamond');
    if (dl >= 2 && this.rng.chance(dl === 2 ? 0.25 : 0.5)) {
      dmg *= 2;
      crit = true;
    }
    m.hits++;
    m.light--;
    this.hits++;
    const hx = m.x - nx * m.r;
    const hy = m.y - ny * m.r;
    const broke = this.damage(p, dmg, m.kind === 'main' ? 'marble' : 'spark', hx, hy, m.vx, m.vy, crit);
    if (this.state !== 'fly') return true;
    const dn = m.vx * nx + m.vy * ny;
    const rvx = m.vx - 2 * dn * nx;
    const rvy = m.vy - 2 * dn * ny;
    if (m.prism > 0 && m.hits === 1) {
      const k = m.prism;
      m.prism = 0;
      const base = Math.atan2(rvy, rvx);
      for (let s = 0; s < k; s++) {
        const a = base + (s / (k - 1) - 0.5) * 1.9;
        this.spawn(m.x, m.y, Math.cos(a), Math.sin(a), 'rainbow');
      }
      this.events.push({ e: 'split', x: m.x, y: m.y, n: k, kind: 'prism' });
    }
    if (broke && m.kind === 'main') {
      const tl = lvl(c, 'twin');
      if (tl && this.rng.chance([0, 1 / 3, 2 / 3, 1][tl])) {
        const pass = lvl(c, 'diamond') >= 1;
        const base = pass ? Math.atan2(m.vy, m.vx) : Math.atan2(rvy, rvx);
        const a = base + (this.rng.chance(0.5) ? 1 : -1) * this.rng.range(0.25, 0.5);
        this.spawn(m.x, m.y, Math.cos(a), Math.sin(a), 'spark');
        this.events.push({ e: 'split', x: m.x, y: m.y, n: 1, kind: 'twin' });
      }
    }
    const bl = lvl(c, 'bell');
    if (bl) {
      const every = [0, 40, 30, 20][bl];
      if (this.hits % every === 0) this.greatBell();
    }
    if (m.light <= 0) {
      // out of glow: it lets go and falls through the glass
      this.events.push({ e: 'fade', x: m.x, y: m.y });
      return true;
    }
    return broke && lvl(c, 'diamond') >= 1;
  }

  private spawn(x: number, y: number, dx: number, dy: number, kind: MarbleKind) {
    let sparks = 0;
    for (const m of this.marbles) if (m.kind !== 'main' && m.state === 'fly') sparks++;
    if (sparks >= SPARK_CAP) return;
    const r = kind === 'rainbow' ? 4 : Math.max(4, this.aimRadius() - 1);
    // never start a spark inside glass
    if (this.paneAt(x, y)) return;
    this.marbles.push({
      id: this.nextId++,
      x,
      y,
      vx: dx * SPEED,
      vy: dy * SPEED,
      r,
      dmg: 1,
      kind,
      look: 'plain',
      state: 'fly',
      at: 0,
      bounces: 0,
      prism: 0,
      hits: 0,
      light: kind === 'rainbow' ? 2 : 3,
      maxLight: kind === 'rainbow' ? 2 : 3,
    });
  }

  /** Damages a pane; returns whether it broke. */
  private damage(p: Pane, dmg: number, cause: Cause, x: number, y: number, dx: number, dy: number, crit = false): boolean {
    if (!p.alive) return false;
    p.hp -= dmg;
    const broke = p.hp <= 0;
    this.events.push({ e: 'hit', p, x, y, dmg, broke, cause, crit });
    this.add(10);
    if (broke) this.breakPane(p, cause, x, y, dx, dy);
    return broke;
  }

  private add(n: number) {
    this.score += n;
    this.volleyScore += n;
  }

  private breakPane(p: Pane, cause: Cause, x: number, y: number, dx: number, dy: number) {
    p.alive = false;
    this.alive--;
    this.breaks++;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.add(50 + 10 * (this.combo - 1));
    this.events.push({ e: 'break', p, x, y, dx, dy, combo: this.combo, cause });
    const c = this.charms;
    const t = this.time;
    if (p.kind === 'seed') {
      this.gained++;
      this.add(100);
      this.events.push({ e: 'seed', x: p.cx, y: p.cy });
    } else if (p.kind === 'sun') {
      this.add(100);
      const R = CELL * 1.8;
      this.events.push({ e: 'sun', x: p.cx, y: p.cy, r: R });
      for (const q of this.panes) {
        if (!q.alive) continue;
        const d = Math.hypot(q.cx - p.cx, q.cy - p.cy);
        if (d <= R) this.pending.push({ at: t + 0.03 + d / 1400, pane: q.id, dmg: 2, cause: 'sun' });
      }
    } else if (p.kind === 'prism') {
      this.add(100);
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * Math.PI * 2 + 0.3;
        this.spawn(p.cx, p.cy, Math.cos(a), Math.sin(a), 'rainbow');
      }
      this.events.push({ e: 'split', x: p.cx, y: p.cy, n: 6, kind: 'pane' });
    } else if (p.kind === 'bell') {
      this.add(100);
      let n = 0;
      for (const q of this.panes) {
        if (!q.alive || q.key !== p.key) continue;
        const d = Math.hypot(q.cx - p.cx, q.cy - p.cy);
        this.pending.push({ at: t + 0.06 + d / 900, pane: q.id, dmg: 1, cause: 'bell' });
        n++;
      }
      this.events.push({ e: 'bell', x: p.cx, y: p.cy, hex: p.hex, n });
    }
    const kl = lvl(c, 'kin');
    if (kl) {
      const near: [number, Pane][] = [];
      for (const q of this.panes) if (q.alive && q.key === p.key) near.push([Math.hypot(q.cx - p.cx, q.cy - p.cy), q]);
      near.sort((a, b) => a[0] - b[0]);
      for (let k = 0; k < Math.min(kl, near.length); k++) {
        const q = near[k][1];
        this.pending.push({ at: t + 0.09 + k * 0.03, pane: q.id, dmg: 1, cause: 'kin' });
        this.events.push({ e: 'kin', x0: p.cx, y0: p.cy, x1: q.cx, y1: q.cy, hex: p.hex });
      }
    }
    const rl = lvl(c, 'rain');
    for (let k = 0; k < rl; k++)
      this.drops.push({ x: p.cx + this.rng.range(-6, 6), y: p.cy, vx: this.rng.range(-45, 45), vy: this.rng.range(-80, 10), hex: p.hex, alive: true });
    const fl = lvl(c, 'fire');
    if (fl && this.rng.chance([0, 0.25, 0.5, 0.75][fl])) {
      const R = CELL * 1.3;
      this.events.push({ e: 'fire', x: p.cx, y: p.cy, r: R, hex: p.hex });
      for (const q of this.panes) {
        if (!q.alive) continue;
        if (Math.hypot(q.cx - p.cx, q.cy - p.cy) <= R) this.pending.push({ at: t + 0.07, pane: q.id, dmg: 1, cause: 'fire' });
      }
    }
    if (this.alive <= 0) this.clear(p.cx, p.cy);
  }

  private greatBell() {
    const live = this.panes.filter((p) => p.alive);
    this.rng.shuffle(live);
    const n = Math.min(6, live.length);
    for (let k = 0; k < n; k++) this.pending.push({ at: this.time + 0.05 + k * 0.04, pane: live[k].id, dmg: 1, cause: 'greatbell' });
    this.events.push({ e: 'greatbell', n });
  }

  private stepPending() {
    const due = this.pending.filter((q) => q.at <= this.time);
    if (!due.length) return;
    this.pending = this.pending.filter((q) => q.at > this.time);
    for (const q of due) {
      const p = this.panes[q.pane];
      if (p.alive) this.damage(p, q.dmg, q.cause, p.cx, p.cy, 0, 0);
      if (this.state !== 'fly') return;
    }
  }

  private stepDrops() {
    for (const d of this.drops) {
      if (!d.alive) continue;
      d.vy += GRAV * DT;
      d.x += d.vx * DT;
      d.y += d.vy * DT;
      if (d.x < 2 || d.x > W - 2) d.vx = -d.vx;
      if (d.y > FLOOR) {
        d.alive = false;
        continue;
      }
      const p = this.paneAt(d.x, d.y);
      if (p) {
        d.alive = false;
        this.damage(p, 1, 'rain', d.x, d.y, 0, 1);
        if (this.state !== 'fly') return;
      }
    }
    this.drops = this.drops.filter((d) => d.alive);
  }

  private land(m: Marble) {
    if (m.kind !== 'main') {
      m.state = 'gone';
      this.events.push({ e: 'land', x: m.x, first: false, kind: m.kind });
      return;
    }
    m.state = 'landed';
    m.y = FLOOR - m.r;
    let first = false;
    if (this.nextX === null) {
      this.nextX = clamp(m.x, 14, W - 14);
      first = true;
    }
    this.events.push({ e: 'land', x: m.x, first, kind: m.kind });
  }

  /** Calls every marble home and ends the volley. */
  recall() {
    if (this.state !== 'fly') return;
    for (const m of this.marbles) {
      if (m.state === 'wait' || m.state === 'fly') m.state = m.kind === 'main' ? 'home' : 'gone';
    }
    this.pending = [];
    this.drops = [];
    this.endVolley();
  }

  private endVolley() {
    this.volley++;
    this.events.push({ e: 'end', combo: this.combo, hits: this.hits, score: this.volleyScore });
    this.count += this.gained;
    this.gained = 0;
    if (this.nextX !== null) this.launcherX = this.nextX;
    this.shift(this.creep);
    const bottom = this.bottom();
    if (bottom > SILL) {
      this.events.push({ e: 'creep', dy: this.creep, near: true });
      let top = Infinity;
      for (const p of this.panes) if (p.alive) top = Math.min(top, p.y0);
      const up = top - TOP;
      this.shift(-up);
      this.slips++;
      this.events.push({ e: 'slip', dy: -up });
    } else {
      this.events.push({ e: 'creep', dy: this.creep, near: bottom + this.creep > SILL });
    }
    this.state = 'aim';
  }

  private clear(x: number, y: number) {
    this.state = 'clear';
    for (const m of this.marbles) {
      if (m.state === 'wait' || m.state === 'fly') m.state = m.kind === 'main' ? 'home' : 'gone';
    }
    this.count += this.gained;
    this.gained = 0;
    this.pending = [];
    this.drops = [];
    this.events.push({ e: 'clear', x, y });
  }

  /** The lowest edge of the glass still standing. */
  bottom(): number {
    let b = -Infinity;
    for (const p of this.panes) if (p.alive) b = Math.max(b, p.y1);
    return b;
  }

  private shift(dy: number) {
    if (!dy) return;
    for (const p of this.panes) {
      for (const q of p.pts) q.y += dy;
      p.cy += dy;
      p.y0 += dy;
      p.y1 += dy;
    }
    this.offsetY += dy;
    this.rebuildGrid();
  }

  takeEvents(): Ev[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  /** A copy for looking ahead (the bots): same glass, same marbles owned, its own random stream. */
  clone(seed: number): World {
    const w = Object.create(World.prototype) as World;
    Object.assign(w, this);
    w.rng = new Rng(seed);
    w.panes = this.panes.map((p) => ({ ...p, pts: p.pts.map((q) => ({ x: q.x, y: q.y })) }));
    w.marbles = [];
    w.drops = [];
    w.events = [];
    w.charms = { ...this.charms };
    w.pending = [];
    w.rebuildGrid();
    return w;
  }
}
