// The running game: the loop, aiming and throwing, time (speed-ups and the slow-motion finale), and turning the
// simulation's events into pictures and sound.
import { DT, FLOOR, W, World, clampAngle, type Ev } from '../engine/world';
import { buildWindow, type WindowSpec } from '../engine/glass';
import { chapelDef } from '../engine/chapels';
import { lvl, type Charms } from '../engine/charms';
import { Renderer } from './render';
import { music } from './music';
import { STYLES, type MarbleStyle } from './styles';

export interface Hud {
  marbles: number;
  score: number;
  flying: boolean;
  fast: boolean;
  slips: number;
  alive: number;
  total: number;
  ready: boolean;
  cleared: boolean;
}

export interface ClearResult {
  score: number;
  slips: number;
  volleys: number;
  bestCombo: number;
  marbles: number;
  breaks: number;
}

export type TipId = 'goal' | 'line' | 'slip' | 'fade' | 'seed';

export interface Hooks {
  hud(h: Hud): void;
  cleared(r: ClearResult): void;
  tip(id: TipId): void;
  fired(): void;
}

export class Game {
  renderer: Renderer;
  world: World | null = null;
  spec: WindowSpec | null = null;
  style: MarbleStyle = STYLES[0];
  private raf = 0;
  private last = 0;
  private acc = 0;
  private aim: number | null = null;
  private aiming = false;
  private keyAim = Math.PI / 2;
  private keys = { left: false, right: false };
  private fast = false;
  private paused = false;
  private finaleT = -1;
  private sent = false;
  private counted = 0;
  private lastHud = '';
  private hudT = 0;
  private lastScore = -1;
  private insets = { top: 0, bottom: 0 };
  private onResize = () => this.resize();
  private onKey = (e: KeyboardEvent) => this.key(e, true);
  private onKeyUp = (e: KeyboardEvent) => this.key(e, false);

