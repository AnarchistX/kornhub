// The soundtrack, synthesized live: deep house at the table, jungle for the thing at the end of
// the line, smooth late-night music on the menus, and ambient pads on the map. A step sequencer
// schedules a little ahead of the clock; tracks crossfade when the scene changes.
import { audio } from './sfx';

export type Track = 'house' | 'jungle' | 'lounge' | 'ambient' | 'none';

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// chords as MIDI notes (voiced low to high)
const HOUSE_CHORDS = [
  [53, 56, 60, 63, 67], // Fm9
  [46, 58, 61, 65, 68], // Bbm9
  [51, 55, 58, 62, 65], // Ebmaj9
  [49, 56, 60, 63, 65], // Dbmaj9ish
];
const LOUNGE_CHORDS = [
  [50, 57, 60, 64, 65], // Dm9
  [55, 59, 62, 65, 69], // G13
  [48, 55, 59, 62, 64], // Cmaj9
  [45, 55, 60, 64, 67], // Am9
];
const JUNGLE_CHORDS = [
  [50, 53, 57, 60],
  [46, 50, 53, 58],
  [48, 51, 55, 58],
  [45, 48, 52, 55],
];

class Music {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bus: GainNode | null = null;
  private verb: ConvolverNode | null = null;
  private verbIn: GainNode | null = null;
  private track: Track = 'none';
  private want: Track = 'none';
  private vol = 0.7;
  private timer = 0;
  private step = 0;
  private nextTime = 0;
  private bpm = 120;
  private noise: AudioBuffer | null = null;

