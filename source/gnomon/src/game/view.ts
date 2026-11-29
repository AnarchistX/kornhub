// The garden on a canvas: a small diorama on a floating plinth. Standing stones cast soft shadows
// that sweep round as the sun crosses the sky from east to west; at night the lanterns glow. Each
// plant shows what it wants through the day as a row of beads: gold for sun, indigo for shade,
// filled in when it has it.
import { bits, DAY, lightMap, LANTERN_REACH, noonLen, shadeMap, type Layout, type Plant, type Puzzle, type Tile } from '../engine/garden';

type RGB = [number, number, number];
const rgb = (c: RGB, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (k: number) => k * k * (3 - 2 * k);
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export interface Palette {
  grass: [RGB, RGB];
  soil: RGB;
  rock: RGB;
  sky: [RGB, RGB][]; // morning, noon, evening, night: top and bottom
}

export const PALETTES: Palette[] = [
  // I First Light: dew and peach skies
  {
    grass: [hex('#a3d18e'), hex('#96c682')],
    soil: hex('#7b5b45'),
    rock: hex('#c9b8a3'),
    sky: [
      [hex('#f4b9a6'), hex('#fbe7d9')],
      [hex('#9fd2ee'), hex('#eaf7fb')],
      [hex('#ef9a6a'), hex('#f9d9b2')],
      [hex('#151b40'), hex('#30366a')],
    ],
  },
  // II High Sun: gold
  {
    grass: [hex('#b9d576'), hex('#accb69')],
    soil: hex('#86613f'),
    rock: hex('#d6c49e'),
    sky: [
      [hex('#f6c79b'), hex('#fdf0d8')],
      [hex('#8ccdf2'), hex('#f2fbff')],
      [hex('#f0a35d'), hex('#fbe0a8')],
      [hex('#171c43'), hex('#343a70')],
    ],
  },
  // III The Long Day: olive and stone
  {
    grass: [hex('#a9c07f'), hex('#9db574')],
    soil: hex('#6f5641'),
    rock: hex('#b3ab9c'),
    sky: [
      [hex('#e8b9a0'), hex('#f6e6d6')],
      [hex('#a5cfe3'), hex('#edf5f6')],
      [hex('#e2925f'), hex('#f3d2a8')],
      [hex('#141a3c'), hex('#2d3366')],
    ],
  },
  // IV Lichen: mist and moss
  {
    grass: [hex('#93b59e'), hex('#88aa93')],
    soil: hex('#5d5145'),
    rock: hex('#a7aaa0'),
    sky: [
      [hex('#d4c3c8'), hex('#eee8e8')],
      [hex('#b8d2dc'), hex('#eef3f3')],
      [hex('#d39d83'), hex('#efd8c4')],
      [hex('#141a37'), hex('#2a3060')],
    ],
  },
  // V Nightfall: blue hour
  {
    grass: [hex('#86b293'), hex('#7ba788')],
    soil: hex('#584a43'),
    rock: hex('#a4a3ad'),
    sky: [
      [hex('#d9a9b3'), hex('#f1dede')],
      [hex('#97c4e6'), hex('#e6f2fa')],
      [hex('#d98a6f'), hex('#f0c9ad')],
      [hex('#0e1333'), hex('#262c5c')],
    ],
  },
  // VI Fallow: heather and stubble, late in the year
  {
    grass: [hex('#b4bd88'), hex('#a7b17c')],
    soil: hex('#6e5040'),
    rock: hex('#c4b6a6'),
    sky: [
      [hex('#e3b4c0'), hex('#f6e4e6')],
      [hex('#a9c9e0'), hex('#eef4f7')],
      [hex('#e69a76'), hex('#f5d3b6')],
      [hex('#1a1638'), hex('#352f66')],
    ],
  },
  // daily: sage and slate
  {
    grass: [hex('#99c7a8'), hex('#8dbb9c')],
    soil: hex('#6a5546'),
    rock: hex('#b8b2a6'),
    sky: [
      [hex('#efc0ad'), hex('#f8eadf')],
      [hex('#a2d3e8'), hex('#edf7f8')],
      [hex('#eb9d72'), hex('#f6d8b8')],
      [hex('#131a3e'), hex('#2e3568')],
    ],
  },
];

const STONE: [RGB, RGB, RGB] = [hex('#f2e5cb'), hex('#dbc49c'), hex('#b49c76')];
const RUIN: [RGB, RGB, RGB] = [hex('#c4c2b8'), hex('#a3a199'), hex('#7e7c75')];
const MOSS = hex('#76a05a');
const SUN = hex('#f0b13a');
const SHADE = hex('#3d4290');
const MOON = hex('#dfe6ff');
const SHADOW = hex('#2a3170');

export type Piece = { kind: 'stone'; h: number } | { kind: 'lantern' };

export interface Ghost {
  piece: Piece;
  x: number; // canvas px
  y: number;
  tile: Tile | null; // snapped tile when over a free one
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
  c: RGB;
  kind: 'pollen' | 'petal' | 'firefly' | 'spark';
}

export class GardenView {
  private c: CanvasRenderingContext2D;
  private layer: HTMLCanvasElement;
  private lc: CanvasRenderingContext2D;
  W = 1;
  H = 1;
  dpr = 1;
  ts = 40;
  ox = 0;
  oy = 0;
  private K = 0.74; // how squashed the ground looks (the board's tilt)
  private HZ = 0.44; // one unit of stone height, in tiles
  time = 0;
  private target = 0;
  private raf = 0;
  private last = 0;
  private stopped = false;
  private motes: Mote[] = [];
  private happy: boolean[] = [];
  private pop: number[] = [];
  private winAt = -1;
  private t = 0; // seconds since start, for idle animation
  puzzle: Puzzle;
  layout: Layout = { stones: [], lanterns: [] };
  palette = 0;
  ghost: Ghost | null = null;
  showFree = false;
  /** Push the garden sideways, as a share of the width (for the share image). */
  shiftX = 0;
  /** A hint: a ring where a piece belongs, or (lift) on a piece that's in the way. */
  hint: { at: Tile; until: number; lift?: boolean } | null = null;
  onHappyChange?: (i: number, happy: boolean) => void;

  constructor(
    public canvas: HTMLCanvasElement,
    puzzle: Puzzle,
  ) {
    this.c = canvas.getContext('2d')!;
    this.layer = document.createElement('canvas');
    this.lc = this.layer.getContext('2d')!;
    this.puzzle = puzzle;
    this.resize();
    this.syncHappy(false);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    this.stopped = true;
    cancelAnimationFrame(this.raf);
  }

  refit() {
    this.fit();
  }

  setPuzzle(p: Puzzle, palette: number) {
    this.puzzle = p;
    this.palette = palette;
    this.layout = { stones: [], lanterns: [] };
    this.winAt = -1;
    this.motes = [];
    this.fit();
    this.syncHappy(false);
  }

  setLayout(l: Layout) {
    this.layout = l;
    this.syncHappy(true);
  }

  /** Move the sun: 0 morning, 1 noon, 2 evening, 3 night. */
  setTime(t: number, instant = false) {
    this.target = t;
    if (instant) this.time = t;
    this.syncHappy(true);
  }

  celebrate() {
    this.winAt = this.t;
  }

  /** Seconds since the view started (its animation clock). */
  get clock() {
    return this.t;
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2.5, window.devicePixelRatio || 1);
    this.W = Math.max(1, Math.round(r.width * this.dpr));
    this.H = Math.max(1, Math.round(r.height * this.dpr));
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.layer.width = this.W;
    this.layer.height = this.H;
    this.fit();
  }

  private fit() {
    const p = this.puzzle;
    const { W, H } = this;
    const top = Math.max(H * 0.2, 0);
    const bottom = H * 0.06;
    const tsW = (W * 0.9) / p.w;
    const tsH = (H - top - bottom) / (p.h * this.K + 0.5 + 1.1);
    this.ts = Math.min(tsW, tsH, 150 * this.dpr);
    const bw = p.w * this.ts;
    const bh = p.h * this.ts * this.K;
    this.ox = (W - bw) / 2 + this.shiftX * W;
    const free = H - top - bottom - bh - this.ts * 0.5;
    this.oy = top + this.ts * 1.1 + Math.max(0, free - this.ts * 1.1) * 0.45;
  }

  // ---------------------------------------------------------------- geometry
  /** Ground point (in tiles, centre of tile (x,y) is x+0.5,y+0.5) to canvas px. */
  private P(gx: number, gy: number): [number, number] {
    return [this.ox + gx * this.ts, this.oy + gy * this.ts * this.K];
  }

  toCanvas(clientX: number, clientY: number): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [(clientX - r.left) * this.dpr, (clientY - r.top) * this.dpr];
  }

  tileAt(clientX: number, clientY: number): Tile | null {
    const [x, y] = this.toCanvas(clientX, clientY);
    const gx = Math.floor((x - this.ox) / this.ts);
    const gy = Math.floor((y - this.oy) / (this.ts * this.K));
    if (gx < 0 || gy < 0 || gx >= this.puzzle.w || gy >= this.puzzle.h) return null;
    return gy * this.puzzle.w + gx;
  }

  /** Where a tile's centre is on the page (for tests and tutorials). */
  tileCenterClient(t: Tile): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    const [x, y] = this.P((t % this.puzzle.w) + 0.5, Math.floor(t / this.puzzle.w) + 0.5);
    return [r.left + x / this.dpr, r.top + y / this.dpr];
  }

  /** A placed piece under the pointer: its body as well as its tile. */
  pieceAt(clientX: number, clientY: number): { kind: 'stone' | 'lantern'; index: number } | null {
    const [x, y] = this.toCanvas(clientX, clientY);
    const w = this.puzzle.w;
    const hit = (at: Tile, hgt: number) => {
      const [cx, cy] = this.P((at % w) + 0.5, Math.floor(at / w) + 0.5);
      const half = this.ts * 0.36;
      return x > cx - half && x < cx + half && y > cy - hgt * this.ts - this.ts * 0.2 && y < cy + this.ts * this.K * 0.45;
    };
    // the piece standing on the tile under the pointer comes first, then any body overlapping it
    const tile = this.tileAt(clientX, clientY);
    const si = this.layout.stones.findIndex((s) => s.at === tile);
    if (si >= 0) return { kind: 'stone', index: si };
    const li = this.layout.lanterns.indexOf(tile ?? -1);
    if (li >= 0) return { kind: 'lantern', index: li };
    for (let i = this.layout.stones.length - 1; i >= 0; i--) if (hit(this.layout.stones[i].at, this.layout.stones[i].h * this.HZ + 0.15)) return { kind: 'stone', index: i };
    for (let i = this.layout.lanterns.length - 1; i >= 0; i--) if (hit(this.layout.lanterns[i], 0.6)) return { kind: 'lantern', index: i };
    return null;
  }

  // ---------------------------------------------------------------- state
  private shade(): Uint8Array {
    return shadeMap(this.puzzle, this.layout.stones);
  }

  private syncHappy(notify: boolean) {
    const sh = this.shade();
    const li = this.puzzle.lanterns ? lightMap(this.puzzle, this.layout.stones, this.layout.lanterns) : null;
    this.puzzle.plants.forEach((pl, i) => {
      const ok = plantOk(pl, sh, li);
      if (this.happy[i] !== ok) {
        if (notify && this.happy[i] !== undefined) {
          this.pop[i] = this.t;
          this.onHappyChange?.(i, ok);
        }
        this.happy[i] = ok;
      }
    });
    this.happy.length = this.puzzle.plants.length;
  }

  // ---------------------------------------------------------------- frame
  private frame = (ms: number) => {
    if (this.stopped) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (ms - this.last) / 1000);
    this.last = ms;
    this.t += dt;
    // the sun eases toward where it's asked to be; during the celebration it runs the whole day
    if (this.winAt >= 0) {
      const k = (this.t - this.winAt) / 4.2;
      const end = this.puzzle.lanterns ? 3 : 2;
      this.time = k < 1 ? ease(clamp(k, 0, 1)) * end : end;
    } else {
      const d = this.target - this.time;
      this.time += d * (1 - Math.exp(-dt * 5.5));
      if (Math.abs(d) < 0.002) this.time = this.target;
    }
    this.draw(dt);
  };

  // ---------------------------------------------------------------- drawing
  private draw(dt: number) {
    const { c, W, H, ts } = this;
    const p = this.puzzle;
    const pal = PALETTES[this.palette] ?? PALETTES[0];
    const t = this.time;
    const night = clamp(t - 2, 0, 1);
    const dusk = clamp(t - 1, 0, 1);

    // sky: blend between the stations of the day
    const sky = (i: number): [RGB, RGB] => pal.sky[clamp(i, 0, 3)];
    const i0 = Math.floor(clamp(t, 0, 2.999));
    const k = t - i0;
    const [a0, b0] = sky(i0);
    const [a1, b1] = sky(i0 + 1);
    const top = mix(a0, a1, ease(k));
    const bot = mix(b0, b1, ease(k));
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(top));
    g.addColorStop(1, rgb(bot));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    this.drawSky(t, night);

    // the plinth: earth and rock under the grass, floating
    const [bx0, by0] = this.P(0, 0);
    const [bx1, by1] = this.P(p.w, p.h);
    const depth = ts * 0.48;
    c.fillStyle = `rgba(20,24,50,${0.07 + 0.08 * night})`;
    c.beginPath();
    c.ellipse((bx0 + bx1) / 2, by1 + depth + ts * 0.32, (bx1 - bx0) * 0.44, ts * 0.16, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = rgb(pal.rock);
    roundRect(c, bx0, by1 - ts * 0.1, bx1 - bx0, depth + ts * 0.1, ts * 0.12);
    c.fill();
    c.fillStyle = rgb(pal.soil);
    c.fillRect(bx0, by1 - 2, bx1 - bx0, depth * 0.42);
    c.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < p.w * 3; i++) {
      const x = bx0 + hash(i * 3.1) * (bx1 - bx0);
      const y = by1 + depth * (0.5 + hash(i * 7.7) * 0.4);
      c.fillRect(x, y, ts * 0.12, ts * 0.04);
    }

    // grass tiles
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const [tx, ty] = this.P(x, y);
        const v = hash(x * 13 + y * 7 + this.palette);
        c.fillStyle = rgb(mix(pal.grass[(x + y) % 2], [255, 255, 240], v * 0.06));
        c.fillRect(tx, ty, ts + 0.5, ts * this.K + 0.5);
        // a few blades of grass
        c.fillStyle = rgb(mix(pal.grass[1], [40, 80, 40], 0.18), 0.5);
        for (let b = 0; b < 3; b++) {
          const gx = tx + ts * (0.15 + hash(x * 5 + y * 11 + b) * 0.7);
          const gy = ty + ts * this.K * (0.2 + hash(x * 17 + y * 3 + b * 5) * 0.65);
          c.fillRect(gx, gy, Math.max(1, ts * 0.025), ts * 0.07);
        }
      }
    // subtle seams
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.lineWidth = Math.max(1, ts * 0.015);
    c.beginPath();
    for (let x = 1; x < p.w; x++) {
      const [sx0, sy0] = this.P(x, 0);
      c.moveTo(sx0, sy0);
      c.lineTo(sx0, by1);
    }
    for (let y = 1; y < p.h; y++) {
      const [sx0, sy0] = this.P(0, y);
      c.moveTo(sx0, sy0);
      c.lineTo(bx1, sy0);
    }
    c.stroke();
    // the board's front lip
    c.fillStyle = 'rgba(255,255,255,0.22)';
    c.fillRect(bx0, by1 - Math.max(1, ts * 0.02), bx1 - bx0, Math.max(1, ts * 0.03));

    // ponds
    for (const f of p.fixed)
      if (f.kind === 'pond') {
        const [tx, ty] = this.P(f.at % p.w, Math.floor(f.at / p.w));
        this.drawPond(tx, ty, ts, f.at);
      }

    // free tiles while placing
    if (this.showFree || this.ghost) {
      const occ = this.occupied();
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 4);
      for (let i = 0; i < p.w * p.h; i++) {
        if (occ[i]) continue;
        const [tx, ty] = this.P(i % p.w, Math.floor(i / p.w));
        c.strokeStyle = `rgba(255,255,255,${0.35 + 0.25 * pulse})`;
        c.lineWidth = Math.max(1, ts * 0.025);
        roundRect(c, tx + ts * 0.12, ty + ts * this.K * 0.12, ts * 0.76, ts * this.K * 0.76, ts * 0.1);
        c.stroke();
      }
    }

    // shadows, all into one layer so overlaps don't darken twice
    const sunUp = 1 - night;
    if (sunUp > 0.01) {
      const lc = this.lc;
      lc.setTransform(1, 0, 0, 1, 0, 0);
      lc.clearRect(0, 0, W, H);
      lc.fillStyle = rgb(SHADOW);
      const casters: { at: Tile; h: number }[] = [...p.fixed.filter((f) => f.h > 0).map((f) => ({ at: f.at, h: f.h })), ...this.layout.stones];
      const g2 = this.ghost;
      if (g2 && g2.tile !== null && g2.piece.kind === 'stone') casters.push({ at: g2.tile, h: g2.piece.h });
      for (const s of casters) this.shadowPoly(lc, s.at, s.h, Math.min(t, 2));
      // keep shadows on the garden
      lc.globalCompositeOperation = 'destination-in';
      lc.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
      lc.globalCompositeOperation = 'source-over';
      c.save();
      c.globalAlpha = (0.27 + 0.07 * dusk) * sunUp;
      c.globalCompositeOperation = 'multiply';
      c.drawImage(this.layer, 0, 0);
      c.restore();
    }

    // objects, back to front
    const items: { y: number; x: number; draw: () => void }[] = [];
    p.plants.forEach((pl, i) => items.push({ y: Math.floor(pl.at / p.w), x: pl.at % p.w, draw: () => this.drawPlant(pl, i) }));
    for (const f of p.fixed) if (f.kind === 'ruin') items.push({ y: Math.floor(f.at / p.w), x: f.at % p.w, draw: () => this.drawStone(f.at, f.h, true, 1) });
    for (const s of this.layout.stones) items.push({ y: Math.floor(s.at / p.w), x: s.at % p.w, draw: () => this.drawStone(s.at, s.h, false, 1) });
    for (const l of this.layout.lanterns) items.push({ y: Math.floor(l / p.w), x: l % p.w, draw: () => this.drawLantern(l, 1) });
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    for (const it of items) it.draw();

    // night: darkness, then lantern light on the tiles it reaches
    if (night > 0.01) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = `rgba(40,46,110,${0.62 * night})`;
      c.fillRect(0, 0, W, H);
      c.restore();
      if (p.lanterns) {
        const li = lightMap(p, this.layout.stones, this.layout.lanterns);
        c.save();
        c.globalCompositeOperation = 'screen';
        for (let i = 0; i < p.w * p.h; i++) {
          if (!li[i]) continue;
          const [tx, ty] = this.P(i % p.w, Math.floor(i / p.w));
          const gl = c.createRadialGradient(tx + ts / 2, ty + (ts * this.K) / 2, 0, tx + ts / 2, ty + (ts * this.K) / 2, ts * 0.75);
          gl.addColorStop(0, `rgba(255,190,90,${0.5 * night})`);
          gl.addColorStop(1, 'rgba(255,190,90,0)');
          c.fillStyle = gl;
          c.fillRect(tx - ts * 0.3, ty - ts * 0.3, ts * 1.6, ts * 1.6);
        }
        c.restore();
        for (const l of this.layout.lanterns) this.lanternFlame(l, night);
        // moonflowers glow when lit
        p.plants.forEach((pl) => {
          if (!pl.moon || !li[pl.at]) return;
          const [cx, cy] = this.P((pl.at % p.w) + 0.5, Math.floor(pl.at / p.w) + 0.5);
          const gl = c.createRadialGradient(cx, cy - ts * 0.2, 0, cx, cy - ts * 0.2, ts * 0.5);
          gl.addColorStop(0, `rgba(230,240,255,${0.55 * night})`);
          gl.addColorStop(1, 'rgba(230,240,255,0)');
          c.fillStyle = gl;
          c.fillRect(cx - ts, cy - ts, ts * 2, ts * 2);
        });
      }
    }

    // the piece being placed
    if (this.ghost) this.drawGhost(this.ghost);
    // a hint: a ring on the tile where a stone belongs, or a rose ring and a rising arrow over a
    // piece that should come back to the basket
    if (this.hint && this.t < this.hint.until) {
      const hn = this.hint;
      const [cx, cy] = this.P((hn.at % p.w) + 0.5, Math.floor(hn.at / p.w) + 0.5);
      const k2 = 0.5 + 0.5 * Math.sin(this.t * 5);
      c.strokeStyle = hn.lift ? `rgba(255,190,170,${0.6 + 0.35 * k2})` : `rgba(255,255,255,${0.5 + 0.4 * k2})`;
      c.lineWidth = Math.max(2, ts * 0.05);
      c.beginPath();
      c.ellipse(cx, cy, ts * (0.38 + 0.05 * k2), ts * this.K * (0.38 + 0.05 * k2), 0, 0, Math.PI * 2);
      c.stroke();
      if (hn.lift) {
        const st = this.layout.stones.find((x) => x.at === hn.at);
        const top = cy - (st ? st.h * this.HZ * ts + ts * 0.18 : ts * 0.95) - ts * (0.22 + 0.1 * Math.abs(Math.sin(this.t * 3)));
        const a = ts * 0.16;
        c.save();
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.lineWidth = Math.max(2.5, ts * 0.07);
        c.strokeStyle = 'rgba(70,40,40,0.25)';
        c.beginPath();
        c.moveTo(cx - a, top + a * 0.75 + 1.5);
        c.lineTo(cx, top + 1.5);
        c.lineTo(cx + a, top + a * 0.75 + 1.5);
        c.stroke();
        c.strokeStyle = 'rgba(255,236,228,0.95)';
        c.beginPath();
        c.moveTo(cx - a, top + a * 0.75);
        c.lineTo(cx, top);
        c.lineTo(cx + a, top + a * 0.75);
        c.stroke();
        c.restore();
      }
    }

    // what each plant wants, always on top
    p.plants.forEach((pl, i) => this.drawWish(pl, i));
    this.updateMotes(dt, night);
  }

  private occupied(): Uint8Array {
    const p = this.puzzle;
    const o = new Uint8Array(p.w * p.h);
    for (const f of p.fixed) o[f.at] = 1;
    for (const pl of p.plants) o[pl.at] = 1;
    for (const s of this.layout.stones) o[s.at] = 1;
    for (const l of this.layout.lanterns) o[l] = 1;
    return o;
  }

  private drawSky(t: number, night: number) {
    const { c, W, H } = this;
    const R = Math.min(W * 0.42, H * 0.3);
    const cx = W / 2;
    const cy = this.oy - this.ts * 0.6;
    // the sun's path, faint
    c.strokeStyle = `rgba(255,255,255,${0.25 * (1 - night)})`;
    c.lineWidth = Math.max(1, this.dpr);
    c.setLineDash([this.dpr * 3, this.dpr * 6]);
    c.beginPath();
    c.ellipse(cx, cy, R, R * 0.62, 0, Math.PI, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    // stars
    if (night > 0) {
      for (let i = 0; i < 60; i++) {
        const tw = 0.5 + 0.5 * Math.sin(this.t * 1.5 + i);
        c.fillStyle = `rgba(255,255,255,${night * (0.25 + 0.5 * tw * hash(i * 9))})`;
        c.fillRect(hash(i) * W, hash(i * 3) * (cy + R * 0.1), this.dpr * 1.4, this.dpr * 1.4);
      }
    }
    // the sun: east (right) in the morning, high at noon, west (left) in the evening
    const a = (clamp(t, 0, 2) / 2) * Math.PI;
    const sx = cx + Math.cos(a) * R;
    const sy = cy - Math.sin(a) * R * 0.62;
    const sr = Math.max(8 * this.dpr, this.ts * 0.32);
    const sunA = 1 - night;
    if (sunA > 0.01) {
      const warm = Math.abs(1 - t) > 0.5 ? 1 : Math.abs(1 - t) * 2;
      const col = mix([255, 246, 214], [255, 196, 120], clamp(warm, 0, 1));
      const gl = c.createRadialGradient(sx, sy, 0, sx, sy, sr * 4);
      gl.addColorStop(0, rgb(col, 0.55 * sunA));
      gl.addColorStop(1, rgb(col, 0));
      c.fillStyle = gl;
      c.fillRect(sx - sr * 4, sy - sr * 4, sr * 8, sr * 8);
      c.fillStyle = rgb(col, sunA);
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }
    if (night > 0.01) {
      const mx = cx + R * 0.55;
      const my = cy - R * 0.45;
      const gl = c.createRadialGradient(mx, my, 0, mx, my, sr * 4);
      gl.addColorStop(0, `rgba(220,228,255,${0.35 * night})`);
      gl.addColorStop(1, 'rgba(220,228,255,0)');
      c.fillStyle = gl;
      c.fillRect(mx - sr * 4, my - sr * 4, sr * 8, sr * 8);
      c.fillStyle = `rgba(236,240,255,${night})`;
      c.beginPath();
      c.arc(mx, my, sr * 0.8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgb(PALETTES[this.palette].sky[3][0], night);
      c.beginPath();
      c.arc(mx + sr * 0.35, my - sr * 0.15, sr * 0.7, 0, Math.PI * 2);
      c.fill();
    }
  }

  /** A stone's shadow on the ground at time t (0..2): long west, short south, long east. */
  private shadowPoly(lc: CanvasRenderingContext2D, at: Tile, h: number, t: number) {
    const w = this.puzzle.w;
    const gx = (at % w) + 0.5;
    const gy = Math.floor(at / w) + 0.5;
    const ang = Math.PI - (t * Math.PI) / 2; // west, then south, then east
    const len = h - (h - noonLen(h)) * Math.sin((Math.PI * t) / 2) + 0.42;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const nx = -dy;
    const ny = dx;
    const w0 = 0.3;
    const w1 = 0.27;
    const ex = gx + dx * len;
    const ey = gy + dy * len;
    const pts: [number, number][] = [
      [gx + nx * w0, gy + ny * w0],
      [ex + nx * w1, ey + ny * w1],
      [ex - nx * w1, ey - ny * w1],
      [gx - nx * w0, gy - ny * w0],
    ];
    lc.beginPath();
    pts.forEach(([px, py], i) => {
      const [sx, sy] = this.P(px, py);
      if (i) lc.lineTo(sx, sy);
      else lc.moveTo(sx, sy);
    });
    lc.closePath();
    lc.fill();
    // rounded ends
    const [ecx, ecy] = this.P(ex, ey);
    lc.beginPath();
    lc.ellipse(ecx, ecy, this.ts * w1, this.ts * w1 * this.K, 0, 0, Math.PI * 2);
    lc.fill();
    const [scx, scy] = this.P(gx, gy);
    lc.beginPath();
    lc.ellipse(scx, scy, this.ts * w0, this.ts * w0 * this.K, 0, 0, Math.PI * 2);
    lc.fill();
  }

  private drawPond(tx: number, ty: number, ts: number, at: Tile) {
    const c = this.c;
    const k = this.K;
    const g = c.createLinearGradient(0, ty, 0, ty + ts * k);
    g.addColorStop(0, '#6fb2c9');
    g.addColorStop(1, '#4b8fae');
    c.fillStyle = g;
    roundRect(c, tx + ts * 0.06, ty + ts * k * 0.06, ts * 0.88, ts * k * 0.88, ts * 0.22);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.45)';
    c.lineWidth = Math.max(1, ts * 0.02);
    for (let i = 0; i < 2; i++) {
      const ph = (this.t * 0.4 + i * 0.5 + hash(at)) % 1;
      const yy = ty + ts * k * (0.3 + 0.4 * ph);
      c.globalAlpha = Math.sin(ph * Math.PI) * 0.8;
      c.beginPath();
      c.moveTo(tx + ts * 0.25, yy);
      c.lineTo(tx + ts * 0.55, yy);
      c.stroke();
    }
    c.globalAlpha = 1;
    // a lily pad
    c.fillStyle = '#5f9e5a';
    c.beginPath();
    c.ellipse(tx + ts * 0.68, ty + ts * k * 0.62, ts * 0.13, ts * k * 0.11, 0, 0.3, Math.PI * 2 - 0.2);
    c.lineTo(tx + ts * 0.68, ty + ts * k * 0.62);
    c.fill();
  }

  /** A standing stone (or a ruin), carved with its height. */
  private drawStone(at: Tile, h: number, ruin: boolean, alpha: number, override?: [number, number]) {
    const { c, ts } = this;
    const w = this.puzzle.w;
    const [cx, cy] = override ?? this.P((at % w) + 0.5, Math.floor(at / w) + 0.5);
    const hh = h * this.HZ * ts + ts * 0.18;
    const bw = ts * (ruin ? 0.56 : 0.5);
    const col = ruin ? RUIN : STONE;
    c.save();
    c.globalAlpha = alpha;
    // contact shadow
    c.fillStyle = 'rgba(30,30,60,0.25)';
    c.beginPath();
    c.ellipse(cx, cy + ts * 0.04, bw * 0.62, bw * 0.24, 0, 0, Math.PI * 2);
    c.fill();
    // light comes from the sun's side: right in the morning, left in the evening
    const side = this.time < 1 ? 1 : -1;
    const x0 = cx - bw / 2;
    const yTop = cy - hh;
    // body
    const g = c.createLinearGradient(x0, 0, x0 + bw, 0);
    const lit = side > 0 ? [col[1], col[0]] : [col[0], col[1]];
    g.addColorStop(0, rgb(lit[0]));
    g.addColorStop(1, rgb(lit[1]));
    c.fillStyle = g;
    c.beginPath();
    if (ruin) {
      // broken top
      c.moveTo(x0, cy);
      c.lineTo(x0, yTop + bw * 0.25);
      c.lineTo(x0 + bw * 0.3, yTop + bw * 0.05);
      c.lineTo(x0 + bw * 0.5, yTop + bw * 0.22);
      c.lineTo(x0 + bw * 0.72, yTop);
      c.lineTo(x0 + bw, yTop + bw * 0.18);
      c.lineTo(x0 + bw, cy);
    } else {
      c.moveTo(x0, cy);
      c.lineTo(x0 + bw * 0.04, yTop + bw * 0.45);
      c.quadraticCurveTo(x0 + bw * 0.08, yTop, cx, yTop);
      c.quadraticCurveTo(x0 + bw * 0.92, yTop, x0 + bw * 0.96, yTop + bw * 0.45);
      c.lineTo(x0 + bw, cy);
    }
    c.closePath();
    c.fill();
    // the shaded flank
    c.fillStyle = rgb(col[2], 0.55);
    c.beginPath();
    if (side > 0) c.rect(x0, yTop + bw * 0.3, bw * 0.18, hh - bw * 0.3);
    else c.rect(x0 + bw * 0.82, yTop + bw * 0.3, bw * 0.18, hh - bw * 0.3);
    c.fill();
    // ground the base
    c.fillStyle = rgb(col[2], 0.5);
    c.fillRect(x0, cy - ts * 0.05, bw, ts * 0.05);
    if (ruin) {
      // moss on the ruin
      c.fillStyle = rgb(MOSS, 0.85);
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.ellipse(x0 + bw * (0.2 + hash(at * 3 + i) * 0.6), cy - hh * (0.15 + hash(at * 7 + i) * 0.6), bw * 0.12, bw * 0.07, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    // carved marks: one notch for each unit of height
    c.fillStyle = rgb(col[2], 0.85);
    const mh = Math.max(1.5, ts * 0.035);
    for (let i = 0; i < h; i++) {
      const yy = cy - ts * 0.2 - i * ts * 0.13;
      c.fillRect(cx - bw * 0.2, yy, bw * 0.4, mh);
    }
    c.restore();
  }

  private drawLantern(at: Tile, alpha: number, override?: [number, number]) {
    const { c, ts } = this;
    const w = this.puzzle.w;
    const [cx, cy] = override ?? this.P((at % w) + 0.5, Math.floor(at / w) + 0.5);
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = 'rgba(30,30,60,0.22)';
    c.beginPath();
    c.ellipse(cx, cy + ts * 0.03, ts * 0.22, ts * 0.08, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = rgb(STONE[1]);
    c.fillRect(cx - ts * 0.16, cy - ts * 0.08, ts * 0.32, ts * 0.08); // base
    c.fillRect(cx - ts * 0.05, cy - ts * 0.3, ts * 0.1, ts * 0.22); // post
    c.fillStyle = rgb(STONE[0]);
    c.fillRect(cx - ts * 0.14, cy - ts * 0.48, ts * 0.28, ts * 0.2); // light box
    c.fillStyle = rgb(STONE[2]);
    c.beginPath(); // roof
    c.moveTo(cx - ts * 0.22, cy - ts * 0.47);
    c.lineTo(cx, cy - ts * 0.62);
    c.lineTo(cx + ts * 0.22, cy - ts * 0.47);
    c.fill();
    c.fillStyle = '#f6c56a';
    c.fillRect(cx - ts * 0.07, cy - ts * 0.44, ts * 0.14, ts * 0.12); // window
    c.restore();
  }

  private lanternFlame(at: Tile, night: number) {
    const { c, ts } = this;
    const w = this.puzzle.w;
    const [cx, cy] = this.P((at % w) + 0.5, Math.floor(at / w) + 0.5);
    const fl = 0.85 + 0.15 * Math.sin(this.t * 9 + at);
    const gl = c.createRadialGradient(cx, cy - ts * 0.38, 0, cx, cy - ts * 0.38, ts * 0.6);
    gl.addColorStop(0, `rgba(255,214,130,${0.85 * night * fl})`);
    gl.addColorStop(1, 'rgba(255,214,130,0)');
    c.fillStyle = gl;
    c.fillRect(cx - ts * 0.6, cy - ts, ts * 1.2, ts * 1.2);
    c.fillStyle = `rgba(255,236,170,${night})`;
    c.fillRect(cx - ts * 0.07, cy - ts * 0.44, ts * 0.14, ts * 0.12);
  }

  private drawGhost(g: Ghost) {
    const p = this.puzzle;
    if (g.tile !== null) {
      const [cx, cy] = this.P((g.tile % p.w) + 0.5, Math.floor(g.tile / p.w) + 0.5);
      if (g.piece.kind === 'stone') this.drawStone(g.tile, g.piece.h, false, 0.7, [cx, cy]);
      else this.drawLantern(g.tile, 0.7, [cx, cy]);
    } else {
      const lift = this.ts * 0.25;
      if (g.piece.kind === 'stone') this.drawStone(-1, g.piece.h, false, 0.85, [g.x, g.y + lift]);
      else this.drawLantern(-1, 0.85, [g.x, g.y + lift]);
    }
  }

  // ---------------------------------------------------------------- plants
  private drawPlant(pl: Plant, i: number) {
    const { c, ts } = this;
    const w = this.puzzle.w;
    const [cx, cy0] = this.P((pl.at % w) + 0.5, Math.floor(pl.at / w) + 0.5);
    const happy = this.happy[i];
    const popK = this.pop[i] !== undefined ? clamp(1 - (this.t - this.pop[i]) / 0.45, 0, 1) : 0;
    const bounce = Math.sin(popK * Math.PI) * ts * 0.06;
    const cy = cy0 - bounce;
    const sway = Math.sin(this.t * 1.3 + i) * ts * 0.015;
    const win = this.winAt >= 0 ? clamp((this.t - this.winAt) / 1.2, 0, 1) : 0;
    const vivid = happy ? 1 : 0.45;
    c.save();
    // soil ring
    c.fillStyle = 'rgba(80,60,40,0.18)';
    c.beginPath();
    c.ellipse(cx, cy0 + ts * 0.03, ts * 0.22, ts * 0.08, 0, 0, Math.PI * 2);
    c.fill();
    if (pl.count !== undefined) {
      // lichen: a mossy cushion on a pebble
      c.fillStyle = rgb(mix([150, 150, 140], [120, 125, 118], 0.5));
      c.beginPath();
      c.ellipse(cx, cy - ts * 0.06, ts * 0.24, ts * 0.13, 0, 0, Math.PI * 2);
      c.fill();
      const mc = happy ? mix(MOSS, [190, 230, 120], 0.35) : mix(MOSS, [150, 150, 140], 0.55);
      for (let k = 0; k < 7; k++) {
        c.fillStyle = rgb(mix(mc, [255, 255, 255], hash(i * 9 + k) * 0.15));
        c.beginPath();
        c.arc(cx + (hash(i * 3 + k) - 0.5) * ts * 0.34, cy - ts * 0.1 - hash(i * 5 + k) * ts * 0.08, ts * (0.05 + hash(k * 7 + i) * 0.04), 0, Math.PI * 2);
        c.fill();
      }
    } else if (!pl.moon && pl.shade === DAY) {
      // fern: fronds that unfurl when happy
      const fc = happy ? hex('#3f8a4e') : hex('#8a9a6a');
      c.strokeStyle = rgb(fc);
      c.lineWidth = Math.max(1.5, ts * 0.035);
      c.lineCap = 'round';
      for (let f = -2; f <= 2; f++) {
        const ang = -Math.PI / 2 + f * 0.42 + sway / ts;
        const L = ts * (0.36 - Math.abs(f) * 0.04) * (happy ? 1 : 0.8);
        const ex = cx + Math.cos(ang) * L;
        const ey = cy - ts * 0.02 + Math.sin(ang) * L;
        c.beginPath();
        c.moveTo(cx, cy - ts * 0.02);
        c.quadraticCurveTo(cx + Math.cos(ang) * L * 0.5 - f * ts * 0.03, cy + Math.sin(ang) * L * 0.6, ex, ey + (happy ? 0 : ts * 0.06));
        c.stroke();
        for (let l = 1; l <= 3; l++) {
          const lx = cx + (ex - cx) * (l / 4);
          const ly = cy + (ey - cy) * (l / 4);
          c.beginPath();
          c.moveTo(lx, ly);
          c.lineTo(lx - ts * 0.06, ly - ts * 0.02);
          c.moveTo(lx, ly);
          c.lineTo(lx + ts * 0.06, ly - ts * 0.02);
          c.stroke();
        }
      }
    } else {
      // a flower: stem, two leaves, a bloom whose colour says what it is
      const stemTop = cy - ts * (0.38 + 0.05 * vivid);
      c.strokeStyle = rgb(mix(hex('#4f8a46'), [140, 140, 110], 1 - vivid));
      c.lineWidth = Math.max(1.5, ts * 0.03);
      c.beginPath();
      c.moveTo(cx, cy);
      c.quadraticCurveTo(cx + sway * 2, cy - ts * 0.18, cx + sway, stemTop);
      c.stroke();
      c.fillStyle = rgb(mix(hex('#5c9a50'), [150, 150, 120], 1 - vivid));
      c.beginPath();
      c.ellipse(cx - ts * 0.07, cy - ts * 0.12, ts * 0.07, ts * 0.03, -0.5, 0, Math.PI * 2);
      c.ellipse(cx + ts * 0.07, cy - ts * 0.16, ts * 0.07, ts * 0.03, 0.5, 0, Math.PI * 2);
      c.fill();
      let petal: RGB;
      let heart: RGB;
      if (pl.moon) {
        petal = hex('#f1f3ff');
        heart = hex('#c9d3ff');
      } else if (pl.shade === 0) {
        petal = hex('#f4c23c');
        heart = hex('#b0601e');
      } else {
        const sh = pl.shade ?? 0;
        // the more shade it wants, the deeper the blue
        petal = bits(sh) === 1 ? hex('#9d8fe0') : hex('#6e7bd6');
        heart = hex('#f6e7a8');
      }
      petal = mix(petal, [170, 165, 150], (1 - vivid) * 0.7);
      const open = happy ? 1 : 0.55;
      const pr = ts * 0.12 * (0.8 + 0.2 * open) * (1 + win * 0.25);
      const n = pl.moon ? 6 : 5;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + this.t * 0.1 * (pl.moon ? 1 : 0);
        c.fillStyle = rgb(mix(petal, [255, 255, 255], (k % 2) * 0.08));
        c.beginPath();
        c.ellipse(cx + sway + Math.cos(a) * pr * open, stemTop + Math.sin(a) * pr * open * 0.85, pr * 0.75, pr * 0.45, a, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = rgb(heart);
      c.beginPath();
      c.arc(cx + sway, stemTop, pr * 0.45, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  /** The beads: what the plant wants at each time, filled in when it has it. */
  private drawWish(pl: Plant, i: number) {
    const { c, ts } = this;
    const p = this.puzzle;
    const [cx, cy] = this.P((pl.at % p.w) + 0.5, Math.floor(pl.at / p.w) + 0.5);
    const y = cy + ts * this.K * 0.28;
    const r = Math.max(3.4 * this.dpr, ts * 0.08);
    const sh = shadeMap(p, this.layout.stones)[pl.at] & DAY;
    const cur = Math.round(clamp(this.time, 0, 3));
    const bead = (x: number, col: RGB, filled: boolean, big: boolean) => {
      const rr = big ? r * 1.25 : r;
      c.beginPath();
      c.arc(x, y, rr, 0, Math.PI * 2);
      if (filled) {
        c.fillStyle = rgb(col);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.85)';
        c.lineWidth = Math.max(1, rr * 0.28);
        c.stroke();
      } else {
        c.fillStyle = 'rgba(255,255,255,0.55)';
        c.fill();
        c.strokeStyle = rgb(col);
        c.lineWidth = Math.max(1.2, rr * 0.38);
        c.stroke();
      }
    };
    if (pl.moon) {
      const li = lightMap(p, this.layout.stones, this.layout.lanterns);
      bead(cx, mix(MOON, [120, 130, 200], 0.35), li[pl.at] === 1, cur === 3);
      return;
    }
    if (pl.count !== undefined) {
      // a small tag: the count it wants, with the shade it has now as pips
      const have = bits(sh);
      const ok = have === pl.count;
      const tw = r * 3.6;
      c.fillStyle = ok ? 'rgba(70,120,60,0.92)' : 'rgba(250,248,240,0.92)';
      roundRect(c, cx - tw / 2, y - r * 1.3, tw, r * 2.6, r * 1.2);
      c.fill();
      c.fillStyle = ok ? '#fff' : rgb(SHADE);
      c.font = `700 ${Math.round(r * 2)}px Inter, system-ui, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(pl.count), cx - r * 0.7, y + r * 0.08);
      for (let k = 0; k < 3; k++) {
        c.fillStyle = k < have ? (ok ? '#fff' : rgb(SHADE)) : ok ? 'rgba(255,255,255,0.35)' : 'rgba(61,66,144,0.25)';
        c.beginPath();
        c.arc(cx + r * 0.6 + (k % 2) * r * 0.55, y - r * 0.45 + Math.floor(k / 2) * r * 0.9, r * 0.24, 0, Math.PI * 2);
        c.fill();
      }
      void i;
      return;
    }
    const wish = pl.shade ?? 0;
    for (let k = 0; k < 3; k++) {
      const wantsShade = ((wish >> k) & 1) === 1;
      const hasShade = ((sh >> k) & 1) === 1;
      bead(cx + (k - 1) * r * 2.6, wantsShade ? SHADE : SUN, wantsShade === hasShade, cur === k);
    }
  }

  // ---------------------------------------------------------------- motes
  private updateMotes(dt: number, night: number) {
    const { c, W, H, ts } = this;
    const p = this.puzzle;
    const [bx0, by0] = this.P(0, 0);
    const [bx1, by1] = this.P(p.w, p.h);
    // pollen by day, fireflies after dark
    if (this.motes.length < 26 && Math.random() < dt * 6) {
      const ff = night > 0.5;
      this.motes.push({
        x: bx0 + Math.random() * (bx1 - bx0),
        y: by0 + Math.random() * (by1 - by0) - ts * 0.3,
        vx: (Math.random() - 0.5) * ts * 0.12,
        vy: -ts * (0.03 + Math.random() * 0.05),
        life: 0,
        max: 3 + Math.random() * 3,
        r: ff ? ts * 0.03 : ts * 0.02,
        c: ff ? [255, 226, 120] : [255, 250, 225],
        kind: ff ? 'firefly' : 'pollen',
      });
    }
    // the celebration: petals from every plant
    if (this.winAt >= 0 && this.t - this.winAt < 1.6 && Math.random() < dt * 40) {
      const pl = p.plants[Math.floor(Math.random() * p.plants.length)];
      const [cx, cy] = this.P((pl.at % p.w) + 0.5, Math.floor(pl.at / p.w) + 0.5);
      const cols: RGB[] = [hex('#f4c23c'), hex('#9d8fe0'), hex('#ffffff'), hex('#f39bb0')];
      this.motes.push({
        x: cx,
        y: cy - ts * 0.3,
        vx: (Math.random() - 0.5) * ts * 1.2,
        vy: -ts * (0.6 + Math.random() * 0.8),
        life: 0,
        max: 1.8 + Math.random(),
        r: ts * 0.04,
        c: cols[Math.floor(Math.random() * cols.length)],
        kind: 'petal',
      });
    }
    const keep: Mote[] = [];
    for (const m of this.motes) {
      m.life += dt;
      if (m.life > m.max) continue;
      keep.push(m);
      if (m.kind === 'petal') m.vy += ts * 1.1 * dt;
      m.x += m.vx * dt + (m.kind === 'firefly' ? Math.sin(this.t * 2 + m.max) * ts * 0.004 : 0);
      m.y += m.vy * dt;
      const k = Math.sin((m.life / m.max) * Math.PI);
      const a = m.kind === 'firefly' ? k * (0.5 + 0.5 * Math.sin(this.t * 6 + m.max * 9)) : m.kind === 'petal' ? 1 - m.life / m.max : k * 0.7;
      c.fillStyle = rgb(m.c, a);
      c.beginPath();
      if (m.kind === 'petal') c.ellipse(m.x, m.y, m.r, m.r * 0.6, m.life * 4, 0, Math.PI * 2);
      else c.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      c.fill();
    }
    this.motes = keep;
    void W;
    void H;
  }
}

function plantOk(pl: Plant, sh: Uint8Array, li: Uint8Array | null) {
  if (pl.moon) return !!li && li[pl.at] === 1;
  const s = sh[pl.at] & DAY;
  if (pl.count !== undefined) return bits(s) === pl.count;
  return s === pl.shade;
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.lineTo(x + w - rr, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rr);
  c.lineTo(x + w, y + h - rr);
  c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  c.lineTo(x + rr, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rr);
  c.lineTo(x, y + rr);
  c.quadraticCurveTo(x, y, x + rr, y);
  c.closePath();
}

export { LANTERN_REACH };