  constructor(
    public canvas: HTMLCanvasElement,
    public hooks: Hooks,
  ) {
    this.renderer = new Renderer(canvas);
    this.resize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('pointerdown', this.down);
    canvas.addEventListener('pointermove', this.move);
    canvas.addEventListener('pointerup', this.up);
    canvas.addEventListener('pointercancel', this.cancel);
    canvas.addEventListener('pointerleave', this.leave);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.down);
    this.canvas.removeEventListener('pointermove', this.move);
    this.canvas.removeEventListener('pointerup', this.up);
    this.canvas.removeEventListener('pointercancel', this.cancel);
    this.canvas.removeEventListener('pointerleave', this.leave);
  }

  setInsets(top: number, bottom: number) {
    if (top === this.insets.top && bottom === this.insets.bottom) return;
    this.insets = { top, bottom };
    this.resize();
  }

  private resize() {
    this.renderer.resize(window.innerWidth, window.innerHeight, this.insets.top, this.insets.bottom);
  }

  setPaused(p: boolean) {
    this.paused = p;
    this.aiming = false;
    if (p) this.aim = null;
  }

  setReduced(r: boolean) {
    this.renderer.reduced = r;
  }

  /** The title and between windows: just the chapel. */
  idle(chapel: number) {
    this.world = null;
    this.spec = null;
    this.renderer.setChapel(chapelDef(chapel));
    this.renderer.setWorld(null);
    this.renderer.setTitle(buildWindow(chapel, 4));
    this.lastHud = '';
  }

  load(chapel: number, index: number, marbles: number, charms: Charms, seed: number) {
    const def = chapelDef(chapel);
    this.renderer.setChapel(def);
    music.setKey(def.root, def.chords);
    this.spec = buildWindow(chapel, index);
    this.world = new World({ panes: this.spec.panes, marbles, charms, creep: this.spec.creep, seed });
    this.renderer.setWorld(this.world);
    this.renderer.clearPile();
    this.renderer.dropIn();
    this.renderer.text(W / 2, 470, this.spec.name, 2.2, 26, '#fff6e0', true);
    this.finaleT = -1;
    this.sent = false;
    this.fast = false;
    this.aim = null;
    this.aiming = false;
    this.acc = 0;
    this.lastHud = '';
    if (music.ctx) music.startPad();
  }

  /** Where a tip can sit without covering the glass, in CSS pixels from the top. */
  tipSpot(after?: 'slip'): number {
    const box = this.renderer.fieldBox();
    const w = this.world;
    // after a slide back up the glass ends at the top, so the open space is lower down
    const low = after !== 'slip' && w && w.alive > 0 && w.bottom() > 300;
    return box.y + box.h * (low ? 0.05 : 0.64);
  }

  /** The bottom-right button: faster, then call the marbles home. */
  pressSpeed() {
    const w = this.world;
    if (!w || w.state !== 'fly') return;
    if (!this.fast) this.fast = true;
    else w.recall();
    this.flush();
  }

  // ---- input ----

  private down = (e: PointerEvent) => {
    music.init();
    const w = this.world;
    if (!w || this.paused || w.state !== 'aim') return;
    const f = this.renderer.toField(e.clientX, e.clientY);
    if (f.x < -30 || f.x > W + 30) return;
    this.aiming = true;
    this.canvas.setPointerCapture?.(e.pointerId);
    this.setAim(f.x, f.y);
  };

  private move = (e: PointerEvent) => {
    const w = this.world;
    if (!w || this.paused || w.state !== 'aim') return;
    if (!this.aiming && e.pointerType !== 'mouse') return;
    const f = this.renderer.toField(e.clientX, e.clientY);
    this.setAim(f.x, f.y);
  };

  private up = (e: PointerEvent) => {
    const w = this.world;
    if (!this.aiming || !w) return;
    this.aiming = false;
    const f = this.renderer.toField(e.clientX, e.clientY);
    this.setAim(f.x, f.y);
    if (this.aim !== null) this.fire(this.aim);
    if (e.pointerType !== 'mouse') this.aim = null;
  };

  private cancel = () => {
    this.aiming = false;
    this.aim = null;
  };

  private leave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && !this.aiming) this.aim = null;
  };

  private setAim(x: number, y: number) {
    const w = this.world!;
    const ly = FLOOR - w.aimRadius();
    const dy = ly - y;
    if (dy < 8) {
      this.aim = null;
      return;
    }
    this.aim = clampAngle(Math.atan2(dy, x - w.launcherX));
    this.keyAim = this.aim;
  }

  private key(e: KeyboardEvent, down: boolean) {
    const w = this.world;
    if (e.key === 'ArrowLeft') this.keys.left = down;
    else if (e.key === 'ArrowRight') this.keys.right = down;
    else if (down && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp')) {
      if (!w || this.paused) return;
      if ((e.target as HTMLElement)?.closest?.('button')) return;
      e.preventDefault();
      music.init();
      if (w.state === 'aim') {
        if (this.aim === null) this.aim = this.keyAim;
        else this.fire(this.aim);
      } else if (w.state === 'fly') this.pressSpeed();
      return;
    } else return;
    if (down && w && w.state === 'aim' && this.aim === null) this.aim = this.keyAim;
  }

  private fire(angle: number) {
    const w = this.world;
    if (!w || w.state !== 'aim' || !this.renderer.settled() || this.paused) return;
    this.renderer.resetMarbles();
    if (w.fire(angle)) {
      this.fast = false;
      this.hooks.fired();
    }
  }

  // ---- the loop ----

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const real = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.paused) {
      this.renderer.update(0, 0);
      this.draw();
      return;
    }
    const w = this.world;
    if (this.keys.left || this.keys.right) {
      this.keyAim = clampAngle(this.keyAim + (this.keys.left ? 1 : -1) * real * 1.1);
      if (w && w.state === 'aim') this.aim = this.keyAim;
    }
    let scale = 1;
    if (this.finaleT >= 0) {
      this.finaleT += real;
      const t = this.finaleT;
      scale = t < 0.12 ? 0 : t < 1.4 ? 0.22 : 1;
      if (t > 1.5 && this.counted === 0) {
        this.counted = 1;
        this.renderer.startSweep();
      }
      if (this.counted > 0 && this.counted < 18 && t > 1.5 + this.counted * 0.085) {
        music.count(this.counted);
        this.counted++;
      }
      if (t > 3.3 && !this.sent && w) {
        this.sent = true;
        this.hooks.cleared({ score: w.score, slips: w.slips, volleys: w.volley + 1, bestCombo: w.bestCombo, marbles: w.count, breaks: w.breaks });
      }
    } else if (w && w.state === 'fly') {
      const vt = w.volleyT;
      scale = this.fast ? 3.5 : vt < 3 ? 1 : vt < 7 ? 1 + (vt - 3) / 4 : Math.min(3, 2 + (vt - 7) / 5);
    }
    if (w && w.state === 'fly') {
      this.acc += real * scale;
      let steps = 0;
      while (this.acc >= DT && steps < 60) {
        w.step();
        this.acc -= DT;
        steps++;
        if (w.state !== 'fly') break;
      }
      if (steps >= 60) this.acc = 0;
      this.flush();
    } else this.acc = 0;
    this.renderer.update(real * scale, real);
    this.draw();
    this.hud();
  };

  private draw() {
    const w = this.world;
    let waiting = 0;
    if (w && w.state === 'fly') for (const m of w.marbles) if (m.state === 'wait') waiting++;
    this.renderer.draw({
      aim: this.aim,
      aimBounces: w ? 1 + lvl(w.charms, 'sight') : 1,
      style: this.style,
      near: !!w && w.state !== 'clear' && w.alive > 0 && w.bottom() + w.creep > 542,
      finale: this.finaleT >= 0,
      waiting,
    });
  }

  private hud() {
    const w = this.world;
    if (!w) return;
    const h: Hud = {
      marbles: w.count,
      score: w.score,
      flying: w.state === 'fly',
      fast: this.fast,
      slips: w.slips,
      alive: w.alive,
      total: w.panes.length,
      ready: w.state === 'aim' && this.renderer.settled(),
      cleared: w.state === 'clear',
    };
    // the score ticks constantly in a volley: send it ten times a second, but state changes at once
    const key = JSON.stringify({ ...h, score: 0 });
    const now = performance.now();
    if (key !== this.lastHud || (h.score !== this.lastScore && now - this.hudT > 100)) {
      this.lastHud = key;
      this.lastScore = h.score;
      this.hudT = now;
      this.hooks.hud(h);
    }
  }

  private flush() {
    const w = this.world;
    if (!w) return;
    for (const e of w.takeEvents()) {
      this.renderer.event(e);
      this.sound(e);
    }
  }

  private sound(e: Ev) {
    switch (e.e) {
      case 'launch':
        if (e.i === 0) music.nextChord();
        music.launch(e.i);
        break;
      case 'hit':
        if (!e.broke) music.hit(e.p.tone, e.dmg);
        break;
      case 'break':
        music.shatter(e.combo, e.p.tone);
        break;
      case 'wall':
        music.wall();
        break;
      case 'land':
        if (e.kind === 'main') music.land();
        break;
      case 'seed':
        music.seed();
        this.hooks.tip('seed');
        break;
      case 'sun':
        music.sun();
        break;
      case 'split':
        if (e.kind !== 'twin') music.prism();
        break;
      case 'bell':
        music.churchBell();
        break;
      case 'greatbell':
        music.churchBell(true);
        break;
      case 'kin':
        music.kin();
        break;
      case 'fire':
        music.fire();
        break;
      case 'spring':
        music.spring();
        break;
      case 'fade':
        music.fade();
        this.hooks.tip('fade');
        break;
      case 'creep':
        music.creep(e.near);
        if (e.near) this.hooks.tip('line');
        break;
      case 'slip':
        music.slip();
        this.hooks.tip('slip');
        break;
      case 'end':
        if (this.world && this.world.volley === 0) this.hooks.tip('goal');
        break;
      case 'clear':
        music.finale();
        this.finaleT = 0;
        this.counted = 0;
        break;
      default:
        break;
    }
  }

  /** For tests: aim and throw, or peek at the state. */
  debug() {
    return {
      fire: (deg: number) => this.fire((deg * Math.PI) / 180),
      state: () => {
        const w = this.world;
        return w ? { state: w.state, alive: w.alive, count: w.count, volley: w.volley, slips: w.slips, score: w.score, settled: this.renderer.settled() } : null;
      },
      speed: () => this.pressSpeed(),
      creep: (v: number) => {
        if (this.world) this.world.creep = v;
      },
      bestAngle: () => {
        const w = this.world;
        if (!w) return 90;
        let best = 90;
        let bestScore = -1;
        for (let k = 0; k < 24; k++) {
          const a = 12 + k * 6.6;
          const c = w.clone(k + 1);
          const before = c.alive;
          c.fire((a * Math.PI) / 180);
          let n = 0;
          while (c.state === 'fly' && n < 240 * 30) {
            c.step();
            n++;
          }
          const s = before - c.alive + (c.state === 'clear' ? 1000 : 0);
          if (s > bestScore) {
            bestScore = s;
            best = a;
          }
        }
        return best;
      },
    };
  }
}