  volume(v: number) {
    this.vol = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v * 0.55, this.ctx.currentTime, 0.1);
  }

  private init() {
    if (this.ctx) return true;
    const c = audio();
    if (!c) return false;
    this.ctx = c;
    this.master = c.createGain();
    this.master.gain.value = this.vol * 0.55;
    this.master.connect(c.destination);
    this.verb = c.createConvolver();
    const len = c.sampleRate * 2.6;
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    this.verb.buffer = ir;
    this.verbIn = c.createGain();
    this.verbIn.gain.value = 0.35;
    this.verbIn.connect(this.verb);
    this.verb.connect(this.master);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return true;
  }

  play(t: Track) {
    this.want = t;
    if (!this.init()) return;
    const c = this.ctx!;
    if (c.state === 'suspended') {
      void c.resume().then(() => this.switchTo());
      // try again on the next tap
      const again = () => {
        removeEventListener('pointerdown', again);
        void c.resume().then(() => this.switchTo());
      };
      addEventListener('pointerdown', again);
      return;
    }
    this.switchTo();
  }

  private switchTo() {
    const c = this.ctx!;
    if (this.track === this.want && this.bus) return;
    // fade the old bus out
    if (this.bus) {
      const old = this.bus;
      old.gain.setTargetAtTime(0, c.currentTime, 0.35);
      setTimeout(() => old.disconnect(), 2500);
    }
    this.track = this.want;
    clearInterval(this.timer);
    if (this.track === 'none') {
      this.bus = null;
      return;
    }
    this.bus = c.createGain();
    this.bus.gain.value = 0;
    this.bus.gain.setTargetAtTime(1, c.currentTime + 0.1, 0.6);
    this.bus.connect(this.master!);
    this.bpm = { house: 122, jungle: 170, lounge: 92, ambient: 70, none: 120 }[this.track];
    this.step = 0;
    this.nextTime = c.currentTime + 0.15;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  private schedule() {
    const c = this.ctx!;
    const sixteenth = 60 / this.bpm / 4;
    while (this.nextTime < c.currentTime + 0.12) {
      const swing = this.track === 'house' || this.track === 'lounge' ? (this.step % 2 ? sixteenth * 0.16 : 0) : 0;
      this.tick(this.step, this.nextTime + swing, sixteenth);
      this.nextTime += sixteenth;
      this.step++;
    }
  }

  // ---------------------------------------------------------------- instruments

  private out(g: AudioNode, wet = 0) {
    g.connect(this.bus!);
    if (wet > 0) {
      const s = this.ctx!.createGain();
      s.gain.value = wet;
      g.connect(s).connect(this.verbIn!);
    }
  }

  private kick(t: number, peak = 0.9) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(g);
    this.out(g);
    o.start(t);
    o.stop(t + 0.4);
  }

  private hiss(t: number, dur: number, peak: number, type: BiquadFilterType, freq: number, wet = 0, q = 0.8) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g);
    this.out(g, wet);
    s.start(t, Math.random() * 0.8);
    s.stop(t + dur + 0.02);
  }

  private snare(t: number, peak = 0.35) {
    const c = this.ctx!;
    this.hiss(t, 0.18, peak, 'bandpass', 1800, 0.25, 0.9);
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    g.gain.setValueAtTime(peak * 0.6, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g);
    this.out(g);
    o.start(t);
    o.stop(t + 0.14);
  }

  /** An electric piano: a sine with a bell-ish FM partial, soft attack, long tail. */
  private rhodes(t: number, note: number, dur: number, peak: number, wet = 0.4) {
    const c = this.ctx!;
    const f = midi(note);
    const car = c.createOscillator();
    const mod = c.createOscillator();
    const mg = c.createGain();
    const g = c.createGain();
    car.frequency.value = f;
    mod.frequency.value = f * 1.0;
    mg.gain.setValueAtTime(f * 1.6, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.08, t + 0.6);
    mod.connect(mg).connect(car.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    car.connect(g);
    this.out(g, wet);
    car.start(t);
    mod.start(t);
    car.stop(t + dur + 0.05);
    mod.stop(t + dur + 0.05);
  }

  private pad(t: number, notes: number[], dur: number, peak: number, cutoff = 1200) {
    const c = this.ctx!;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff * 0.6, t);
    f.frequency.linearRampToValueAtTime(cutoff, t + dur * 0.5);
    f.frequency.linearRampToValueAtTime(cutoff * 0.6, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    f.connect(g);
    this.out(g, 0.7);
    for (const n of notes)
      for (const det of [-6, 6]) {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midi(n);
        o.detune.value = det;
        o.connect(f);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
  }

  private bass(t: number, note: number, dur: number, peak: number, type: OscillatorType = 'triangle', cutoff = 500) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = midi(note);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff * 2, t);
    f.frequency.exponentialRampToValueAtTime(cutoff, t + 0.12);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.setValueAtTime(peak, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g);
    this.out(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** Two detuned saws through a moving filter: the reese. */
  private reese(t: number, note: number, dur: number, peak: number) {
    const c = this.ctx!;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 6;
    f.frequency.setValueAtTime(220, t);
    f.frequency.linearRampToValueAtTime(700, t + dur * 0.5);
    f.frequency.linearRampToValueAtTime(260, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.05);
    g.gain.setValueAtTime(peak, t + dur - 0.06);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    f.connect(g);
    this.out(g);
    for (const det of [-14, 14]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = midi(note);
      o.detune.value = det;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  /** A breathy, vibrato lead: the late-night saxophone, more or less. */
  private lead(t: number, note: number, dur: number, peak: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = midi(note);
    const vib = c.createOscillator();
    const vg = c.createGain();
    vib.frequency.value = 5.2;
    vg.gain.value = 6;
    vib.connect(vg).connect(o.detune);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(900, t);
    f.frequency.linearRampToValueAtTime(1800, t + 0.15);
    f.frequency.linearRampToValueAtTime(1100, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.08);
    g.gain.setValueAtTime(peak * 0.85, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g);
    this.out(g, 0.5);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.05);
    vib.stop(t + dur + 0.05);
  }

  private crackle(t: number, span: number) {
    if (Math.random() < 0.55) this.hiss(t + Math.random() * span, 0.012, 0.05 + Math.random() * 0.08, 'highpass', 2500 + Math.random() * 3000);
  }

  // ---------------------------------------------------------------- patterns

  private tick(step: number, t: number, s16: number) {
    const bar = Math.floor(step / 16);
    const i = step % 16;
    switch (this.track) {
      case 'house': {
        const ch = HOUSE_CHORDS[bar % 4];
        if (i % 4 === 0) this.kick(t, 0.85);
        if (i === 4 || i === 12) this.hiss(t, 0.16, 0.26, 'bandpass', 1500, 0.3, 1.2); // clap
        if (i % 2 === 1) this.hiss(t, 0.05, 0.06, 'highpass', 8000);
        if (i % 4 === 2) this.hiss(t, 0.22, 0.07, 'highpass', 7000);
        // bass: root, octave hops, a little push
        const bassPat = [0, -1, -1, 12, -1, -1, 0, -1, -1, -1, 7, -1, 0, -1, 12, -1];
        if (bassPat[i] >= 0) this.bass(t, ch[0] - 12 + bassPat[i], s16 * 1.6, 0.42, 'triangle', 420);
        // chord stabs on the off-beats, long chord at the top of every other bar
        if (i === 0 && bar % 2 === 0) for (const n of ch) this.rhodes(t, n, s16 * 14, 0.05);
        if (i === 6 || i === 10) for (const n of ch.slice(1)) this.rhodes(t, n + 12, s16 * 3, 0.03, 0.55);
        if (i === 0) this.pad(t, ch.slice(1, 4), s16 * 16, 0.016, 900);
        this.crackle(t, s16);
        break;
      }
      case 'jungle': {
        const ch = JUNGLE_CHORDS[Math.floor(bar / 2) % 4];
        // a chopped break: kick, snare, ghost notes, rolls on the last bar
        const k = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0];
        const sn = [0, 0, 0, 0, 1, 0, 0, 0.3, 0, 0.3, 0, 0, 1, 0, 0, 0.4];
        if (k[i]) this.kick(t, 0.9);
        if (sn[i]) this.snare(t, sn[i] * 0.38);
        if (bar % 4 === 3 && i >= 12) this.snare(t + s16 / 2, 0.18);
        this.hiss(t, 0.035, i % 2 ? 0.035 : 0.06, 'highpass', 9000);
        if (i === 0) this.reese(t, ch[0] - 12, s16 * 16, 0.32);
        if (i === 0 && bar % 2 === 0) this.pad(t, ch, s16 * 32, 0.02, 700);
        if (i === 14 && bar % 2 === 1) this.rhodes(t, ch[3] + 12, s16 * 6, 0.04, 0.7);
        break;
      }
      case 'lounge': {
        const ch = LOUNGE_CHORDS[bar % 4];
        if (i === 0 || i === 8) this.kick(t, 0.38);
        if (i === 4 || i === 12) this.hiss(t, 0.22, 0.08, 'bandpass', 2200, 0.4, 0.6); // brushed snare
        if (i % 2 === 0) this.hiss(t, 0.06, 0.03, 'highpass', 7500);
        if (i === 0) for (const n of ch) this.rhodes(t, n, s16 * 15, 0.045, 0.6);
        if (i === 10 && bar % 2 === 1) for (const n of ch.slice(2)) this.rhodes(t, n + 12, s16 * 4, 0.025, 0.7);
        if (i === 0) this.bass(t, ch[0] - 12, s16 * 6, 0.3, 'sine', 300);
        if (i === 7) this.bass(t, ch[0] - 5, s16 * 3, 0.22, 'sine', 300);
        if (i === 10) this.bass(t, ch[0] - 12, s16 * 4, 0.26, 'sine', 300);
        // the saxophone, once in a while, a lazy phrase over the chord
        const phrase = bar % 8;
        if (phrase === 2 || phrase === 6) {
          const line: [number, number, number][] = [
            [0, ch[4] + 12, 3],
            [4, ch[3] + 12, 2],
            [7, ch[2] + 12, 5],
          ];
          for (const [at, n, len] of line) if (i === at) this.lead(t, n, s16 * len, 0.045);
        }
        this.crackle(t, s16);
        break;
      }
      case 'ambient': {
        const ch = LOUNGE_CHORDS[Math.floor(bar / 2) % 4].map((n) => n - 2);
        if (i === 0 && bar % 2 === 0) this.pad(t, ch, s16 * 32, 0.025, 800);
        if (i === 8 && bar % 4 === 1) this.rhodes(t, ch[3] + 12, s16 * 20, 0.03, 0.9);
        if (i === 0 && bar % 2 === 0) this.bass(t, ch[0] - 12, s16 * 30, 0.12, 'sine', 200);
        this.crackle(t, s16);
        break;
      }
    }
  }
}

export const music = new Music();
