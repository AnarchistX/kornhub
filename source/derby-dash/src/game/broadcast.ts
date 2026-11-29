// The race broadcast: plays a recorded race on a canvas like a TV feed. The camera sits in the
// infield looking out, so the inside rail is nearest and the runners go left to right with the
// venue behind them. The clock runs quicker down the backstretch, slows for the stretch run and
// nearly stops at the wire, so a race of any distance takes 30 to 45 seconds to watch.
import { FURLONG, LENGTH_M, type RaceRun } from '../engine/race';
import { marginText, type CallLine } from '../engine/commentary';
import type { Horse, RaceSpec, Venue } from '../engine/types';
import { FH, FRAMES, FW, paintHorse, SADDLECLOTH } from './horse';
import { drawFar, drawMid, drawSky, drawWeather, mix, rgb, sceneOf, type RGB, type Scene } from './scenery';

export type Phase = 'gate' | 'race' | 'photo' | 'out' | 'replay' | 'done';

export interface BroadcastOptions {
  mine?: Set<number>; // posts the player has money on
  onBell?: () => void;
  onCall?: (line: CallLine) => void;
  onWire?: (photo: boolean) => void;
  onDone?: () => void;
  onFrame?: (s: Snapshot) => void;
  /** A hoof hits the ground on screen: pan -1..1, gain 0..1. */
  onStep?: (pan: number, gain: number) => void;
  /** Title-screen mode: no gate, no graphics, the stretch run on a loop. */
  demo?: boolean;
  /** Seconds in the gate before the bell (time for the bugle). */
  gateHold?: number;
  /** Widen every shot by this factor. Left out, it follows the screen: wider screens see more track. */
  zoomOut?: number;
  /** Fireworks over the track after the finish (Derby Day). */
  fireworks?: boolean;
  /** A firework bursts: pan -1..1. */
  onBurst?: (pan: number) => void;
}

export interface Snapshot {
  phase: Phase;
  t: number; // race seconds
  clock: number; // race seconds per real second
  order: number[]; // posts, leader first (the official order once they are past the wire)
  toGo: number; // metres the leader has left
  lead: number; // leader's distance run
  x: number[]; // by entry index
  lane: number[];
}

interface Particle {
  x: number;
  lane: number;
  h: number;
  vx: number;
  vh: number;
  life: number;
  max: number;
  r: number;
  kind: 'dust' | 'clod' | 'splash';
  tone: number;
}

/** Where things land on screen this frame. */
interface View {
  W: number;
  H: number;
  ppm: number; // device pixels per metre at the inside rail
  camX: number;
  nearRail: number;
  farRail: number;
}

const NOSE_PX = 69.5; // template x of the muzzle
const BODY_PX = 57; // template pixels from the buttock to the muzzle: one length
const GROUND_PX = 48;
const NEAR = -0.8; // the inside rail, in lanes
const FAR = 13.8; // the outside rail
const GATE_HOLD = 2.6; // seconds in the gate before the bell
const PHOTO_HOLD = 3.4;
const GATE_FRONT = 0.35; // the stall doors, metres past the start
const GATE_BACK = -2.9;
const GATE_H = 3.1;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const depth = (ln: number) => clamp((ln - NEAR) / (FAR - NEAR), 0, 1);
const DS = (ln: number) => 1 - 0.26 * depth(ln); // perspective: far lanes smaller

export class Broadcast {
  private c: CanvasRenderingContext2D;
  private W = 1;
  private H = 1;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  phase: Phase = 'gate';
  private phaseT = 0; // real seconds into the phase
  t = 0; // race seconds
  clock = 1;
  paused = false;
  private strips: HTMLCanvasElement[];
  private gait: number[];
  private parts: Particle[] = [];
  private camX = 0;
  private span = 16;
  private wide = 1; // how much wider than a phone's picture this one is
  private rel = 0; // camera centre relative to the leader
  private scene: Scene;
  private callIdx = 0;
  private wireSent = false;
  private sinceWire = -1; // real seconds since the winner hit the wire
  private burstsSent = 0;
  private stopped = true;
  private fdt: number;
  private finT: number[];
  private finV: number[];
  private winT: number;
  private sMid: number;
  private marks: { a: number; b: number; c: number; d: number };
  private stalls: number[]; // centre lane of each stall
  private v!: View;
  // this frame's positions
  private X: number[] = [];
  private LN: number[] = [];
  private V: number[] = [];
  private ORD: number[] = [];
  readonly D: number;
  readonly n: number;

  constructor(
    public canvas: HTMLCanvasElement,
    public spec: RaceSpec,
    public venue: Venue,
    public run: RaceRun,
    public call: CallLine[],
    public horses: Horse[], // by entry index
    public opt: BroadcastOptions = {},
  ) {
    this.c = canvas.getContext('2d', { alpha: false })!;
    this.D = run.course.dist;
    this.n = horses.length;
    this.scene = sceneOf(venue.id);
    const fr = run.frames;
    this.fdt = fr.length > 1 ? fr[1].t - fr[0].t : 1 / 30;
    this.finT = horses.map((_, i) => run.runs.find((o) => o.post === i + 1)!.time);
    this.finV = this.finT.map((ft, i) => fr[Math.min(fr.length - 1, Math.floor(ft / this.fdt))].v[i] || 15);
    this.winT = run.runs[0].time;
    this.stalls = [...fr[0].lane].sort((a, b) => a - b);

    // the clock: leader's times at the marks where the pace of the broadcast changes
    const D = this.D;
    const at = (m: number) => {
      for (const f of fr) {
        let mx = 0;
        for (let i = 0; i < this.n; i++) mx = Math.max(mx, f.x[i]);
        if (mx >= m) return f.t;
      }
      return this.winT;
    };
    this.marks = { a: 50, b: D - 440, c: D - 70, d: D - 14 };
    const tA = at(this.marks.a);
    const tB = at(this.marks.b);
    const tC = at(this.marks.c);
    const tD = at(this.marks.d);
    const T = this.winT;
    const target = clamp(20 + 0.18 * T, 30, 45);
    const rest = tA / 1.25 + (tC - tB) / 1.55 + (tD - tC) / 1.0 + (T - tD) / 0.6;
    this.sMid = clamp((tB - tA) / Math.max(4, target - rest), 1.6, 6);

    const light = this.scene.light;
    this.strips = horses.map((h, i) => {
      const cv = paintHorse(h.look, spec.entries[i].post, i * 31 + 7);
      if (light < 0.99) {
        const g = cv.getContext('2d')!;
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = `rgba(14,18,44,${(1 - light) * 0.9})`;
        g.fillRect(0, 0, cv.width, cv.height);
      }
      return cv;
    });
    this.gait = horses.map((_, i) => (i * 0.37) % 1);
    this.resize();
    this.sample();
    const v = this.gateView();
    this.camX = v.camX;
    this.span = v.span;
    this.rel = v.camX;
    if (opt.demo) this.seek(this.demoStart(), false);
  }

