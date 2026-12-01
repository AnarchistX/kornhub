// Drawing: the chapel, the light the glass throws, the glass itself (one cached sprite per pane, redrawn when it
// cracks), shards and the glitter heap, marbles and their trails, the aiming line, and every effect.
import { FLOOR, H, SILL, W, type Ev, type Marble, type Pane, type World } from '../engine/world';
import type { ChapelDef } from '../engine/chapels';
import type { WindowSpec } from '../engine/glass';
import type { MarbleStyle } from './styles';

const LEAD = '#150f1e';
const TROUGH = 42;
/** The glow and shaft layers reach this far above and below the field, so sliding glass never shows their edges. */
const PAD_Y = 360;

export interface View {
  vw: number;
  vh: number;
  dpr: number;
  k: number;
  ox: number;
  oy: number;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  pts: number[];
  hex: string;
  life: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  dur: number;
  size: number;
  hex: string;
  star: boolean;
}

interface Ring {
  x: number;
  y: number;
  r0: number;
  r1: number;
  t: number;
  dur: number;
  hex: string;
  w: number;
}

interface Bolt {
  pts: number[];
  hex: string;
  t: number;
  dur: number;
}

interface Text {
  x: number;
  y: number;
  s: string;
  t: number;
  dur: number;
  size: number;
  hex: string;
  big: boolean;
}

interface Flyer {
  x0: number;
  y0: number;
  t: number;
  dur: number;
  hex: string;
}

interface Tween {
  amount: number;
  t: number;
  dur: number;
  delay: number;
}

interface MarbleVis {
  tx: number[];
  ty: number[];
  dx: number;
  homeT: number;
  hx: number;
  hy: number;
}

