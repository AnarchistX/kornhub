// Everything you hear, synthesized with Web Audio: the bugle, the gate and the bell, hoofbeats
// in step with the horses on screen, a crowd that builds down the stretch, each venue's
// ambience and weather, and the little sounds of tickets and cash. No samples, no music.

type Amb = 'birds' | 'wind' | 'cicadas' | 'rain' | 'surf' | 'gulls' | 'crickets' | 'foghorn';

const AMBIENCE: Record<string, Amb[]> = {
  bellwater: ['birds', 'gulls'],
  sable: ['birds', 'wind'],
  copper: ['cicadas', 'wind'],
  kingsmere: ['wind', 'birds'],
  harbor: ['surf', 'foghorn', 'crickets'],
  crown: ['birds'],
};

class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfx: GainNode | null = null;
  private bed: GainNode | null = null; // crowd and ambience
  private noise: AudioBuffer | null = null;
  private on = true;
  private vol = 0.8;
  private crowd: { murmur: GainNode; roar: GainNode; roarF: BiquadFilterNode } | null = null;
  private loops: AudioScheduledSourceNode[] = [];
  private timers: number[] = [];
  private excite = 0;
  private lastStep = 0;
  private voice: SpeechSynthesisVoice | null = null;

  configure(on: boolean, vol: number) {
    this.on = on;
    this.vol = vol;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(on ? vol : 0, this.ctx.currentTime, 0.05);
    if (!on && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  }

  /** Call from a user gesture: browsers only start audio after one. */
  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AC();
      } catch {
        return;
      }
      const c = this.ctx;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.master = c.createGain();
      this.master.gain.value = this.on ? this.vol : 0;
      this.master.connect(comp).connect(c.destination);
      this.sfx = c.createGain();
      this.sfx.connect(this.master);
      this.bed = c.createGain();
      this.bed.gain.value = 0;
      this.bed.connect(this.master);
      const len = c.sampleRate * 2;
      this.noise = c.createBuffer(1, len, c.sampleRate);
      const d = this.noise.getChannelData(0);
      // pinkish noise
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029591;
        b1 = 0.985 * b1 + w * 0.032534;
        b2 = 0.95 * b2 + w * 0.048056;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.9;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private get ok() {
    return !!this.ctx && this.on && this.ctx.state === 'running';
  }

  private noiseSrc(loop = false, offset = Math.random() * 1.5): AudioBufferSourceNode {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noise;
    s.loop = loop;
    s.start(this.ctx!.currentTime, offset);
    return s;
  }

  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  // ---------------------------------------------------------------- one-shots
  /** The call to the post: an original bugle fanfare. */
  bugle() {
    if (!this.ok) return;
    const c = this.ctx!;
    const G4 = 392;
    const C5 = 523.25;
    const E5 = 659.25;
    const G5 = 783.99;
    const D5 = 587.33;
    const seq: [number, number][] = [
      [G4, 0.16], [C5, 0.16], [E5, 0.34], [0, 0.08],
      [G4, 0.16], [C5, 0.16], [E5, 0.34], [0, 0.08],
      [E5, 0.13], [G5, 0.13], [E5, 0.13], [C5, 0.13], [D5, 0.13], [E5, 0.36], [0, 0.06],
      [C5, 0.14], [E5, 0.14], [G5, 1.1],
    ];
    let t = c.currentTime + 0.05;
    const out = c.createGain();
    out.gain.value = 0.22;
    const room = c.createBiquadFilter();
    room.type = 'lowpass';
    room.frequency.value = 3800;
    out.connect(room).connect(this.sfx!);
    // a touch of echo off the stands
    const dl = c.createDelay();
    dl.delayTime.value = 0.19;
    const fb = c.createGain();
    fb.gain.value = 0.28;
    room.connect(dl).connect(fb).connect(dl);
    fb.connect(this.sfx!);
    for (const [f, d] of seq) {
      if (f > 0) {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f * 0.985, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
        const vib = c.createOscillator();
        vib.frequency.value = 5.5;
        const vg = c.createGain();
        vg.gain.value = d > 0.5 ? f * 0.006 : 0;
        vib.connect(vg).connect(o.frequency);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.value = 2;
        lp.frequency.setValueAtTime(900, t);
        lp.frequency.exponentialRampToValueAtTime(3200, t + 0.05);
        lp.frequency.exponentialRampToValueAtTime(1800, t + d);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(1, t + 0.03);
        g.gain.setValueAtTime(0.85, t + Math.max(0.04, d - 0.05));
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.06);
        o.connect(lp).connect(g).connect(out);
        o.start(t);
        vib.start(t);
        o.stop(t + d + 0.1);
        vib.stop(t + d + 0.1);
      }
      t += d;
    }
  }

  /** The doors bang open and the bell rings. */
  gate() {
    if (!this.ok) return;
    const c = this.ctx!;
    const t = c.currentTime;
    // the clang: inharmonic partials over a burst of noise
    for (const [f, a] of [
      [310, 0.5],
      [737, 0.35],
      [1213, 0.25],
      [1871, 0.18],
    ]) {
      const o = c.createOscillator();
      o.frequency.value = f;
      const g = c.createGain();
      this.env(g, t, 0.003, a * 0.5, 0.5);
      o.connect(g).connect(this.sfx!);
      o.start(t);
      o.stop(t + 0.6);
    }
    const n = this.noiseSrc();
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    const ng = c.createGain();
    this.env(ng, t, 0.002, 0.9, 0.18);
    n.connect(bp).connect(ng).connect(this.sfx!);
    n.stop(t + 0.3);
    // the bell: a striker hammering a gong, fast
    const bell = c.createOscillator();
    bell.type = 'square';
    bell.frequency.value = 1640;
    const bf = c.createBiquadFilter();
    bf.type = 'bandpass';
    bf.frequency.value = 1700;
    bf.Q.value = 6;
    const am = c.createOscillator();
    am.type = 'square';
    am.frequency.value = 22;
    const amg = c.createGain();
    amg.gain.value = 0.5;
    const bg = c.createGain();
    bg.gain.value = 0;
    am.connect(amg).connect(bg.gain);
    const lvl = c.createGain();
    lvl.gain.setValueAtTime(0.0001, t);
    lvl.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
    lvl.gain.setValueAtTime(0.16, t + 1.3);
    lvl.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
    bell.connect(bf).connect(bg).connect(lvl).connect(this.sfx!);
    bell.start(t);
    am.start(t);
    bell.stop(t + 1.8);
    am.stop(t + 1.8);
  }

  /** One hoof hitting the track. `pan` -1..1, `gain` 0..1. */
  footfall(pan: number, gain: number, surface: 'dirt' | 'turf', wet: boolean) {
    if (!this.ok || gain < 0.03) return;
    const c = this.ctx!;
    const t = c.currentTime + 0.005;
    if (t - this.lastStep < 0.012) return;
    this.lastStep = t;
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    const g = c.createGain();
    const out: AudioNode = p ? (p.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t), g.connect(p), p) : g;
    out.connect(this.sfx!);
    // the thump
    const o = c.createOscillator();
    o.frequency.setValueAtTime(turfOr(surface, 95, 120), t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.07);
    const og = c.createGain();
    this.env(og, t, 0.003, 0.7 * gain, 0.09);
    o.connect(og).connect(g);
    o.start(t);
    o.stop(t + 0.12);
    // the dirt or the splash
    const n = this.noiseSrc();
    const f = c.createBiquadFilter();
    f.type = wet ? 'bandpass' : 'lowpass';
    f.frequency.value = wet ? 1700 : turfOr(surface, 500, 900);
    const ng = c.createGain();
    this.env(ng, t, 0.002, (wet ? 0.5 : 0.35) * gain, wet ? 0.09 : 0.05);
    n.connect(f).connect(ng).connect(g);
    n.stop(t + 0.15);
  }

  /** A firework: the thump of the burst and its crackle, panned. */
  firework(pan: number) {
    if (!this.ok) return;
    const c = this.ctx!;
    const t = c.currentTime;
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    const g = c.createGain();
    g.gain.value = 0.7;
    if (p) {
      p.pan.value = Math.max(-1, Math.min(1, pan * 0.8));
      g.connect(p).connect(this.sfx!);
    } else g.connect(this.sfx!);
    const o = c.createOscillator();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.35);
    const og = c.createGain();
    this.env(og, t, 0.004, 0.6, 0.4);
    o.connect(og).connect(g);
    o.start(t);
    o.stop(t + 0.5);
    const n = this.noiseSrc();
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    const ng = c.createGain();
    this.env(ng, t, 0.003, 0.5, 0.5);
    n.connect(f).connect(ng).connect(g);
    n.stop(t + 0.6);
    // the crackle as the stars burn out
    for (let k = 0; k < 14; k++) {
      const tk = t + 0.25 + Math.random() * 1.1;
      const cn = this.noiseSrc();
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3000;
      const cg = c.createGain();
      this.env(cg, tk, 0.001, 0.08 + Math.random() * 0.08, 0.02);
      cn.connect(hp).connect(cg).connect(g);
      cn.stop(tk + 0.05);
    }
  }

  shutter() {
    if (!this.ok) return;
    const c = this.ctx!;
    const t = c.currentTime;
    for (const dt of [0, 0.07]) {
      const n = this.noiseSrc();
      const f = c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 2500;
      const g = c.createGain();
      this.env(g, t + dt, 0.001, 0.5, 0.04);
      n.connect(f).connect(g).connect(this.sfx!);
      n.stop(t + dt + 0.08);
    }
  }

  private tone(f: number, t: number, d: number, peak: number, type: OscillatorType = 'sine') {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = c.createGain();
    this.env(g, t, 0.005, peak, d);
    o.connect(g).connect(this.sfx!);
    o.start(t);
    o.stop(t + d + 0.05);
  }

  /** UI tap. */
  tick() {
    if (!this.ok) return;
    this.tone(1250, this.ctx!.currentTime, 0.04, 0.05, 'triangle');
  }

  /** A ticket comes out of the machine: a soft thunk and two quiet bell notes. */
  ticket() {
    if (!this.ok) return;
    const c = this.ctx!;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(110, t + 0.06);
    const og = c.createGain();
    this.env(og, t, 0.004, 0.09, 0.07);
    o.connect(og).connect(this.sfx!);
    o.start(t);
    o.stop(t + 0.12);
    this.tone(1046.5, t + 0.05, 0.28, 0.07);
    this.tone(1568, t + 0.13, 0.4, 0.06);
  }

  /** A winning ticket: bells. */
  chime() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
      this.tone(f, t + i * 0.09, 0.9, 0.075);
      this.tone(f * 2.76, t + i * 0.09, 0.3, 0.01);
    });
  }

  /** Cashing out: the register's bell. */
  cash() {
    if (!this.ok) return;
    const c = this.ctx!;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.08);
    const og = c.createGain();
    this.env(og, t, 0.004, 0.07, 0.09);
    o.connect(og).connect(this.sfx!);
    o.start(t);
    o.stop(t + 0.14);
    this.tone(1318.5, t + 0.08, 0.6, 0.055);
    this.tone(1760, t + 0.15, 0.8, 0.05);
  }

  /** A losing ticket: two soft falling notes, no fuss. */
  tear() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.tone(392, t, 0.22, 0.04, 'triangle');
    this.tone(311, t + 0.16, 0.35, 0.035, 'triangle');
  }

  // ---------------------------------------------------------------- the crowd and the venue
  /** Start a venue's soundscape: the crowd murmuring, the weather, the place. */
  enter(venue: string, weather: string) {
    this.unlock();
    if (!this.ctx || !this.noise) return;
    this.leave(0.01);
    const c = this.ctx;
    const t = c.currentTime;
    this.bed!.gain.cancelScheduledValues(t);
    this.bed!.gain.setValueAtTime(0.0001, t);
    this.bed!.gain.exponentialRampToValueAtTime(1, t + 1.5);

    // crowd: murmur of many voices (band-limited noise with a slow wobble) and a roar layer
    const murmur = c.createGain();
    murmur.gain.value = 0.11;
    const n1 = this.noiseSrc(true);
    const v1 = c.createBiquadFilter();
    v1.type = 'bandpass';
    v1.frequency.value = 620;
    v1.Q.value = 0.9;
    const wob = c.createOscillator();
    wob.frequency.value = 0.31;
    const wg = c.createGain();
    wg.gain.value = 140;
    wob.connect(wg).connect(v1.frequency);
    n1.connect(v1).connect(murmur).connect(this.bed!);
    wob.start();
    const roar = c.createGain();
    roar.gain.value = 0.0001;
    const n2 = this.noiseSrc(true);
    const roarF = c.createBiquadFilter();
    roarF.type = 'bandpass';
    roarF.frequency.value = 900;
    roarF.Q.value = 0.6;
    n2.connect(roarF).connect(roar).connect(this.bed!);
    this.crowd = { murmur, roar, roarF };
    this.loops.push(n1, n2, wob);

    const kinds = [...(AMBIENCE[venue] ?? ['birds'])];
    if (weather === 'rain') kinds.push('rain');
    if (weather === 'fog' && !kinds.includes('wind')) kinds.push('wind');
    for (const k of kinds) this.ambience(k);
  }

  private ambience(kind: Amb) {
    const c = this.ctx!;
    const every = (ms: number, jitter: number, fn: () => void) => {
      const run = () => {
        fn();
        this.timers.push(window.setTimeout(run, ms + Math.random() * jitter));
      };
      this.timers.push(window.setTimeout(run, Math.random() * ms));
    };
    const bedTone = (f: number, t: number, d: number, peak: number, sweep = 0, type: OscillatorType = 'sine') => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const o = c.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (sweep) o.frequency.exponentialRampToValueAtTime(f * sweep, t + d);
      const g = c.createGain();
      this.env(g, t, Math.min(0.02, d / 3), peak, d);
      o.connect(g).connect(this.bed!);
      o.start(t);
      o.stop(t + d + 0.05);
    };
    switch (kind) {
      case 'birds':
        every(2600, 3500, () => {
          const t = c.currentTime;
          const f = 2600 + Math.random() * 2200;
          const n = 2 + Math.floor(Math.random() * 4);
          for (let k = 0; k < n; k++) bedTone(f * (1 + (Math.random() - 0.5) * 0.2), t + k * 0.11, 0.07, 0.025, 1.25);
        });
        break;
      case 'gulls':
        every(9000, 9000, () => {
          const t = c.currentTime;
          for (let k = 0; k < 3; k++) bedTone(1500 - k * 80, t + k * 0.32, 0.26, 0.02, 0.62, 'triangle');
        });
        break;
      case 'cicadas': {
        const o = c.createOscillator();
        o.frequency.value = 4300;
        const am = c.createOscillator();
        am.frequency.value = 38;
        const amg = c.createGain();
        amg.gain.value = 0.012;
        const g = c.createGain();
        g.gain.value = 0.006;
        am.connect(amg).connect(g.gain);
        o.connect(g).connect(this.bed!);
        o.start();
        am.start();
        this.loops.push(o, am);
        break;
      }
      case 'crickets':
        every(900, 600, () => {
          const t = c.currentTime;
          for (let k = 0; k < 3; k++) bedTone(4700, t + k * 0.045, 0.025, 0.012);
        });
        break;
      case 'wind': {
        const n = this.noiseSrc(true);
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 400;
        f.Q.value = 0.7;
        const lfo = c.createOscillator();
        lfo.frequency.value = 0.08;
        const lg = c.createGain();
        lg.gain.value = 220;
        lfo.connect(lg).connect(f.frequency);
        const g = c.createGain();
        g.gain.value = 0.06;
        n.connect(f).connect(g).connect(this.bed!);
        lfo.start();
        this.loops.push(n, lfo);
        break;
      }
      case 'rain': {
        const n = this.noiseSrc(true);
        const f = c.createBiquadFilter();
        f.type = 'highpass';
        f.frequency.value = 1800;
        const g = c.createGain();
        g.gain.value = 0.09;
        n.connect(f).connect(g).connect(this.bed!);
        this.loops.push(n);
        break;
      }
      case 'surf': {
        const n = this.noiseSrc(true);
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 700;
        const g = c.createGain();
        g.gain.value = 0.04;
        const lfo = c.createOscillator();
        lfo.frequency.value = 0.11;
        const lg = c.createGain();
        lg.gain.value = 0.035;
        lfo.connect(lg).connect(g.gain);
        n.connect(f).connect(g).connect(this.bed!);
        lfo.start();
        this.loops.push(n, lfo);
        break;
      }
      case 'foghorn':
        every(24000, 16000, () => {
          const t = c.currentTime;
          const o = c.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = 87;
          const f = c.createBiquadFilter();
          f.type = 'lowpass';
          f.frequency.value = 300;
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.05, t + 0.4);
          g.gain.setValueAtTime(0.05, t + 1.8);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
          o.connect(f).connect(g).connect(this.bed!);
          o.start(t);
          o.stop(t + 2.7);
        });
        break;
    }
  }

  /** How worked up the crowd is: 0 milling about, 1 on its feet at the wire. */
  setExcite(x: number) {
    if (!this.ctx || !this.crowd) return;
    const t = this.ctx.currentTime;
    const k = Math.max(0, Math.min(1, x));
    if (Math.abs(k - this.excite) < 0.01) return;
    this.excite = k;
    this.crowd.murmur.gain.setTargetAtTime(0.11 + 0.08 * k, t, 0.4);
    this.crowd.roar.gain.setTargetAtTime(0.0001 + 0.42 * k * k, t, 0.35);
    this.crowd.roarF.frequency.setTargetAtTime(800 + 900 * k, t, 0.4);
  }

  /** The roar as they hit the wire, then it settles. */
  roar() {
    if (!this.ctx || !this.crowd) return;
    const t = this.ctx.currentTime;
    const g = this.crowd.roar.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.55, t, 0.08);
    g.setTargetAtTime(0.12, t + 1.6, 1.2);
    this.excite = 0.5;
  }

  /** Fade the venue out. */
  leave(fade = 0.8) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
    const loops = this.loops;
    this.loops = [];
    if (this.bed) {
      this.bed.gain.cancelScheduledValues(t);
      this.bed.gain.setTargetAtTime(0.0001, t, fade / 4);
    }
    for (const l of loops) {
      try {
        l.stop(t + fade + 0.05);
      } catch {
        /* already stopped */
      }
    }
    this.crowd = null;
    this.excite = 0;
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  }

  // ---------------------------------------------------------------- the race caller
  /** Call from a tap: some browsers only let speech start from a gesture. */
  primeVoice() {
    if (typeof speechSynthesis === 'undefined') return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    } catch {
      /* no voice */
    }
  }

  /** The caller keeps up with the race: quick, and a new call cuts off whatever is still being said. */
  say(text: string) {
    if (!this.on || typeof speechSynthesis === 'undefined') return;
    if (!this.voice) {
      const vs = speechSynthesis.getVoices();
      this.voice = vs.find((v) => /en[-_](US|GB|AU)/i.test(v.lang) && /male|daniel|alex|fred|google us/i.test(v.name)) ?? vs.find((v) => /^en/i.test(v.lang)) ?? null;
    }
    const u = new SpeechSynthesisUtterance(text);
    if (this.voice) u.voice = this.voice;
    u.rate = 1.5;
    u.pitch = 1.05;
    u.volume = Math.min(1, this.vol * 1.1);
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      speechSynthesis.cancel();
      // some browsers drop an utterance queued in the same moment as cancel()
      window.setTimeout(() => speechSynthesis.speak(u), 40);
    } else speechSynthesis.speak(u);
  }
}

const turfOr = (s: 'dirt' | 'turf', turf: number, dirt: number) => (s === 'turf' ? turf : dirt);

export const audio = new Audio();