  private demoStart() {
    return Math.max(4, this.winT * 0.55);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = Math.max(1, Math.round(r.width * this.dpr));
    this.H = Math.max(1, Math.round(r.height * this.dpr));
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    // a phone's broadcast is a little taller than wide; wider pictures show more of the track
    // at the same size, rather than bigger horses
    this.wide = this.opt.zoomOut ?? clamp(this.W / this.H / 0.86, 1, 2.6);
  }

  start() {
    if (!this.stopped) return;
    this.stopped = false;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    this.stopped = true;
    cancelAnimationFrame(this.raf);
  }

  /** Slow-motion replay of the last part of the race. */
  replay() {
    this.t = Math.max(0, this.winT - 6.5);
    this.go('replay');
    this.parts = [];
    this.clock = 0.45;
    this.sample();
    const v = this.frameView();
    this.span = v.span;
    this.rel = v.camX - this.X[this.ORD[0]];
    this.start();
  }

  /** Jump to the result. */
  skip() {
    if (this.phase === 'gate' || this.phase === 'race' || this.phase === 'photo') {
      this.t = this.winT + 0.4;
      this.callIdx = this.call.length;
      this.go('out');
      this.phaseT = 1.6;
      if (!this.wireSent) {
        this.wireSent = true;
        this.opt.onWire?.(this.run.photo);
      }
    } else this.finish();
  }

  /** For screenshots: put the race at a moment and hold it there. */
  seek(t: number, hold = true, phase?: Phase) {
    this.t = t;
    this.go(phase ?? (t >= this.winT ? 'out' : t > 0 ? 'race' : 'gate'));
    if (phase === 'photo') this.phaseT = 2;
    this.paused = hold;
    this.sample();
    const v = this.phase === 'gate' ? this.gateView() : this.frameView();
    this.span = v.span;
    this.rel = v.camX - this.X[this.ORD[0]];
    this.camX = v.camX;
    this.clock = this.targetClock();
    this.start();
  }

  private go(p: Phase) {
    this.phase = p;
    this.phaseT = 0;
  }

  private finish() {
    if (this.opt.demo) {
      this.parts = [];
      this.seek(this.demoStart(), false);
      return;
    }
    this.phase = 'done';
    this.destroy();
    this.opt.onDone?.();
  }

  // ---------------------------------------------------------------- the clock
  private targetClock(): number {
    if (this.phase === 'replay') return 0.45;
    if (this.phase === 'out') return 0.85;
    const lead = this.X[this.ORD[0]] ?? 0;
    if (lead < this.marks.a) return 1.25;
    if (lead >= this.marks.d) return 0.6;
    if (lead >= this.marks.c) return 1.0;
    if (lead >= this.marks.b) return 1.55;
    return this.sMid;
  }