const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function rgba(hex: string, a: number): string {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

function mix(hex: string, to: string, t: number): string {
  const a = hexRgb(hex);
  const b = hexRgb(to);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function hueHex(h: number): string {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = 0.55 - 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function path(g: CanvasRenderingContext2D, pts: { x: number; y: number }[], dx = 0, dy = 0) {
  g.beginPath();
  g.moveTo(pts[0].x + dx, pts[0].y + dy);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x + dx, pts[i].y + dy);
  g.closePath();
}

function pill(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = h / 2;
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  g.lineTo(x + r, y + h);
  g.arc(x + r, y + r, r, Math.PI / 2, (Math.PI * 3) / 2);
  g.closePath();
}

const STUDS: [number, number][][] = [
  [],
  [[0, 0]],
  [
    [-2.8, -2.6],
    [2.8, 2.6],
  ],
  [
    [0, -3.2],
    [-3.4, 2.6],
    [3.4, 2.6],
  ],
  [
    [-3.3, -3.3],
    [3.3, -3.3],
    [-3.3, 3.3],
    [3.3, 3.3],
  ],
  [
    [-3.6, -3.6],
    [3.6, -3.6],
    [0, 0],
    [-3.6, 3.6],
    [3.6, 3.6],
  ],
  [
    [-4.6, -3.2],
    [0, -3.2],
    [4.6, -3.2],
    [-4.6, 3.2],
    [0, 3.2],
    [4.6, 3.2],
  ],
];

export class Renderer {
  g: CanvasRenderingContext2D;
  view: View = { vw: 1, vh: 1, dpr: 1, k: 1, ox: 0, oy: 0 };
  private S = 1;
  private bg: HTMLCanvasElement | null = null;
  private chapel: ChapelDef | null = null;
  private world: World | null = null;
  private sprites = new Map<number, HTMLCanvasElement>();
  private dirty = new Set<number>();
  private flash: number[] = [];
  private cracks: number[][][] = [];
  private glow: HTMLCanvasElement;
  private shafts: HTMLCanvasElement;
  private layersDirty = true;
  private layersT = 0;
  /** Where the glass was (world offset) when the glow and shafts were last drawn. */
  private layersOff = 0;
  private shards: Shard[] = [];
  private sparks: Spark[] = [];
  private rings: Ring[] = [];
  private bolts: Bolt[] = [];
  private texts: Text[] = [];
  private flyers: Flyer[] = [];
  private tweens: Tween[] = [];
  private motes: { x: number; y: number; vx: number; vy: number; ph: number }[] = [];
  private pileH = new Float32Array(180);
  private pile: HTMLCanvasElement;
  private pileG: CanvasRenderingContext2D;
  private specks: { x: number; y: number; hex: string }[] = [];
  private mvis = new Map<number, MarbleVis>();
  private sprCache = new Map<string, HTMLCanvasElement>();
  private shake = 0;
  private shakeT = 0;
  private time = 0;
  private bloom = 0;
  private bloomX = 180;
  private bloomY = 200;
  private flood = 0;
  private sweep = -1;
  private nearPulse = 0;
  private launcherVis = W / 2;
  private titleSpec: WindowSpec | null = null;
  private titleArt: HTMLCanvasElement | null = null;
  private titleGlow: HTMLCanvasElement | null = null;
  reduced = false;

  constructor(public canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
    this.glow = document.createElement('canvas');
    this.glow.width = 72;
    this.glow.height = Math.round((72 * (H + 2 * PAD_Y)) / W);
    this.shafts = document.createElement('canvas');
    this.shafts.width = 120;
    this.shafts.height = Math.round((120 * (H + 2 * PAD_Y)) / W);
    this.pile = document.createElement('canvas');
    this.pileG = this.pile.getContext('2d')!;
    for (let i = 0; i < 46; i++) this.motes.push({ x: Math.random() * W, y: Math.random() * SILL, vx: (Math.random() - 0.5) * 4, vy: -1 - Math.random() * 3, ph: Math.random() * 6.28 });
  }

  // ---- layout ----

  resize(vw: number, vh: number, top: number, bottom: number) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(vw * dpr);
    this.canvas.height = Math.round(vh * dpr);
    this.canvas.style.width = `${vw}px`;
    this.canvas.style.height = `${vh}px`;
    const side = vw < 500 ? 0 : 24;
    const availH = Math.max(200, vh - top - bottom);
    const k = Math.min((vw - side * 2) / W, availH / H);
    const ox = (vw - W * k) / 2;
    const oy = top + (availH - H * k) / 2;
    this.view = { vw, vh, dpr, k, ox, oy };
    this.S = k * dpr;
    this.sprites.clear();
    this.bg = null;
    this.titleArt = null;
    this.buildPile();
  }

  /** The chapel's rose window, glowing behind the title. */
  setTitle(spec: WindowSpec) {
    this.titleSpec = spec;
    this.titleArt = null;
  }

  private buildTitle() {
    const spec = this.titleSpec!;
    const v = this.view;
    const size = Math.round(Math.min(v.vw * 0.98, v.vh * 0.62, 620) * v.dpr);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d')!;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const p of spec.panes)
      for (const q of p.pts) {
        x0 = Math.min(x0, q.x);
        y0 = Math.min(y0, q.y);
        x1 = Math.max(x1, q.x);
        y1 = Math.max(y1, q.y);
      }
    const s = size / Math.max(x1 - x0, y1 - y0);
    g.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
    for (const p of spec.panes) {
      path(g, p.pts);
      g.fillStyle = p.hex;
      g.fill();
      let cx = 0;
      let cy = 0;
      for (const q of p.pts) {
        cx += q.x;
        cy += q.y;
      }
      cx /= p.pts.length;
      cy /= p.pts.length;
      const grd = g.createRadialGradient(cx - 6, cy - 7, 1, cx, cy, 30);
      grd.addColorStop(0, 'rgba(255,255,255,0.5)');
      grd.addColorStop(1, 'rgba(20,8,40,0.25)');
      g.fillStyle = grd;
      g.fill();
      g.lineJoin = 'round';
      g.strokeStyle = LEAD;
      g.lineWidth = 2.6;
      g.stroke();
    }
    // halve step by step so the small glow is a true average, not a speckle
    let src: HTMLCanvasElement = c;
    while (src.width > 96) {
      const half = document.createElement('canvas');
      half.width = half.height = Math.max(48, Math.floor(src.width / 2));
      half.getContext('2d')!.drawImage(src, 0, 0, half.width, half.height);
      src = half;
    }
    this.titleArt = c;
    this.titleGlow = src;
  }

  private drawTitle(g: CanvasRenderingContext2D) {
    if (!this.titleSpec) return;
    if (!this.titleArt) this.buildTitle();
    const v = this.view;
    const art = this.titleArt!;
    const d = art.width;
    g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    g.translate(v.vw / 2, v.vh * 0.3);
    g.rotate(this.time * 0.025);
    const D = d / v.dpr;
    g.imageSmoothingQuality = 'high';
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.45;
    g.drawImage(this.titleGlow!, -D * 0.66, -D * 0.66, D * 1.32, D * 1.32);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 0.42;
    g.drawImage(art, -D / 2, -D / 2, D, D);
    g.globalAlpha = 1;
    g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    // a soft dark pool behind the words
    const r = Math.min(v.vw, v.vh) * 0.5;
    const pool = g.createRadialGradient(v.vw / 2, v.vh * 0.36, r * 0.1, v.vw / 2, v.vh * 0.36, r);
    pool.addColorStop(0, 'rgba(12,8,24,0.55)');
    pool.addColorStop(1, 'rgba(12,8,24,0)');
    g.fillStyle = pool;
    g.fillRect(0, 0, v.vw, v.vh);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Screen point to field units. */
  toField(cx: number, cy: number): { x: number; y: number } {
    const v = this.view;
    return { x: (cx - v.ox) / v.k, y: (cy - v.oy) / v.k };
  }

  /** The field's box on screen, in CSS pixels. */
  fieldBox() {
    const v = this.view;
    return { x: v.ox, y: v.oy, w: W * v.k, h: H * v.k };
  }

  setChapel(def: ChapelDef) {
    this.chapel = def;
    this.bg = null;
  }

  setWorld(w: World | null) {
    this.world = w;
    this.bg = null;
    this.sprites.clear();
    this.dirty.clear();
    this.flash = [];
    this.cracks = [];
    if (w) {
      this.flash = w.panes.map(() => 0);
      this.cracks = w.panes.map(() => []);
      this.launcherVis = w.launcherX;
    }
    this.tweens = [];
    this.shards = [];
    this.flyers = [];
    this.mvis.clear();
    this.layersDirty = true;
    this.flood = 0;
    this.bloom = 0;
    this.sweep = -1;
  }

  clearPile() {
    this.pileH.fill(0);
    this.specks = [];
    this.buildPile();
  }

  /** Is the glass done moving (creeping down or sliding back up)? */
  settled(): boolean {
    return this.tweens.length === 0;
  }

  /** The glass drops in from above at the start of a window. */
  dropIn() {
    this.tweens.push({ amount: -420, t: 0, dur: 1.1, delay: 0.15 });
  }

  private visDy(): number {
    let d = 0;
    for (const tw of this.tweens) {
      const p = tw.t < tw.delay ? 0 : (tw.t - tw.delay) / tw.dur;
      d += tw.amount * (1 - ease(p));
    }
    return d;
  }

  // ---- events → effects ----

  event(e: Ev) {
    switch (e.e) {
      case 'hit': {
        const p = e.p;
        this.flash[p.id] = Math.max(this.flash[p.id] ?? 0, e.broke ? 1 : 0.75);
        if (!e.broke) {
          this.addCrack(p, e.x, e.y);
          this.dirty.add(p.id);
        }
        const n = e.cause === 'marble' || e.cause === 'spark' ? 3 : 2;
        for (let i = 0; i < n; i++) this.spark(e.x, e.y, '#ffffff', 60 + Math.random() * 90, 0.25 + Math.random() * 0.2, 1.4, true);
        if (e.crit) this.text(e.x, e.y - 6, '×2', 0.6, 11, '#a6d9ff', false);
        break;
      }
      case 'break': {
        this.shatter(e.p, e.x, e.y, e.dx, e.dy);
        this.layersDirty = true;
        this.sprites.delete(e.p.id);
        if (!this.reduced) this.kick(e.cause === 'sun' ? 1.6 : 0.6);
        const words: Record<number, [string, string]> = { 10: ['Sparkly!', '#ffe4ad'], 25: ['Dazzling!', '#a6d9ff'], 50: ['Brilliant!', '#ffd43f'], 100: ['Radiant!', '#ff86bf'], 150: ['Glorious!', '#cfc0ff'] };
        const word = words[e.combo];
        if (word) this.text(W / 2, 250, word[0], 1.5, 30, word[1], true);
        if (e.combo >= 6) this.text(e.p.cx, e.p.cy, `${e.combo}`, 0.7, 10 + Math.min(8, e.combo / 8), '#ffffff', false);
        break;
      }
      case 'seed':
        this.flyers.push({ x0: e.x, y0: e.y, t: 0, dur: 0.75, hex: '#ffd43f' });
        this.ring(e.x, e.y, 4, 30, 0.45, '#ffd43f', 2);
        break;
      case 'sun':
        this.ring(e.x, e.y, 6, e.r * 1.1, 0.5, '#ffe9a0', 4);
        this.ring(e.x, e.y, 2, e.r * 0.7, 0.35, '#ffffff', 2);
        for (let i = 0; i < 18; i++) this.spark(e.x, e.y, '#ffd43f', 120 + Math.random() * 160, 0.5, 2.2, true);
        this.bloom = Math.max(this.bloom, 0.35);
        this.bloomX = e.x;
        this.bloomY = e.y;
        if (!this.reduced) this.kick(2.4);
        break;
      case 'fire':
        this.ring(e.x, e.y, 4, e.r, 0.32, '#ff9a2e', 3);
        for (let i = 0; i < 8; i++) this.spark(e.x, e.y, '#ffb04a', 90 + Math.random() * 120, 0.35, 1.8, false);
        break;
      case 'bell':
        this.ring(e.x, e.y, 6, 260, 1.1, e.hex, 3);
        this.ring(e.x, e.y, 6, 160, 0.8, '#ffffff', 1.5);
        break;
      case 'greatbell':
        this.ring(W / 2, 40, 10, 520, 1.2, '#ffc6a1', 4);
        this.text(W / 2, 300, 'Bong!', 1.1, 26, '#ffc6a1', true);
        break;
      case 'kin': {
        const pts: number[] = [e.x0, e.y0];
        const steps = 6;
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          pts.push(e.x0 + (e.x1 - e.x0) * t + (Math.random() - 0.5) * 10, e.y0 + (e.y1 - e.y0) * t + (Math.random() - 0.5) * 10);
        }
        pts.push(e.x1, e.y1);
        this.bolts.push({ pts, hex: e.hex, t: 0, dur: 0.28 });
        break;
      }
      case 'split':
        this.ring(e.x, e.y, 2, e.kind === 'twin' ? 12 : 26, 0.3, e.kind === 'twin' ? '#ff86bf' : '#ffffff', 2);
        break;
      case 'spring':
        this.ring(e.x, FLOOR, 2, 14, 0.3, '#a8e85c', 2);
        break;
      case 'fade':
        for (let i = 0; i < 3; i++) this.spark(e.x, e.y, '#bdb6d6', 30 + Math.random() * 40, 0.4, 1.2, false);
        break;
      case 'creep':
        this.tweens.push({ amount: -e.dy, t: 0, dur: 0.32, delay: 0 });
        break;
      case 'slip':
        this.tweens.push({ amount: -e.dy, t: 0, dur: 0.9, delay: 0.55 });
        this.text(W / 2, SILL - 30, 'Whoosh!', 1.4, 24, '#ffe4ad', true);
        break;
      case 'clear':
        this.bloom = 1;
        this.bloomX = e.x;
        this.bloomY = e.y;
        this.flood = 0.0001;
        for (let i = 0; i < 40; i++) this.spark(e.x, e.y, i % 2 ? '#ffffff' : '#ffe4ad', 80 + Math.random() * 260, 0.9 + Math.random() * 0.6, 2.4, true);
        this.ring(e.x, e.y, 4, 420, 1.6, '#ffffff', 3);
        break;
      default:
        break;
    }
  }

  /** Starts the glitter count sweep along the heap. */
  startSweep() {
    this.sweep = 0;
  }

  private kick(a: number) {
    this.shake = Math.min(4, Math.max(this.shake, a));
    this.shakeT = 0;
  }

  private spark(x: number, y: number, hex: string, speed: number, dur: number, size: number, star: boolean) {
    if (this.sparks.length > 500) return;
    const a = Math.random() * Math.PI * 2;
    this.sparks.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, t: 0, dur, size, hex, star });
  }

  private ring(x: number, y: number, r0: number, r1: number, dur: number, hex: string, w: number) {
    this.rings.push({ x, y, r0, r1, t: 0, dur, hex, w });
  }

  text(x: number, y: number, s: string, dur: number, size: number, hex: string, big: boolean) {
    if (!big && this.texts.length > 30) return;
    this.texts.push({ x, y, s, t: 0, dur, size, hex, big });
  }

  private addCrack(p: Pane, hx: number, hy: number) {
    const list = this.cracks[p.id];
    if (!list || list.length > 8) return;
    // start just inside the pane
    const x = hx + (p.cx - hx) * 0.12;
    const y = hy + (p.cy - hy) * 0.12;
    const branches = 2 + (Math.random() < 0.5 ? 1 : 0);
    const base = Math.atan2(p.cy - y, p.cx - x);
    for (let b = 0; b < branches; b++) {
      let a = base + (b - (branches - 1) / 2) * 0.9 + (Math.random() - 0.5) * 0.6;
      const line: number[] = [x - p.cx, y - p.cy];
      let cx = x;
      let cy = y;
      const segs = 3 + Math.floor(Math.random() * 3);
      for (let s = 0; s < segs; s++) {
        const len = 3.5 + Math.random() * 4;
        a += (Math.random() - 0.5) * 0.9;
        cx += Math.cos(a) * len;
        cy += Math.sin(a) * len;
        line.push(cx - p.cx, cy - p.cy);
      }
      list.push(line);
    }
  }

  private shatter(p: Pane, hx: number, hy: number, dx: number, dy: number) {
    const dy0 = this.visDy();
    const ix = hx + (p.cx - hx) * 0.25;
    const iy = hy + (p.cy - hy) * 0.25;
    const sp = Math.hypot(dx, dy) || 1;
    const ux = dx / sp;
    const uy = dy / sp;
    const n = p.pts.length;
    const tris: number[][] = [];
    for (let i = 0; i < n; i++) {
      const a = p.pts[i];
      const b = p.pts[(i + 1) % n];
      const area = Math.abs((a.x - ix) * (b.y - iy) - (b.x - ix) * (a.y - iy)) / 2;
      if (area > 70) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        tris.push([ix, iy, a.x, a.y, mx, my], [ix, iy, mx, my, b.x, b.y]);
      } else tris.push([ix, iy, a.x, a.y, b.x, b.y]);
    }
    if (this.shards.length + tris.length > 700) {
      for (const s of this.shards.splice(0, this.shards.length + tris.length - 700)) this.addGlitter(s.x, s.hex);
    }
    for (const t of tris) {
      const cx = (t[0] + t[2] + t[4]) / 3;
      const cy = (t[1] + t[3] + t[5]) / 3;
      const rx = cx - ix;
      const ry = cy - iy;
      const rl = Math.hypot(rx, ry) || 1;
      const out = 40 + Math.random() * 110;
      const push = dx || dy ? 70 + Math.random() * 120 : 0;
      this.shards.push({
        x: cx,
        y: cy + dy0,
        vx: (rx / rl) * out + ux * push + (Math.random() - 0.5) * 40,
        vy: (ry / rl) * out + uy * push - 30 - Math.random() * 60,
        a: 0,
        va: (Math.random() - 0.5) * 12,
        pts: [t[0] - cx, t[1] - cy, t[2] - cx, t[3] - cy, t[4] - cx, t[5] - cy],
        hex: p.hex,
        life: 0,
      });
    }
    for (let i = 0; i < 4; i++) this.spark(p.cx, p.cy, p.hex, 60 + Math.random() * 120, 0.45, 2, true);
  }

  // ---- the glitter heap ----

  private buildPile() {
    const S = this.S;
    this.pile.width = Math.max(1, Math.round(W * S));
    this.pile.height = Math.max(1, Math.round(TROUGH * S));
    const g = this.pileG;
    g.setTransform(S, 0, 0, S, 0, 0);
    for (const s of this.specks) this.drawSpeck(g, s.x, s.y, s.hex);
  }

  private drawSpeck(g: CanvasRenderingContext2D, x: number, y: number, hex: string) {
    g.fillStyle = hex;
    g.globalAlpha = 0.85;
    g.fillRect(x - 1.1, y - 1.1, 2.2, 2.2);
    g.globalAlpha = 0.5;
    g.fillStyle = '#ffffff';
    g.fillRect(x - 0.4, y - 0.9, 0.8, 0.8);
    g.globalAlpha = 1;
  }

  private addGlitter(x: number, hex: string) {
    const cols = this.pileH.length;
    let c = Math.max(0, Math.min(cols - 1, Math.floor(x / 2)));
    // settle downhill a little, like sand
    for (let k = 0; k < 6; k++) {
      const l = c > 0 ? this.pileH[c - 1] : Infinity;
      const r = c < cols - 1 ? this.pileH[c + 1] : Infinity;
      const h = this.pileH[c];
      if (l < h - 1.2 && l <= r) c--;
      else if (r < h - 1.2) c++;
      else break;
    }
    if (this.pileH[c] > TROUGH - 8) return;
    this.pileH[c] += 0.55;
    const sx = c * 2 + 1 + (Math.random() - 0.5) * 1.6;
    const sy = TROUGH - 2 - this.pileH[c] + Math.random() * 0.8;
    if (this.specks.length < 5000) this.specks.push({ x: sx, y: sy, hex });
    this.drawSpeck(this.pileG, sx, sy, hex);
  }

  private pileTop(x: number): number {
    const c = Math.max(0, Math.min(this.pileH.length - 1, Math.floor(x / 2)));
    return FLOOR + TROUGH - 2 - this.pileH[c];
  }

  // ---- update ----

  update(dt: number, real: number) {
    this.time += real;
    for (const tw of this.tweens) tw.t += real;
    this.tweens = this.tweens.filter((tw) => tw.t < tw.delay + tw.dur);
    if (this.shake > 0) {
      this.shakeT += real;
      this.shake *= Math.pow(0.0005, real);
      if (this.shake < 0.05) this.shake = 0;
    }
    for (let i = 0; i < this.flash.length; i++) if (this.flash[i] > 0) this.flash[i] = Math.max(0, this.flash[i] - real * 5);
    this.bloom = Math.max(0, this.bloom - real * 0.9);
    if (this.flood > 0) this.flood = Math.min(1, this.flood + real * 0.7);
    // shards fall into the trough and become glitter
    const keep: Shard[] = [];
    for (const s of this.shards) {
      s.life += dt;
      s.vy += 820 * dt;
      s.vx *= 1 - 0.6 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.a += s.va * dt;
      if (s.x < 2) {
        s.x = 2;
        s.vx = Math.abs(s.vx) * 0.5;
      } else if (s.x > W - 2) {
        s.x = W - 2;
        s.vx = -Math.abs(s.vx) * 0.5;
      }
      if (s.y >= this.pileTop(s.x) || s.life > 5) this.addGlitter(s.x, s.hex);
      else keep.push(s);
    }
    this.shards = keep;
    for (const p of this.sparks) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 3 * dt;
      p.vy = p.vy * (1 - 3 * dt) + 40 * dt;
    }
    this.sparks = this.sparks.filter((p) => p.t < p.dur);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < r.dur);
    for (const b of this.bolts) b.t += dt;
    this.bolts = this.bolts.filter((b) => b.t < b.dur);
    for (const t of this.texts) t.t += real;
    this.texts = this.texts.filter((t) => t.t < t.dur);
    for (const f of this.flyers) f.t += real;
    this.flyers = this.flyers.filter((f) => f.t < f.dur);
    for (const m of this.motes) {
      m.x += m.vx * real;
      m.y += m.vy * real;
      if (m.y < -4) {
        m.y = SILL;
        m.x = Math.random() * W;
      }
      if (m.x < 0) m.x += W;
      if (m.x > W) m.x -= W;
    }
    if (this.sweep >= 0) this.sweep += real / 1.6;
    const w = this.world;
    if (w) {
      const target = w.state === 'fly' && w.nextX !== null ? w.nextX : w.launcherX;
      const d = target - this.launcherVis;
      if (w.state === 'aim' || w.state === 'clear') this.launcherVis += Math.sign(d) * Math.min(Math.abs(d), 420 * real);
      // landed marbles roll to where the launcher will be
      for (const m of w.marbles) {
        const v = this.mvisOf(m);
        if (m.state === 'landed') {
          const tx = w.nextX ?? w.launcherX;
          const dd = tx - v.dx;
          v.dx += Math.sign(dd) * Math.min(Math.abs(dd), 380 * real);
        } else if (m.state === 'home') {
          v.homeT += real;
        } else {
          v.dx = m.x;
          if (m.state === 'fly') {
            v.tx.push(m.x);
            v.ty.push(m.y);
            if (v.tx.length > 6) {
              v.tx.shift();
              v.ty.shift();
            }
          }
        }
      }
    }
  }

  private mvisOf(m: Marble): MarbleVis {
    let v = this.mvis.get(m.id);
    if (!v) {
      v = { tx: [], ty: [], dx: m.x, homeT: 0, hx: m.x, hy: m.y };
      this.mvis.set(m.id, v);
    }
    if (m.state !== 'home') {
      v.hx = m.x;
      v.hy = m.y;
    }
    return v;
  }

  resetMarbles() {
    this.mvis.clear();
  }

  // ---- cached pieces ----

  private sprite(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement {
    let c = this.sprCache.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = size;
      draw(c.getContext('2d')!, size);
      this.sprCache.set(key, c);
    }
    return c;
  }

  private glowSprite(hex: string): HTMLCanvasElement {
    return this.sprite(`glow:${hex}`, 64, (g, s) => {
      const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      grd.addColorStop(0, rgba(hex, 0.9));
      grd.addColorStop(0.25, rgba(hex, 0.45));
      grd.addColorStop(1, rgba(hex, 0));
      g.fillStyle = grd;
      g.fillRect(0, 0, s, s);
    });
  }

  private coreSprite(core: string, rim: string, kind: string): HTMLCanvasElement {
    return this.sprite(`core:${core}:${rim}:${kind}`, 48, (g, s) => {
      const r = s / 2 - 2;
      const grd = g.createRadialGradient(s * 0.4, s * 0.38, 1, s / 2, s / 2, r);
      grd.addColorStop(0, '#ffffff');
      grd.addColorStop(0.35, core);
      grd.addColorStop(1, rim);
      g.fillStyle = grd;
      g.beginPath();
      g.arc(s / 2, s / 2, r, 0, Math.PI * 2);
      g.fill();
      if (kind === 'iron') {
        g.strokeStyle = '#3b4258';
        g.lineWidth = 4;
        g.stroke();
      } else if (kind === 'prism') {
        for (let i = 0; i < 6; i++) {
          g.strokeStyle = hueHex(i * 60);
          g.lineWidth = 3;
          g.beginPath();
          g.arc(s / 2, s / 2, r - 2, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3);
          g.stroke();
        }
      } else if (kind === 'starry') {
        g.fillStyle = '#ffffff';
        for (const [x, y, z] of [
          [0.35, 0.4, 1.6],
          [0.62, 0.55, 1.2],
          [0.48, 0.7, 1],
          [0.7, 0.32, 0.9],
        ])
          g.fillRect(s * x - z, s * y - z, z * 2, z * 2);
      }
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath();
      g.ellipse(s * 0.38, s * 0.33, r * 0.28, r * 0.18, -0.6, 0, Math.PI * 2);
      g.fill();
    });
  }

  /** A pane drawn once: its color, light, texture, cracks, strength studs, any special inside it, and its lead. */
  private paneSprite(p: Pane): HTMLCanvasElement {
    let c = this.sprites.get(p.id);
    if (c && !this.dirty.has(p.id)) return c;
    this.dirty.delete(p.id);
    const S = this.S;
    const pad = 2.5;
    const w = p.x1 - p.x0 + pad * 2;
    const h = p.y1 - p.y0 + pad * 2;
    if (!c) c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * S));
    c.height = Math.max(1, Math.ceil(h * S));
    const g = c.getContext('2d')!;
    g.setTransform(S, 0, 0, S, 0, 0);
    g.clearRect(0, 0, w, h);
    g.translate(pad - p.x0, pad - p.y0);
    path(g, p.pts);
    const dim = p.maxHp > 1 ? Math.min(0.28, 0.07 * (p.hp - 1)) : 0;
    g.fillStyle = p.hex;
    g.fill();
    g.save();
    g.clip();
    const R = Math.max(w, h);
    const grd = g.createRadialGradient(p.cx - R * 0.28, p.cy - R * 0.32, 1, p.cx, p.cy, R * 0.85);
    grd.addColorStop(0, 'rgba(255,255,255,0.62)');
    grd.addColorStop(0.4, 'rgba(255,255,255,0.12)');
    grd.addColorStop(1, `rgba(20,8,40,${0.28 + dim})`);
    g.fillStyle = grd;
    g.fillRect(p.x0 - 2, p.y0 - 2, w + 4, h + 4);
    // a few streaks and seeds in the glass
    let seed = p.id * 9301 + 49297;
    const rnd = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    g.strokeStyle = 'rgba(255,255,255,0.13)';
    g.lineWidth = 1.1;
    for (let i = 0; i < 2; i++) {
      const y = p.y0 + rnd() * (p.y1 - p.y0);
      g.beginPath();
      g.moveTo(p.x0 - 2, y + 6);
      g.quadraticCurveTo(p.cx, y - 4 + rnd() * 8, p.x1 + 2, y - 6);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.3)';
    for (let i = 0; i < 2; i++) {
      g.beginPath();
      g.arc(p.x0 + rnd() * (p.x1 - p.x0), p.y0 + rnd() * (p.y1 - p.y0), 0.6 + rnd() * 0.7, 0, Math.PI * 2);
      g.fill();
    }
    // cracks
    const list = this.cracks[p.id] ?? [];
    for (const line of list) {
      g.beginPath();
      g.moveTo(p.cx + line[0], p.cy + line[1]);
      for (let i = 2; i < line.length; i += 2) g.lineTo(p.cx + line[i], p.cy + line[i + 1]);
      g.strokeStyle = 'rgba(30,10,40,0.55)';
      g.lineWidth = 1.5;
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = 0.7;
      g.stroke();
    }
    g.restore();
    // inner rim light
    path(g, p.pts);
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 3.4;
    g.save();
    g.clip();
    g.stroke();
    g.restore();
    // lead
    g.lineJoin = 'round';
    g.strokeStyle = LEAD;
    g.lineWidth = 2.4;
    path(g, p.pts);
    g.stroke();
    // what's inside
    const cx = p.cx;
    const cy = p.cy;
    if (p.kind === 'seed') {
      const sg = g.createRadialGradient(cx - 1.5, cy - 1.8, 0.5, cx, cy, 6);
      sg.addColorStop(0, '#fffbe6');
      sg.addColorStop(0.45, '#ffd43f');
      sg.addColorStop(1, '#c98a10');
      g.fillStyle = 'rgba(255,220,90,0.35)';
      g.beginPath();
      g.arc(cx, cy, 8.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = sg;
      g.beginPath();
      g.arc(cx, cy, 5.2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(120,70,0,0.6)';
      g.lineWidth = 0.8;
      g.stroke();
    } else if (p.kind === 'sun') {
      g.fillStyle = '#fff4c4';
      g.strokeStyle = 'rgba(150,90,0,0.6)';
      g.lineWidth = 0.8;
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = i % 2 ? 3.4 : 8;
        g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      g.stroke();
    } else if (p.kind === 'prism') {
      g.beginPath();
      g.moveTo(cx, cy - 7);
      g.lineTo(cx + 6.5, cy + 5);
      g.lineTo(cx - 6.5, cy + 5);
      g.closePath();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fill();
      for (let i = 0; i < 5; i++) {
        g.strokeStyle = hueHex(i * 65);
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(cx + 2, cy - 1 + i * 1.4);
        g.lineTo(cx + 10, cy + 1 + i * 2.6);
        g.stroke();
      }
    } else if (p.kind === 'bell') {
      g.fillStyle = '#fff1d6';
      g.strokeStyle = 'rgba(120,70,20,0.7)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(cx - 6, cy + 4);
      g.quadraticCurveTo(cx - 5, cy - 6, cx, cy - 6.5);
      g.quadraticCurveTo(cx + 5, cy - 6, cx + 6, cy + 4);
      g.closePath();
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(cx, cy + 5, 1.6, 0, Math.PI * 2);
      g.fill();
    }
    // strength studs
    if (p.maxHp > 1 && p.kind === 'glass') {
      const n = Math.max(0, Math.min(6, p.hp));
      for (const [sx, sy] of STUDS[n]) {
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.beginPath();
        g.arc(cx + sx, cy + sy, 2.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255,252,240,0.9)';
        g.beginPath();
        g.arc(cx + sx, cy + sy, 1.35, 0, Math.PI * 2);
        g.fill();
      }
    }
    this.sprites.set(p.id, c);
    return c;
  }

  private rebuildLayers() {
    const w = this.world;
    this.layersDirty = false;
    this.layersOff = w ? w.offsetY : 0;
    // the glow: the glass at a tiny size, drawn back large and soft
    const gg = this.glow.getContext('2d')!;
    gg.setTransform(1, 0, 0, 1, 0, 0);
    gg.clearRect(0, 0, this.glow.width, this.glow.height);
    const gs = this.glow.width / W;
    gg.setTransform(gs, 0, 0, gs, 0, PAD_Y * gs);
    // the shafts: light thrown down and to the left
    const sg = this.shafts.getContext('2d')!;
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.clearRect(0, 0, this.shafts.width, this.shafts.height);
    const ss = this.shafts.width / W;
    sg.setTransform(ss, 0, 0, ss, 0, PAD_Y * ss);
    sg.globalCompositeOperation = 'lighter';
    if (!w) return;
    for (const p of w.panes) {
      if (!p.alive) continue;
      gg.fillStyle = p.hex;
      path(gg, p.pts);
      gg.fill();
      const L = 300;
      const slant = 0.34;
      const grd = sg.createLinearGradient(0, p.cy, 0, p.cy + L);
      grd.addColorStop(0, rgba(p.hex, 0.2));
      grd.addColorStop(1, rgba(p.hex, 0));
      sg.fillStyle = grd;
      sg.beginPath();
      sg.moveTo(p.x0, p.cy);
      sg.lineTo(p.x1, p.cy);
      sg.lineTo(p.x1 - L * slant, p.cy + L);
      sg.lineTo(p.x0 - L * slant, p.cy + L);
      sg.closePath();
      sg.fill();
    }
  }

  private buildBg() {
    const v = this.view;
    const c = document.createElement('canvas');
    c.width = Math.round(v.vw * v.dpr);
    c.height = Math.round(v.vh * v.dpr);
    const g = c.getContext('2d')!;
    const def = this.chapel;
    const [top, bottom] = def?.bg ?? ['#140d28', '#2b1631'];
    const light = def?.light ?? '#ffd9a0';
    g.scale(v.dpr, v.dpr);
    const grd = g.createLinearGradient(0, 0, 0, v.vh);
    grd.addColorStop(0, top);
    grd.addColorStop(1, bottom);
    g.fillStyle = grd;
    g.fillRect(0, 0, v.vw, v.vh);
    const fx = v.ox;
    const fy = v.oy;
    const fw = W * v.k;
    const fh = H * v.k;
    // light from the window
    const lg = g.createRadialGradient(fx + fw / 2, fy + fh * 0.25, 10, fx + fw / 2, fy + fh * 0.3, Math.max(fw, fh) * 0.9);
    lg.addColorStop(0, rgba(light, 0.16));
    lg.addColorStop(1, rgba(light, 0));
    g.fillStyle = lg;
    g.fillRect(0, 0, v.vw, v.vh);
    // columns and arches beside the field, where there's room
    const room = fx;
    if (room > 30) {
      for (const side of [-1, 1]) {
        const n = Math.max(1, Math.floor(room / 120));
        for (let i = 0; i < n; i++) {
          const cw = Math.min(46, room / (n * 2.4));
          const cx = side < 0 ? fx - (i + 0.6) * (room / n) : fx + fw + (i + 0.6) * (room / n);
          const cg = g.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
          cg.addColorStop(0, 'rgba(0,0,0,0.35)');
          cg.addColorStop(0.5, 'rgba(255,255,255,0.05)');
          cg.addColorStop(1, 'rgba(0,0,0,0.35)');
          g.fillStyle = cg;
          g.fillRect(cx - cw / 2, fy + fh * 0.16, cw, v.vh);
          // a tall narrow arch window, glowing faintly
          const aw = Math.min(40, room / (n * 3));
          const ax = cx + (side < 0 ? -1 : 1) * Math.min(room / n / 2, 60) * 0;
          g.fillStyle = rgba(light, 0.07);
          g.beginPath();
          g.moveTo(ax - aw / 2, fy + fh * 0.12);
          g.lineTo(ax - aw / 2, fy + fh * 0.02);
          g.arc(ax, fy + fh * 0.02, aw / 2, Math.PI, 0);
          g.lineTo(ax + aw / 2, fy + fh * 0.12);
          g.closePath();
          g.fill();
        }
      }
    }
    if (!this.world) {
      const vg0 = g.createRadialGradient(v.vw / 2, v.vh / 2, Math.min(v.vw, v.vh) * 0.35, v.vw / 2, v.vh / 2, Math.max(v.vw, v.vh) * 0.75);
      vg0.addColorStop(0, 'rgba(0,0,0,0)');
      vg0.addColorStop(1, 'rgba(0,0,0,0.45)');
      g.fillStyle = vg0;
      g.fillRect(0, 0, v.vw, v.vh);
      this.bg = c;
      return;
    }
    // the field: a little lighter, with stone walls
    g.fillStyle = 'rgba(255,255,255,0.025)';
    g.fillRect(fx, fy, fw, fh);
    g.fillStyle = 'rgba(255,255,255,0.09)';
    g.fillRect(fx - 3 * v.k, fy, 3 * v.k, fh);
    g.fillRect(fx + fw, fy, 3 * v.k, fh);
    g.fillRect(fx - 3 * v.k, fy - 3 * v.k, fw + 6 * v.k, 3 * v.k);
    // the trough under the floor
    const ty = fy + FLOOR * v.k;
    const tg = g.createLinearGradient(0, ty, 0, ty + TROUGH * v.k);
    tg.addColorStop(0, 'rgba(0,0,0,0.35)');
    tg.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = tg;
    g.fillRect(fx, ty, fw, TROUGH * v.k);
    g.fillStyle = 'rgba(255,240,220,0.22)';
    g.fillRect(fx, ty - 0.5, fw, Math.max(1, 1.2 * v.k));
    // vignette
    const vg = g.createRadialGradient(v.vw / 2, v.vh / 2, Math.min(v.vw, v.vh) * 0.35, v.vw / 2, v.vh / 2, Math.max(v.vw, v.vh) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = vg;
    g.fillRect(0, 0, v.vw, v.vh);
    this.bg = c;
  }

  // ---- draw ----

  draw(o: { aim: number | null; aimBounces: number; style: MarbleStyle; near: boolean; finale: boolean; waiting: number }) {
    const g = this.g;
    const v = this.view;
    const S = this.S;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!this.bg) this.buildBg();
    g.drawImage(this.bg!, 0, 0);
    if (!this.world) {
      this.drawTitle(g);
      return;
    }
    let sx = 0;
    let sy = 0;
    if (this.shake > 0) {
      sx = Math.sin(this.shakeT * 70) * this.shake;
      sy = Math.cos(this.shakeT * 53) * this.shake * 0.7;
    }
    g.setTransform(S, 0, 0, S, v.ox * v.dpr + sx * S, v.oy * v.dpr + sy * S);
    g.save();
    g.beginPath();
    g.rect(-3, -3, W + 6, H + 3);
    g.clip();
    const w = this.world;
    const dy = this.visDy();
    this.layersT += 1;
    if (this.layersDirty && this.layersT > 5) {
      this.layersT = 0;
      this.rebuildLayers();
    }
    // the glow and shafts follow the glass when it slides, even between redraws
    const ly = dy + (w ? w.offsetY - this.layersOff : 0);
    // light shafts and dust
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.55;
    g.drawImage(this.shafts, 0, ly - PAD_Y, W, (this.shafts.height / this.shafts.width) * W);
    g.globalAlpha = 1;
    for (const m of this.motes) {
      const a = 0.18 + 0.15 * Math.sin(this.time * 1.3 + m.ph);
      g.globalAlpha = a;
      g.fillStyle = '#fff4dc';
      g.fillRect(m.x - 0.6, m.y - 0.6, 1.2, 1.2);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // glitter heap
    g.drawImage(this.pile, 0, FLOOR, W, TROUGH);
    this.drawPileTwinkles(g);
    // glow under the glass
    g.globalCompositeOperation = 'lighter';
    const gh = (this.glow.height / this.glow.width) * W;
    g.globalAlpha = 0.6;
    g.drawImage(this.glow, -10, ly - PAD_Y - 8, W + 20, gh + 18);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // the glass
    if (w) {
      let alive = 0;
      for (const p of w.panes) if (p.alive) alive++;
      for (const p of w.panes) {
        if (!p.alive) continue;
        const spr = this.paneSprite(p);
        g.drawImage(spr, p.x0 - 2.5, p.y0 - 2.5 + dy, spr.width / S, spr.height / S);
      }
      // flashes, and a shimmer on the last few panes
      g.globalCompositeOperation = 'lighter';
      for (const p of w.panes) {
        if (!p.alive) continue;
        const f = this.flash[p.id] ?? 0;
        let a = f * (this.reduced ? 0.35 : 0.7);
        if (alive <= 4) a = Math.max(a, 0.22 + 0.18 * Math.sin(this.time * 5 + p.id));
        if (a <= 0.01) continue;
        g.globalAlpha = a;
        g.fillStyle = '#ffffff';
        path(g, p.pts, 0, dy);
        g.fill();
        if (alive <= 4) {
          const gs = this.glowSprite(p.hex);
          g.globalAlpha = a;
          g.drawImage(gs, p.cx - 30, p.cy - 30 + dy, 60, 60);
        }
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      // glass rain
      for (const d of w.drops) {
        const gs = this.glowSprite(d.hex);
        g.globalCompositeOperation = 'lighter';
        g.drawImage(gs, d.x - 7, d.y - 7, 14, 14);
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = d.hex;
        g.beginPath();
        g.moveTo(d.x, d.y - 3.5);
        g.lineTo(d.x + 2.5, d.y + 2.5);
        g.lineTo(d.x - 2.5, d.y + 2.5);
        g.closePath();
        g.fill();
      }
    }
    this.drawShards(g);
    // the sill
    this.nearPulse = o.near ? Math.min(1, this.nearPulse + 0.05) : Math.max(0, this.nearPulse - 0.05);
    g.save();
    g.setLineDash([4, 5]);
    const pulse = this.nearPulse * (0.55 + 0.45 * Math.sin(this.time * 4));
    g.strokeStyle = this.nearPulse > 0 ? `rgba(255,${Math.round(210 - 40 * pulse)},${Math.round(150 - 60 * pulse)},${0.3 + 0.5 * pulse})` : 'rgba(255,255,255,0.2)';
    g.lineWidth = 1.2 + pulse;
    g.beginPath();
    g.moveTo(4, SILL);
    g.lineTo(W - 4, SILL);
    g.stroke();
    g.restore();
    if (w) {
      this.drawMarbles(g, w, o.style);
      this.drawLauncher(g, w, o.style, o.waiting);
      if (o.aim !== null && w.state === 'aim') this.drawAim(g, w, o.aim, o.aimBounces, o.style);
    }
    this.drawFx(g, o.style);
    // finale light
    if (this.bloom > 0) {
      g.globalCompositeOperation = 'lighter';
      const r = 60 + (1 - this.bloom) * 420;
      const grd = g.createRadialGradient(this.bloomX, this.bloomY, 0, this.bloomX, this.bloomY, r);
      grd.addColorStop(0, `rgba(255,255,255,${0.9 * this.bloom})`);
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(-20, -20, W + 40, H + 40);
      g.globalCompositeOperation = 'source-over';
    }
    if (this.flood > 0) {
      const light = this.chapel?.light ?? '#ffd9a0';
      const a = 0.32 * Math.sin(Math.min(1, this.flood) * Math.PI);
      g.globalCompositeOperation = 'lighter';
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, rgba(light, a));
      grd.addColorStop(1, rgba(light, a * 0.25));
      g.fillStyle = grd;
      g.fillRect(-20, -20, W + 40, H + 40);
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  private drawPileTwinkles(g: CanvasRenderingContext2D) {
    const n = this.specks.length;
    if (!n) return;
    g.globalCompositeOperation = 'lighter';
    const count = Math.min(10, 2 + Math.floor(n / 120));
    for (let i = 0; i < count; i++) {
      const s = this.specks[Math.floor(Math.random() * n)];
      const a = Math.random();
      g.globalAlpha = a;
      g.fillStyle = '#ffffff';
      const x = s.x;
      const y = FLOOR + s.y;
      g.fillRect(x - 2, y - 0.3, 4, 0.6);
      g.fillRect(x - 0.3, y - 2, 0.6, 4);
    }
    // the counting sweep
    if (this.sweep >= 0 && this.sweep <= 1.2) {
      const x = this.sweep * W;
      const grd = g.createLinearGradient(x - 40, 0, x + 10, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0)');
      grd.addColorStop(1, 'rgba(255,250,230,0.55)');
      g.globalAlpha = 1;
      g.fillStyle = grd;
      g.fillRect(x - 40, FLOOR, 50, TROUGH);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  private drawShards(g: CanvasRenderingContext2D) {
    if (!this.shards.length) return;
    const byColor = new Map<string, Shard[]>();
    for (const s of this.shards) {
      let l = byColor.get(s.hex);
      if (!l) byColor.set(s.hex, (l = []));
      l.push(s);
    }
    g.globalAlpha = 0.92;
    for (const [hex, list] of byColor) {
      g.beginPath();
      for (const s of list) {
        const c = Math.cos(s.a);
        const n = Math.sin(s.a);
        const p = s.pts;
        g.moveTo(s.x + p[0] * c - p[1] * n, s.y + p[0] * n + p[1] * c);
        g.lineTo(s.x + p[2] * c - p[3] * n, s.y + p[2] * n + p[3] * c);
        g.lineTo(s.x + p[4] * c - p[5] * n, s.y + p[4] * n + p[5] * c);
        g.closePath();
      }
      g.fillStyle = hex;
      g.fill();
    }
    // glints as they turn
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#ffffff';
    for (const s of this.shards) {
      const glint = Math.pow(Math.max(0, Math.cos(s.a * 2)), 8);
      if (glint < 0.2) continue;
      g.globalAlpha = glint * 0.8;
      g.fillRect(s.x - 1.2, s.y - 1.2, 2.4, 2.4);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  private styleGlow(style: MarbleStyle, m: Marble | null): string {
    if (m) {
      if (m.kind === 'rainbow') return hueHex((m.id * 47 + this.time * 240) % 360);
      if (m.kind === 'spark') return '#ff9ccb';
      if (m.look === 'gold') return '#ffc23f';
      if (m.look === 'iron') return '#9fb0d8';
      if (m.look === 'prism') return hueHex((this.time * 300) % 360);
    }
    if (style.glow === 'rainbow') return hueHex(((m ? m.id * 31 : 0) + this.time * 120) % 360);
    return style.glow;
  }

  private drawMarbles(g: CanvasRenderingContext2D, w: World, style: MarbleStyle) {
    const lx = this.launcherVis;
    for (const m of w.marbles) {
      if (m.state === 'wait' || m.state === 'gone') continue;
      const v = this.mvisOf(m);
      let x = m.x;
      let y = m.y;
      let scale = 1;
      if (m.state === 'landed') {
        x = v.dx;
        y = FLOOR - m.r;
      } else if (m.state === 'home') {
        const t = Math.min(1, v.homeT / 0.55);
        const e = ease(t);
        x = v.hx + (lx - v.hx) * e;
        y = v.hy + (FLOOR - m.r - v.hy) * e - Math.sin(t * Math.PI) * 60;
        scale = 1 - 0.4 * t;
        if (t >= 1) continue;
      }
      const spent = m.light <= 0;
      const glowHex = spent ? '#8c86a8' : m.state === 'home' ? '#ffd76a' : this.styleGlow(style, m);
      const lightFrac = spent ? 0.15 : 0.45 + 0.55 * (m.light / Math.max(1, m.maxLight));
      const gs = this.glowSprite(glowHex);
      g.globalCompositeOperation = 'lighter';
      if (m.state === 'fly' && !spent) {
        const n = v.tx.length;
        for (let i = 0; i < n - 1; i++) {
          const a = ((i + 1) / n) * 0.35 * lightFrac;
          const r = m.r * (1.2 + (i / n) * 1.4);
          g.globalAlpha = a;
          g.drawImage(gs, v.tx[i] - r * 1.6, v.ty[i] - r * 1.6, r * 3.2, r * 3.2);
        }
      }
      const gr = m.r * 3.4 * lightFrac * scale;
      g.globalAlpha = 0.9;
      g.drawImage(gs, x - gr, y - gr, gr * 2, gr * 2);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      const kind = m.kind !== 'main' ? 'plain' : m.look === 'prism' ? 'prism' : m.look === 'iron' ? 'iron' : style.id === 'starry' && m.look === 'plain' ? 'starry' : 'plain';
      const core =
        spent ? '#b9b4cc' : m.kind === 'rainbow' ? '#ffffff' : m.kind === 'spark' ? '#ffe3f0' : m.look === 'gold' ? '#fff0b0' : m.look === 'iron' ? '#dfe6ff' : style.core;
      const rim =
        spent ? '#6d6789' : m.kind === 'rainbow' ? glowHex : m.kind === 'spark' ? '#ff86bf' : m.look === 'gold' ? '#d99a12' : m.look === 'iron' ? '#7f8db8' : style.glow === 'rainbow' ? glowHex : style.glow;
      const cs = this.coreSprite(core, rim, kind);
      const r = m.r * scale;
      g.globalAlpha = spent ? 0.7 : 1;
      g.drawImage(cs, x - r, y - r, r * 2, r * 2);
      g.globalAlpha = 1;
    }
    // seeds flying down to join the launcher
    for (const f of this.flyers) {
      const t = Math.min(1, f.t / f.dur);
      const e = ease(t);
      const x = f.x0 + (lx - f.x0) * e;
      const y = f.y0 + (FLOOR - 6 - f.y0) * e - Math.sin(t * Math.PI) * 50;
      const gs = this.glowSprite('#ffd43f');
      g.globalCompositeOperation = 'lighter';
      g.drawImage(gs, x - 16, y - 16, 32, 32);
      g.globalCompositeOperation = 'source-over';
      const cs = this.coreSprite('#fff3c8', '#d99a12', 'plain');
      g.drawImage(cs, x - 5, y - 5, 10, 10);
    }
  }

  private drawLauncher(g: CanvasRenderingContext2D, w: World, style: MarbleStyle, waiting: number) {
    const x = this.launcherVis;
    const y = FLOOR;
    // a little brass cup with a marble in it
    const gs = this.glowSprite(style.glow === 'rainbow' ? hueHex((this.time * 120) % 360) : style.glow);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.5 + 0.15 * Math.sin(this.time * 2.2);
    g.drawImage(gs, x - 26, y - 30, 52, 52);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    const r = w.aimRadius();
    if (w.state === 'aim' || waiting > 0) {
      const cs = this.coreSprite(style.core, style.glow === 'rainbow' ? hueHex((this.time * 120) % 360) : style.glow, style.id === 'starry' ? 'starry' : 'plain');
      g.drawImage(cs, x - r, y - r * 2, r * 2, r * 2);
    }
    const cup = g.createLinearGradient(x - 10, 0, x + 10, 0);
    cup.addColorStop(0, '#7a4a14');
    cup.addColorStop(0.45, '#f2c46a');
    cup.addColorStop(1, '#6b3d0f');
    g.fillStyle = cup;
    g.beginPath();
    g.moveTo(x - 10, y - 2);
    g.quadraticCurveTo(x, y + 9, x + 10, y - 2);
    g.lineTo(x + 7, y - 3.5);
    g.quadraticCurveTo(x, y + 4, x - 7, y - 3.5);
    g.closePath();
    g.fill();
    // how many are left to throw
    const n = w.state === 'aim' ? w.count : waiting;
    if (n > 0) {
      const label = `×${n}`;
      g.font = '600 11px Fredoka, system-ui, sans-serif';
      const tw = g.measureText(label).width;
      const lx = Math.max(tw / 2 + 6, Math.min(W - tw / 2 - 6, x + (x > W - 60 ? -26 : 26)));
      g.fillStyle = 'rgba(10,6,20,0.55)';
      pill(g, lx - tw / 2 - 5, y - 21, tw + 10, 15);
      g.fill();
      g.fillStyle = '#fff6e0';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, lx, y - 13.2);
    }
  }

  private drawAim(g: CanvasRenderingContext2D, w: World, angle: number, bounces: number, style: MarbleStyle) {
    const pts = w.trace(angle, bounces);
    const r = w.aimRadius();
    let total = 0;
    const maxLen = 210 + bounces * 150;
    const glow = style.glow === 'rainbow' ? '#ffffff' : style.glow;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const seg = i === 0 ? len : Math.min(len, maxLen - total);
      if (seg <= 0) break;
      const n = Math.floor(seg / 9);
      for (let k = 1; k <= n; k++) {
        const t = (k * 9) / len;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        const fade = i === 0 ? 1 - (k / Math.max(1, n)) * 0.3 : Math.max(0, 0.6 - (total + k * 9) / maxLen);
        g.globalAlpha = 0.85 * fade;
        g.fillStyle = i === 0 ? '#ffffff' : mix(glow, '#ffffff', 0.5);
        g.beginPath();
        g.arc(x, y, i === 0 ? 1.7 : 1.3, 0, Math.PI * 2);
        g.fill();
      }
      total += seg;
      if (i === 0) {
        g.globalAlpha = 0.6;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(b.x, b.y, r, 0, Math.PI * 2);
        g.stroke();
      }
      if (total >= maxLen) break;
    }
    g.globalAlpha = 1;
  }

  private drawFx(g: CanvasRenderingContext2D, style: MarbleStyle) {
    g.globalCompositeOperation = 'lighter';
    for (const p of this.sparks) {
      const t = p.t / p.dur;
      const a = 1 - t;
      g.globalAlpha = a;
      g.fillStyle = p.hex;
      const s = p.size * (1 - t * 0.5);
      if (p.star) {
        g.fillRect(p.x - s, p.y - s * 0.22, s * 2, s * 0.44);
        g.fillRect(p.x - s * 0.22, p.y - s, s * 0.44, s * 2);
      } else g.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    for (const r of this.rings) {
      const t = r.t / r.dur;
      const e = 1 - Math.pow(1 - t, 3);
      g.globalAlpha = (1 - t) * 0.8;
      g.strokeStyle = r.hex;
      g.lineWidth = r.w * (1 - t * 0.6);
      g.beginPath();
      g.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, Math.PI * 2);
      g.stroke();
    }
    for (const b of this.bolts) {
      const t = b.t / b.dur;
      g.globalAlpha = 1 - t;
      g.strokeStyle = b.hex;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(b.pts[0], b.pts[1]);
      for (let i = 2; i < b.pts.length; i += 2) g.lineTo(b.pts[i], b.pts[i + 1]);
      g.stroke();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 0.8;
      g.stroke();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    for (const t of this.texts) {
      const p = t.t / t.dur;
      const pop = t.big ? Math.min(1, t.t / 0.18) : 1;
      const scale = t.big ? 0.6 + 0.4 * (1 - Math.pow(1 - pop, 3)) + (pop >= 1 ? 0.04 * Math.sin(t.t * 8) : 0) : 1;
      const a = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
      const y = t.y - (t.big ? p * 10 : p * 22);
      g.save();
      g.translate(t.x, y);
      g.scale(scale, scale);
      g.globalAlpha = a;
      g.font = `${t.big ? 700 : 600} ${t.size}px Fredoka, system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (t.big) {
        g.lineWidth = 5;
        g.strokeStyle = 'rgba(20,8,40,0.6)';
        g.strokeText(t.s, 0, 0);
      }
      g.fillStyle = t.hex;
      g.fillText(t.s, 0, 0);
      g.restore();
    }
    void style;
  }
}