  private frame = (ms: number) => {
    if (this.stopped) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (ms - this.last) / 1000);
    this.last = ms;
    if (!this.paused) this.advance(dt);
    if (this.stopped) return;
    this.sample();
    this.moveCamera(this.paused ? 0 : dt);
    this.draw(this.paused ? 0 : dt);
    this.opt.onFrame?.(this.snapshot());
  };

  private advance(dt: number) {
    this.phaseT += dt;
    if (this.wireSent && this.phase !== 'replay') this.sinceWire += dt;
    const k = 1 - Math.exp(-dt * 2.2);
    switch (this.phase) {
      case 'gate':
        if (this.phaseT > (this.opt.gateHold ?? GATE_HOLD)) {
          this.go('race');
          this.opt.onBell?.();
        }
        break;
      case 'race':
        this.clock += (this.targetClock() - this.clock) * k;
        this.t += dt * this.clock;
        if (this.opt.demo && this.t >= this.winT - 0.3) {
          this.finish();
          break;
        }
        if (this.t >= this.winT) {
          this.t = this.winT;
          if (!this.wireSent) {
            this.wireSent = true;
            this.sinceWire = 0;
            this.opt.onWire?.(this.run.photo);
          }
          this.go(this.run.photo ? 'photo' : 'out');
        }
        break;
      case 'photo':
        if (this.phaseT > PHOTO_HOLD) {
          this.go('out');
          this.clock = 0.6;
        }
        break;
      case 'out':
        this.clock += (this.targetClock() - this.clock) * k;
        this.t += dt * this.clock;
        if (this.phaseT > (this.opt.fireworks ? 7.5 : 3.4)) this.finish();
        break;
      case 'replay':
        this.t += dt * 0.45;
        if (this.t > this.winT + 0.9) this.finish();
        break;
    }
    if (this.phase === 'race' || this.phase === 'out') {
      while (this.callIdx < this.call.length && this.call[this.callIdx].t <= this.t) {
        this.opt.onCall?.(this.call[this.callIdx]);
        this.callIdx++;
      }
    }
  }

  // ---------------------------------------------------------------- positions
  private sample() {
    const fr = this.run.frames;
    const n = this.n;
    const t = this.phase === 'photo' ? this.winT : this.t;
    const ft = Math.max(0, t) / this.fdt;
    const i0 = Math.min(fr.length - 1, Math.floor(ft));
    const i1 = Math.min(fr.length - 1, i0 + 1);
    const k = Math.min(1, ft - i0);
    const a = fr[i0];
    const b = fr[i1];
    for (let i = 0; i < n; i++) {
      this.X[i] = a.x[i] + (b.x[i] - a.x[i]) * k;
      this.LN[i] = a.lane[i] + (b.lane[i] - a.lane[i]) * k;
      this.V[i] = a.v[i] + (b.v[i] - a.v[i]) * k;
      // past the wire they gallop out and ease up
      if (t > this.finT[i]) {
        const s = t - this.finT[i];
        const v0 = this.finV[i];
        const ease = Math.min(s, Math.max(0, (v0 - 6) / 1.7));
        this.X[i] = this.D + v0 * ease - 0.85 * ease * ease + 6 * Math.max(0, s - ease);
        this.V[i] = Math.max(6, v0 - 1.7 * s);
      }
    }
    this.X.length = n;
    this.ORD = [...Array(n).keys()].sort((p, q) => this.X[q] - this.X[p]);
  }

  snapshot(): Snapshot {
    const past = this.t >= this.winT && this.phase !== 'replay';
    const lead = this.X[this.ORD[0]];
    return {
      phase: this.phase,
      t: this.phase === 'photo' ? this.winT : this.t,
      clock: this.clock,
      order: past ? this.run.runs.map((o) => o.post) : this.ORD.map((i) => i + 1),
      toGo: Math.max(0, this.D - lead),
      lead,
      x: this.X.slice(),
      lane: this.LN.slice(),
    };
  }

  // ---------------------------------------------------------------- the camera
  private gateView() {
    const span = 12 * this.wide;
    return { camX: -1.3 + 0.12 * span, span };
  }

  /** Frame the runners that matter at this stage of the race. */
  private frameView(): { camX: number; span: number } {
    const n = this.n;
    const lead = this.X[this.ORD[0]];
    const toGo = this.D - lead;
    let k = n - 1;
    let lo: number;
    let hi: number;
    let at = 0.68;
    if (this.phase === 'out') {
      k = Math.min(n - 1, 2);
      lo = 15;
      hi = 22;
      at = 0.62;
    } else if (lead < 150) {
      lo = 15;
      hi = 24;
      at = 0.66;
    } else if (toGo > 440) {
      lo = 17;
      hi = 28;
    } else if (toGo > 70) {
      k = Math.min(n - 1, 4);
      lo = 14;
      hi = 22;
    } else {
      k = Math.min(n - 1, 3);
      lo = 12;
      hi = 18;
      at = 0.72;
    }
    const rear = this.X[this.ORD[k]];
    const span = clamp((lead - rear + LENGTH_M + 0.5) / (at - 0.04), lo * this.wide, hi * this.wide);
    return { camX: lead - (at - 0.5) * span, span };
  }

  private moveCamera(dt: number) {
    if (this.phase === 'gate') {
      const v = this.gateView();
      this.camX = v.camX;
      this.span = v.span;
      this.rel = v.camX;
      return;
    }
    if (this.phase === 'photo') return;
    const lead = this.X[this.ORD[0]];
    const v = this.frameView();
    this.rel += (v.camX - lead - this.rel) * (1 - Math.exp(-dt * 2.4));
    this.span += (v.span - this.span) * (1 - Math.exp(-dt * 1.4));
    this.camX = lead + this.rel;
  }

  // ---------------------------------------------------------------- projection
  private Y(ln: number) {
    return this.v.nearRail - depth(ln) * (this.v.nearRail - this.v.farRail);
  }

  private SX(m: number, ln: number) {
    return this.v.W * 0.5 + (m - this.v.camX) * this.v.ppm * DS(ln);
  }

  // ---------------------------------------------------------------- drawing
  private draw(dt: number) {
    const { c, W, H } = this;
    const s = this.scene;
    const n = this.n;
    const photo = this.phase === 'photo';
    // the photo-finish camera is fixed on the wire, tight
    const camX = photo ? this.D - 1.2 : this.camX;
    const span = photo ? 7.5 * this.wide : this.span;
    const ppm = W / span;
    const ss = (ppm * LENGTH_M) / BODY_PX; // sprite scale
    // a real zoom pulls everything toward the middle of the frame
    const zoom = Math.pow((18 * this.wide) / span, 0.5);
    const yc = H * 0.56;
    const nearRail = yc + H * 0.3 * zoom;
    const farRail = yc - H * 0.06 * zoom;
    const horizon = yc - H * 0.17 * zoom;
    this.v = { W, H, ppm, camX, nearRail, farRail };
    const Y = (ln: number) => this.Y(ln);
    const SX = (m: number, ln: number) => this.SX(m, ln);
    const X = this.X;
    const LN = this.LN;
    const lead = X[this.ORD[0]];
    const raceDt = dt * (this.phase === 'gate' || photo ? 0 : this.phase === 'replay' ? 0.45 : this.clock);
    const turf = this.spec.surface === 'turf';
    const wet = this.spec.going === 'sloppy' || this.spec.going === 'muddy' || this.spec.going === 'soft';
    c.imageSmoothingEnabled = false;

    // sky, distance, and the backdrop along the oval
    drawSky(c, W, H, horizon, s, this.t + this.phaseT, this.spec.weather);
    drawFar(c, W, H, horizon, s, camX, this.t);
    if (this.opt.fireworks && this.sinceWire > 0 && this.phase !== 'replay' && this.phase !== 'photo') this.fireworks(horizon);
    // a turf race has the dirt course beyond its outer rail
    const dirtBand = turf ? H * 0.035 * zoom : 0;
    const back = farRail - dirtBand;
    c.fillStyle = rgb(mix(s.infield[1], s.far[s.far.length - 1], 0.3));
    c.fillRect(0, horizon - 1, W, back - horizon + 2);
    const toGo = this.D - lead;
    const excite = this.phase === 'race' ? clamp(1.1 - toGo / 450, 0.12, 1) : this.phase === 'gate' ? 0.1 : 1;
    const course = this.run.course;
    drawMid(
      {
        c,
        W,
        H,
        base: back - H * 0.004,
        scale: ppm * 0.3,
        camU: course.start + camX,
        C: course.C,
        standFrom: -(course.stretch + 60),
        standTo: course.L - course.stretch - 20,
        excite,
        t: performance.now() / 1000,
        cached: true,
      },
      s,
    );
    if (turf) {
      const [db, dd] = s.dirt;
      const g = c.createLinearGradient(0, back, 0, farRail);
      g.addColorStop(0, rgb(mix(dd, [0, 0, 0], 0.1)));
      g.addColorStop(1, rgb(db));
      c.fillStyle = g;
      c.fillRect(0, back, W, dirtBand + 1);
      this.railLine(back + dirtBand * 0.35, ppm * 0.62, s.rail, camX, span, 0.6);
    }

    // the racing surface
    const [base, dark, light] = turf ? s.turf : s.dirt;
    const g = c.createLinearGradient(0, farRail, 0, nearRail);
    g.addColorStop(0, rgb(mix(dark, [0, 0, 0], wet ? 0.22 : 0)));
    g.addColorStop(1, rgb(mix(base, [0, 0, 0], wet ? 0.18 : 0)));
    c.fillStyle = g;
    c.fillRect(0, farRail, W, nearRail - farRail);
    const m0 = camX - span * 1.1;
    const m1 = camX + span * 1.1;
    if (turf) {
      // mowing stripes across the course
      c.fillStyle = rgb(light, 0.16);
      for (let m = Math.floor(m0 / 10) * 10; m < m1; m += 10) {
        c.beginPath();
        c.moveTo(SX(m, FAR), farRail);
        c.lineTo(SX(m + 5, FAR), farRail);
        c.lineTo(SX(m + 5, NEAR), nearRail);
        c.lineTo(SX(m, NEAR), nearRail);
        c.fill();
      }
    } else {
      // harrow lines along the course, scuffs and hoof prints
      c.fillStyle = rgb(light, 0.1);
      for (let ln = 0.5; ln < FAR; ln += 1.25) c.fillRect(0, Y(ln), W, Math.max(1, this.dpr * 0.8));
      for (let j = 0; j < 4; j++) {
        c.fillStyle = rgb(j % 2 ? light : dark, wet ? 0.4 : 0.3);
        for (let k = Math.floor(m0); k < m1; k++) {
          const h = Math.sin(k * 12.9898 + j * 78.233) * 43758.5453;
          const fr = h - Math.floor(h);
          const ln = NEAR + fr * (FAR - NEAR);
          const d = DS(ln);
          c.fillRect(SX(k + fr, ln), Y(ln), ppm * 0.14 * d, Math.max(1, ppm * 0.04 * d));
        }
      }
      if (wet) {
        c.fillStyle = rgb(s.sky[2], 0.16);
        for (let k = Math.floor(m0 / 7); k < m1 / 7; k++) {
          const h = Math.sin(k * 3.17) * 999;
          const ln = (h - Math.floor(h)) * 12;
          c.beginPath();
          c.ellipse(SX(k * 7, ln), Y(ln), ppm * 1.3 * DS(ln), ppm * 0.1, 0, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    // the finish line across the track
    {
      const a = SX(this.D, FAR);
      const b = SX(this.D, NEAR);
      if (b > -20 && a < W + 20) {
        c.strokeStyle = 'rgba(255,255,255,0.45)';
        c.lineWidth = Math.max(1.5, ppm * 0.05);
        c.beginPath();
        c.moveTo(a, farRail);
        c.lineTo(b, nearRail);
        c.stroke();
      }
    }
    this.rail(FAR, farRail, s, span, false);

    // runners and the stalls of the gate, far to near
    const gateOn = !photo && SX(GATE_FRONT, 0) > -ppm * 0.5 && SX(GATE_BACK, 0) < W + ppm;
    const open = clamp(this.t / 0.2, 0, 1);
    type Item = { ln: number; draw: () => void };
    const items: Item[] = [];
    for (let i = 0; i < n; i++) items.push({ ln: LN[i], draw: () => this.horse(i, dt, raceDt, ss, photo, turf, wet) });
    if (gateOn) {
      const st = this.stalls;
      for (let j = 0; j <= st.length; j++) {
        const pl = j < st.length ? st[j] - 0.5 : st[st.length - 1] + 0.5;
        items.push({ ln: pl, draw: () => this.partition(pl, j === 0, j === st.length) });
        if (j < st.length) {
          items.push({ ln: st[j] + 0.02, draw: () => this.stallDoor(st[j], GATE_BACK, 1, 0) });
          items.push({ ln: st[j] - 0.49, draw: () => this.stallDoor(st[j], GATE_FRONT, 1 - open, j) });
        }
      }
    }
    items.sort((a, b) => b.ln - a.ln);
    for (const it of items) it.draw();
    this.particles(raceDt, ppm, s, light);

    // inside rail, furlong poles, the winning post
    this.rail(NEAR, nearRail, s, span, true);
    for (let k = 1; k * FURLONG < this.D + 1; k++) {
      const px = SX(this.D - k * FURLONG, NEAR - 0.2);
      if (px < -40 || px > W + 40) continue;
      const ph = ppm * 2.4;
      const stripe = k % 2 ? '#2c8a3c' : '#d23030';
      for (let q = 0; q < 6; q++) {
        c.fillStyle = q % 2 ? stripe : '#f2f2ec';
        c.fillRect(px - ppm * 0.08, nearRail - ph + (q * ph) / 6, ppm * 0.16, ph / 6 + 1);
      }
    }
    if (!photo) this.winningPost(SX(this.D, NEAR - 0.2), nearRail, ppm);

    // the infield: for a dirt race, the turf course runs inside it first
    let y0 = nearRail + Math.max(2, ppm * 0.06);
    if (!turf) {
      const band = H * 0.05 * zoom;
      const [tb, td, tl] = s.turf;
      const gt = c.createLinearGradient(0, y0, 0, y0 + band);
      gt.addColorStop(0, rgb(td));
      gt.addColorStop(1, rgb(tb));
      c.fillStyle = gt;
      c.fillRect(0, y0, W, band);
      c.fillStyle = rgb(tl, 0.14);
      for (let m = Math.floor((camX * 1.12 - span) / 10) * 10; m < camX * 1.12 + span; m += 10) {
        const xa = W * 0.5 + (m - camX * 1.12) * ppm * 1.12;
        c.fillRect(xa, y0, ppm * 5 * 1.12, band);
      }
      y0 += band;
      this.railLine(y0, ppm * 0.85, s.rail, camX * 1.18, span, 1.18);
      y0 += Math.max(2, ppm * 0.05);
    }
    const gi = c.createLinearGradient(0, y0, 0, H);
    gi.addColorStop(0, rgb(s.infield[1]));
    gi.addColorStop(1, rgb(s.infield[0]));
    c.fillStyle = gi;
    c.fillRect(0, y0, W, H - y0);
    // the home track's infield lake, with its fountains
    const par = 1.3;
    let bedsTo = 0.8;
    if (s.lake) {
      const ly = y0 + (H - y0) * 0.42;
      const lw = c.createLinearGradient(0, ly, 0, H);
      lw.addColorStop(0, rgb(mix(s.lake, s.sky[2], 0.35)));
      lw.addColorStop(1, rgb(s.lake));
      c.fillStyle = rgb(mix(s.infield[0], [0, 0, 0], 0.3));
      c.fillRect(0, ly - Math.max(2, ppm * 0.08), W, Math.max(2, ppm * 0.08));
      c.fillStyle = lw;
      c.fillRect(0, ly, W, H - ly);
      // ripples of light drifting with the camera
      const tt = this.t + this.phaseT;
      c.fillStyle = 'rgba(255,255,255,0.22)';
      for (let k = Math.floor((camX * 1.45 - span) / 3); k < (camX * 1.45 + span) / 3 + 2; k++) {
        const h = Math.sin(k * 3.71) * 999;
        const fr = h - Math.floor(h);
        const rx = W * 0.5 + (k * 3 - camX * 1.45) * ppm * 1.45 + Math.sin(tt * 1.3 + k) * ppm * 0.3;
        const ry = ly + (H - ly) * (0.15 + 0.75 * fr);
        c.fillRect(rx, ry, ppm * (0.6 + fr), Math.max(1, ppm * 0.05));
      }
      // a fountain every so often across the lake
      for (let k = Math.floor((camX * 1.45 - span) / 90); k < (camX * 1.45 + span) / 90 + 2; k++) {
        const fx = W * 0.5 + (k * 90 + 40 - camX * 1.45) * ppm * 1.45;
        if (fx < -ppm * 4 || fx > W + ppm * 4) continue;
        const fy = ly + (H - ly) * 0.55;
        const jh = ppm * 3.2;
        c.fillStyle = 'rgba(235,245,255,0.5)';
        c.beginPath();
        c.ellipse(fx, fy, ppm * 1.1, ppm * 0.22, 0, 0, Math.PI * 2);
        c.fill();
        for (let q = 0; q < 26; q++) {
          const ph = (tt * 0.9 + q / 26) % 1;
          const side = q % 2 ? 1 : -1;
          const dx = side * ph * ppm * (0.4 + (q % 5) * 0.12);
          const dy = -jh * 4 * ph * (1 - ph);
          c.fillStyle = `rgba(240,248,255,${0.75 * (1 - ph * 0.6)})`;
          c.fillRect(fx + dx, fy + dy, Math.max(1.5, ppm * 0.09), Math.max(1.5, ppm * 0.09));
        }
      }
      bedsTo = 0.25;
    }
    // shrubs and flower beds rushing past in the foreground
    for (let k = Math.floor((camX * par - span) / 6); k < (camX * par + span) / 6 + 2; k++) {
      const h = Math.sin(k * 7.13) * 999;
      const fr = h - Math.floor(h);
      if (fr < 0.5) continue;
      const fx = W * 0.5 + (k * 6 - camX * par) * ppm * par;
      const fy = y0 + (H - y0) * (bedsTo < 0.5 ? 0.12 + fr * 0.22 : 0.3 + fr * 0.5);
      c.fillStyle = rgb(mix(s.infield[0], [0, 0, 0], 0.25));
      c.beginPath();
      c.ellipse(fx, fy + ppm * 0.12, ppm * 1.2, ppm * 0.32, 0, 0, Math.PI * 2);
      c.fill();
      const fl = s.flowers[((k % s.flowers.length) + s.flowers.length) % s.flowers.length];
      c.fillStyle = rgb(fl, 0.95);
      for (let q = 0; q < 5; q++) {
        c.beginPath();
        c.arc(fx + (q - 2) * ppm * 0.4, fy - ppm * 0.08 * (q % 2), ppm * 0.17, 0, Math.PI * 2);
        c.fill();
      }
    }
    drawWeather(c, W, H, this.spec.weather, this.t + this.phaseT, s);
    if (s.night) {
      const vg = c.createRadialGradient(W / 2, H * 0.62, H * 0.2, W / 2, H * 0.62, H * 0.95);
      vg.addColorStop(0, 'rgba(0,0,20,0)');
      vg.addColorStop(1, 'rgba(0,0,20,0.45)');
      c.fillStyle = vg;
      c.fillRect(0, 0, W, H);
    }
    if (photo) this.photoOverlay(SX(this.D, 6));
    if (this.phase === 'replay') this.badge('REPLAY', W * 0.03, H * 0.105);
  }

  private horse(i: number, dt: number, raceDt: number, ss: number, photo: boolean, turf: boolean, wet: boolean) {
    const { c, W } = this;
    const s = this.scene;
    const ln = this.LN[i];
    const gy = this.Y(ln);
    const d = DS(ln);
    const hx = this.SX(this.X[i], ln);
    const k = ss * d;
    if (hx < -FW * k * 0.1 || hx - NOSE_PX * k > W + 10) return;
    // the stride: a readable rate on screen, slow in the replay
    const v = this.phase === 'gate' ? 0 : this.V[i];
    const rate = this.phase === 'replay' ? (v / 7) * 0.45 : Math.min(3.6, (v / 7) * Math.max(1, this.clock));
    const before = this.gait[i];
    if (!photo) this.gait[i] = (this.gait[i] + rate * dt) % 1;
    const f = v < 0.5 ? 4 : Math.floor(this.gait[i] * FRAMES) % FRAMES;
    // hoofbeats in step with the legs: hinds, then fores
    if (this.opt.onStep && v > 3 && dt > 0 && !photo) {
      const a = before;
      const b = this.gait[i];
      const gain = clamp(0.55 * Math.sqrt((18 * this.wide) / this.span), 0.25, 0.9) * (1 - 0.55 * depth(ln));
      for (const ph of [0, 0.1, 0.38, 0.48]) {
        if (a <= b ? ph > a && ph <= b : ph > a || ph <= b) this.opt.onStep((hx / W) * 2 - 1, gain);
      }
    }
    // shadow on the track
    const bodyX = hx - (NOSE_PX - 34) * k;
    c.fillStyle = `rgba(0,0,0,${s.shadow.alpha})`;
    c.beginPath();
    c.ellipse(bodyX + s.shadow.dx * 6 * k, gy + k * 0.4, 25 * k * s.shadow.len, 2.6 * k, 0, 0, Math.PI * 2);
    c.fill();
    c.drawImage(this.strips[i], f * FW, 0, FW, FH, Math.round(hx - NOSE_PX * k), Math.round(gy - GROUND_PX * k), Math.round(FW * k), Math.round(FH * k));
    // kicked-up track behind the hind hooves
    if (v > 8 && raceDt > 0 && Math.random() < raceDt * (turf ? 9 : 16)) this.kick(this.X[i] - 2, ln, turf, wet);
    if (!photo && this.phase !== 'gate' && !this.opt.demo) this.tag(i, hx - 20 * k, gy - 50 * k, k, d);
  }

  private rail(ln: number, y: number, s: Scene, span: number, near: boolean) {
    const { c, W } = this;
    const ppm = this.v.ppm;
    const d = DS(ln);
    const h = ppm * d * 1.0;
    const top = y - h;
    const post = Math.max(1.5, ppm * d * 0.08);
    c.fillStyle = rgb(mix(s.rail, [0, 0, 0], near ? 0.12 : 0.28));
    const cx = this.v.camX;
    for (let m = Math.floor((cx - span) / 2.5) * 2.5; m < cx + span; m += 2.5) {
      const px = this.SX(m, ln);
      if (px < -10 || px > W + 10) continue;
      c.fillRect(px - post / 2, top, post, h);
    }
    c.fillStyle = rgb(s.rail);
    c.fillRect(0, top, W, Math.max(2, h * 0.13));
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect(0, top, W, Math.max(1, h * 0.035));
    if (near) {
      c.fillStyle = 'rgba(0,0,0,0.14)';
      c.fillRect(0, top + h * 0.13, W, Math.max(1, h * 0.05));
    }
  }

  /** A plain rail at some other depth (the other course), parallaxed by `par`. */
  private railLine(y: number, h: number, color: RGB, camX: number, span: number, par: number) {
    const { c, W } = this;
    const ppm = this.v.ppm * par;
    const top = y - h;
    c.fillStyle = rgb(mix(color, [0, 0, 0], 0.2));
    const post = Math.max(1.2, h * 0.07);
    for (let m = Math.floor((camX - span) / 3) * 3; m < camX + span * 1.2; m += 3) {
      const px = W * 0.5 + (m - camX) * ppm;
      if (px < -10 || px > W + 10) continue;
      c.fillRect(px - post / 2, top, post, h);
    }
    c.fillStyle = rgb(color);
    c.fillRect(0, top, W, Math.max(1.5, h * 0.12));
  }

  private winningPost(x: number, y: number, ppm: number) {
    const { c, W } = this;
    if (x < -ppm * 2 || x > W + ppm * 2) return;
    const h = ppm * 3.4;
    c.fillStyle = '#ece6d4';
    c.fillRect(x - ppm * 0.09, y - h, ppm * 0.18, h);
    c.fillStyle = '#d22d2d';
    c.beginPath();
    c.arc(x, y - h - ppm * 0.35, ppm * 0.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(x, y - h - ppm * 0.35, ppm * 0.26, 0, Math.PI * 2);
    c.fill();
  }

  // ---------------------------------------------------------------- the starting gate
  /** A partition between stalls: posts, padded side panel, top rail, and the beams across to the next one. */
  private partition(pl: number, nearEnd: boolean, farEnd: boolean) {
    const { c } = this;
    const m = this.v.ppm * DS(pl);
    const y = this.Y(pl);
    const xf = this.SX(GATE_FRONT, pl);
    const xr = this.SX(GATE_BACK, pl);
    const green = '#2b7a50';
    const dark = '#1d5a39';
    // beams over the stalls, front and back, from this partition to the next one out
    if (!farEnd) {
      const pn = pl + 1;
      const mn = this.v.ppm * DS(pn);
      const yn = this.Y(pn);
      c.fillStyle = dark;
      for (const gx of [GATE_BACK, GATE_FRONT]) {
        c.beginPath();
        c.moveTo(this.SX(gx, pl), y - m * GATE_H);
        c.lineTo(this.SX(gx, pn), yn - mn * GATE_H);
        c.lineTo(this.SX(gx, pn), yn - mn * (GATE_H - 0.28));
        c.lineTo(this.SX(gx, pl), y - m * (GATE_H - 0.28));
        c.fill();
      }
    }
    // posts
    c.fillStyle = green;
    c.fillRect(xr - m * 0.08, y - m * GATE_H, m * 0.16, m * GATE_H);
    c.fillRect(xf - m * 0.08, y - m * GATE_H, m * 0.16, m * GATE_H);
    // padded side panel
    c.fillStyle = nearEnd ? '#2f8a5a' : '#2a7d52';
    c.fillRect(xr, y - m * 1.6, xf - xr, m * 1.25);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.fillRect(xr, y - m * 1.6, xf - xr, Math.max(1, m * 0.07));
    c.fillStyle = 'rgba(0,0,0,0.18)';
    for (let q = 1; q < 4; q++) c.fillRect(xr + ((xf - xr) * q) / 4, y - m * 1.6, Math.max(1, m * 0.04), m * 1.25);
    // top rail along the partition
    c.fillStyle = green;
    c.fillRect(xr, y - m * GATE_H, xf - xr, m * 0.2);
    // the near end carries the track's name
    if (nearEnd) {
      const bw = xf - xr;
      c.fillStyle = '#f3f1e8';
      c.fillRect(xr, y - m * (GATE_H + 0.75), bw, m * 0.7);
      c.fillStyle = '#1d5a39';
      c.font = `800 ${Math.round(m * 0.5)}px "Barlow Condensed", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(this.venue.name.toUpperCase(), (xr + xf) / 2, y - m * (GATE_H + 0.4), bw * 0.92);
    }
  }

  /** Stall doors across the lane at `gx`: the rear pair stays shut; the front pair springs open at the bell. */
  private stallDoor(sl: number, gx: number, shut: number, num: number) {
    const { c } = this;
    if (shut <= 0.02) return;
    const a = sl - 0.5;
    const b = sl + 0.5;
    const half = 0.5 * shut;
    for (const [l0, l1] of [
      [a, a + half],
      [b - half, b],
    ]) {
      const m0 = this.v.ppm * DS(l0);
      const m1 = this.v.ppm * DS(l1);
      const y0 = this.Y(l0);
      const y1 = this.Y(l1);
      const x0 = this.SX(gx, l0);
      const x1 = this.SX(gx, l1);
      c.fillStyle = gx > 0 ? '#dfe8e0' : '#2a7350';
      c.beginPath();
      c.moveTo(x0, y0 - m0 * 0.45);
      c.lineTo(x1, y1 - m1 * 0.45);
      c.lineTo(x1, y1 - m1 * 1.95);
      c.lineTo(x0, y0 - m0 * 1.95);
      c.fill();
      if (gx > 0) {
        c.fillStyle = '#c8302c';
        c.beginPath();
        c.moveTo(x0, y0 - m0 * 1.1);
        c.lineTo(x1, y1 - m1 * 1.1);
        c.lineTo(x1, y1 - m1 * 1.3);
        c.lineTo(x0, y0 - m0 * 1.3);
        c.fill();
      }
    }
    // stall number over the front doors
    if (gx > 0 && shut > 0.9) {
      const m = this.v.ppm * DS(sl);
      const [bg, fg] = SADDLECLOTH[num % SADDLECLOTH.length];
      const x = this.SX(gx, sl);
      const y = this.Y(sl) - m * (GATE_H - 0.5);
      c.fillStyle = bg;
      c.fillRect(x - m * 0.22, y - m * 0.22, m * 0.44, m * 0.44);
      c.fillStyle = fg;
      c.font = `800 ${Math.round(m * 0.4)}px "Barlow Condensed", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(num + 1), x, y + m * 0.02);
    }
  }

  // ---------------------------------------------------------------- the Derby's fireworks
  private fireworks(horizon: number) {
    const { c, W } = this;
    const T = this.sinceWire;
    const COLORS = ['#ffd23f', '#ff5e7a', '#7fd8ff', '#b388ff', '#ffffff', '#7dff9a', '#ff9e3d'];
    const px = Math.max(2, Math.round(W / 150));
    const hsh = (n: number) => {
      const x = Math.sin(n * 91.345 + 7.13) * 43758.5453;
      return x - Math.floor(x);
    };
    for (let k = 0; k < 16; k++) {
      const launch = 0.4 + k * 0.42 + hsh(k) * 0.25;
      const age = T - launch;
      if (age < 0 || age > 2.6) continue;
      const x0 = W * (0.12 + 0.76 * hsh(k * 3.7));
      const yTop = horizon * (0.18 + 0.32 * hsh(k * 5.1));
      const rise = 0.55;
      if (age < rise) {
        // the shell climbing, trailing sparks
        const y = horizon - (horizon - yTop) * (age / rise);
        c.fillStyle = 'rgba(255,240,200,0.9)';
        c.fillRect(x0 - px / 2, y, px, px * 3);
        continue;
      }
      if (k >= this.burstsSent) {
        this.burstsSent = k + 1;
        this.opt.onBurst?.((x0 / W) * 2 - 1);
      }
      const a = age - rise;
      const fade = Math.max(0, 1 - a / 2);
      const col = COLORS[k % COLORS.length];
      const n = 34;
      const R = horizon * (0.2 + 0.1 * hsh(k * 9.9));
      c.fillStyle = col;
      for (let q = 0; q < n; q++) {
        const ang = (q / n) * Math.PI * 2 + hsh(k) * 2;
        const sp = R * (0.7 + 0.3 * hsh(k * 13 + q));
        const r = sp * (1 - Math.exp(-a * 3.2));
        const x = x0 + Math.cos(ang) * r;
        const y = yTop + Math.sin(ang) * r + 0.12 * horizon * a * a;
        // a soft glow, the star, and a short trail while it's young
        c.globalAlpha = fade * 0.25;
        c.fillRect(Math.round(x - px), Math.round(y - px), px * 3, px * 3);
        c.globalAlpha = fade;
        c.fillRect(Math.round(x), Math.round(y), px, px);
        if (a < 0.6) {
          c.globalAlpha = fade * 0.6;
          c.fillRect(Math.round(x - Math.cos(ang) * px * 2.5), Math.round(y - Math.sin(ang) * px * 2.5), px, px);
        }
      }
      c.globalAlpha = 1;
      // a flash at the burst
      if (a < 0.15) {
        c.globalAlpha = (0.15 - a) * 3;
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(x0, yTop, R * 0.25, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- dirt, turf and spray
  private kick(x: number, lane: number, turf: boolean, wet: boolean) {
    const kind: Particle['kind'] = turf ? 'clod' : wet ? 'splash' : 'dust';
    const cnt = kind === 'dust' ? 1 : 2;
    for (let q = 0; q < cnt; q++)
      this.parts.push({
        x: x + Math.random() * 0.6,
        lane: lane + (Math.random() - 0.5) * 0.5,
        h: 0.1,
        vx: -1 - Math.random() * 3,
        vh: kind === 'dust' ? 0.6 + Math.random() : 1.5 + Math.random() * 2.5,
        life: 0,
        max: kind === 'dust' ? 0.7 + Math.random() * 0.6 : 0.45 + Math.random() * 0.3,
        r: kind === 'dust' ? 0.18 + Math.random() * 0.2 : 0.05 + Math.random() * 0.06,
        kind,
        tone: Math.random(),
      });
    if (this.parts.length > 500) this.parts.splice(0, this.parts.length - 500);
  }

  private particles(dt: number, ppm: number, s: Scene, light: RGB) {
    const { c } = this;
    let w = 0;
    for (const p of this.parts) {
      p.life += dt;
      if (p.life > p.max) continue;
      this.parts[w++] = p;
      p.x += p.vx * dt;
      p.vh -= (p.kind === 'dust' ? 0.8 : 9.8) * dt;
      p.h = Math.max(0, p.h + p.vh * dt);
      const k = 1 - p.life / p.max;
      const d = DS(p.lane);
      const px = this.SX(p.x, p.lane);
      const py = this.Y(p.lane) - p.h * ppm * d;
      if (p.kind === 'dust') {
        const r = p.r * ppm * d * (1 + p.life * 2.2);
        c.fillStyle = rgb(mix(light, s.sky[2], 0.25), 0.32 * k);
        c.beginPath();
        c.arc(px, py - r * 0.5, r, 0, Math.PI * 2);
        c.fill();
      } else {
        const r = Math.max(1.5, p.r * ppm * d);
        c.fillStyle = p.kind === 'clod' ? (p.tone < 0.5 ? rgb(s.turf[1]) : 'rgb(92,66,42)') : `rgba(210,220,228,${0.7 * k})`;
        c.fillRect(px - r / 2, py - r / 2, r, r);
      }
    }
    this.parts.length = w;
  }

  // ---------------------------------------------------------------- graphics
  private tag(i: number, x: number, y: number, k: number, d: number) {
    const { c } = this;
    const post = i + 1;
    const mine = this.opt.mine?.has(post);
    const [bg, fg] = SADDLECLOTH[(post - 1) % SADDLECLOTH.length];
    const r = Math.max(6 * this.dpr, 5.5 * k) * (0.85 + 0.15 * d);
    c.globalAlpha = 0.94;
    c.fillStyle = bg;
    c.beginPath();
    c.roundRect(x - r, y - r * 0.9, r * 2, r * 1.8, r * 0.35);
    c.fill();
    if (mine) {
      c.strokeStyle = '#ffd23f';
      c.lineWidth = Math.max(2, r * 0.22);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = fg;
    c.font = `800 ${Math.round(r * 1.35)}px "Barlow Condensed", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(post), x, y + r * 0.05);
  }

  private badge(text: string, x: number, y: number) {
    const { c, H } = this;
    const fs = Math.round(H * 0.042);
    c.font = `800 ${fs}px "Barlow Condensed", sans-serif`;
    const w = c.measureText(text).width + fs;
    c.fillStyle = 'rgba(8,12,10,0.7)';
    c.fillRect(x, y, w, fs * 1.4);
    c.fillStyle = '#d4202a';
    c.fillRect(x, y, fs * 0.22, fs * 1.4);
    c.fillStyle = '#fff';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(text, x + fs * 0.6, y + fs * 0.72);
  }

  /** The photo-finish print: sepia, the strip line on the wire, then the verdict. */
  private photoOverlay(wireX: number) {
    const { c, W, H } = this;
    c.globalCompositeOperation = 'saturation';
    c.fillStyle = '#808080';
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = 'rgb(255,222,170)';
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(40,20,0,0.12)';
    for (let y = 0; y < H; y += Math.max(2, this.dpr * 2)) c.fillRect(0, y, W, 1);
    c.fillStyle = 'rgba(255,255,255,0.95)';
    c.fillRect(wireX - this.dpr, 0, Math.max(2, this.dpr * 1.5), H);
    this.badge('PHOTO', W * 0.03, H * 0.105);
    if (this.phaseT > 1.5) {
      const a = this.run.runs[0];
      const b = this.run.runs[1];
      const text = `#${a.post} BY ${marginText(b.beaten).toUpperCase()}`;
      const fs = Math.round(H * 0.05);
      c.font = `800 ${fs}px "Barlow Condensed", sans-serif`;
      const w = c.measureText(text).width + fs * 1.2;
      const y = H * 0.105 + fs * 1.9;
      c.fillStyle = 'rgba(8,12,10,0.78)';
      c.fillRect(W * 0.03, y, w, fs * 1.5);
      c.fillStyle = '#ffd23f';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillText(text, W * 0.03 + fs * 0.6, y + fs * 0.76);
    }
  }
}
