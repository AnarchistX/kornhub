// The sound: every hit is a glassy bell on a tone of the current chord, breaks climb the chord, and a soft pad holds
// the harmony. Everything goes through a generated cathedral reverb and a gentle compressor. Voices are rationed so
// a hundred marbles still sound like music.

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type Ui = 'tap' | 'pick' | 'open' | 'back';

class Music {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private verb!: ConvolverNode;
  private verbIn!: GainNode;
  private noise!: AudioBuffer;
  private musicVol = 0.8;
  private sfxVol = 0.8;
  private root = 60;
  private chords: number[][] = [[0, 4, 7, 11, 2]];
  chordIndex = 0;
  private fresh = true;
  private harp: number[] = [];
  private ladder: number[] = [];
  private pad: { osc: OscillatorNode[]; gain: GainNode } | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private voices: number[] = [];
  private budget = 0;
  private budgetT = 0;
  private lastWall = 0;
  private lastLaunch = 0;
  private lastTinkle = 0;
  private lastNote = new Map<number, number>();
  private swell = 0;

  /** Must be called from a user gesture the first time. */
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    // iPhones: play as media, so the music isn't cut by the ring/silent switch's "ambient" mode
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = 'playback';
    } catch {
      /* older browsers */
    }
    const ctx = new AC();
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;
    this.master = ctx.createGain();
    this.master.gain.value = 1.1;
    this.master.connect(comp).connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.musicBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.musicBus.connect(this.master);
    this.verb = ctx.createConvolver();
    this.verb.buffer = this.impulse(2.8);
    this.verbIn = ctx.createGain();
    this.verbIn.gain.value = 1;
    const verbOut = ctx.createGain();
    verbOut.gain.value = 0.55;
    this.verbIn.connect(this.verb).connect(verbOut).connect(this.master);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    this.rebuildScales();
    if (ctx.state === 'suspended') void ctx.resume();
  }

  private impulse(secs: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * secs);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      const pre = Math.floor(ctx.sampleRate * 0.022);
      for (let i = pre; i < len; i++) {
        const t = (i - pre) / ctx.sampleRate;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - (i - pre) / (len - pre), 2.2) * Math.exp(-t * 0.9);
      }
    }
    return buf;
  }

  setVolumes(music: number, sfx: number) {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfxBus.gain.setTargetAtTime(this.sfxVol * 0.9, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.musicVol * 0.9, t, 0.05);
  }

  /** The key and the four chords of the chapel. */
  setKey(root: number, chords: number[][]) {
    this.root = root;
    this.chords = chords;
    this.chordIndex = 0;
    this.fresh = true;
    this.rebuildScales();
    if (this.pad) this.startPad();
  }

  get chord(): number[] {
    return this.chords[this.chordIndex % this.chords.length];
  }

  /** Moves the harmony to the next chord (each volley). */
  nextChord() {
    // a window's first volley plays the home chord
    if (this.fresh) this.fresh = false;
    else this.chordIndex = (this.chordIndex + 1) % this.chords.length;
    this.rebuildScales();
    if (this.pad) this.startPad();
    // a soft bloom of the new chord, low
    if (!this.ctx) return;
    const c = this.chord;
    this.bell(mtof(this.root - 12 + c[0]), 0.05, 1.8, 0.4, true);
    this.bell(mtof(this.root + (c[2] ?? c[0] + 7)), 0.03, 1.6, 0.6, true);
  }

  private rebuildScales() {
    const pcs = [...new Set(this.chord.map((p) => ((p % 12) + 12) % 12))];
    const notes = (lo: number, hi: number) => {
      const out: number[] = [];
      for (let m = lo; m <= hi; m++) if (pcs.includes((((m - this.root) % 12) + 12) % 12)) out.push(m);
      return out;
    };
    this.harp = notes(67, 96);
    this.ladder = notes(62, 93);
  }

  // ---- voices ----

  private take(priority: number): boolean {
    if (!this.ctx) return false;
    const now = this.ctx.currentTime;
    this.voices = this.voices.filter((t) => t > now);
    if (now - this.budgetT > 0.05) {
      this.budgetT = now;
      this.budget = 0;
    }
    const cap = priority >= 2 ? 40 : priority === 1 ? 30 : 20;
    if (this.voices.length >= cap) return false;
    if (this.budget >= (priority >= 2 ? 10 : priority === 1 ? 6 : 3)) return false;
    this.budget++;
    return true;
  }

  /** A glassy FM bell. */
  private bell(freq: number, gain: number, decay: number, wet: number, music = false, bright = 1) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + 0.002;
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();
    car.type = 'sine';
    mod.type = 'sine';
    car.frequency.value = freq;
    mod.frequency.value = freq * 3.5;
    modGain.gain.setValueAtTime(freq * 1.6 * bright, t);
    modGain.gain.exponentialRampToValueAtTime(freq * 0.05 + 1, t + 0.25);
    mod.connect(modGain).connect(car.frequency);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    car.connect(env);
    env.connect(music ? this.musicBus : this.sfxBus);
    const send = ctx.createGain();
    send.gain.value = wet;
    env.connect(send).connect(this.verbIn);
    // a short glassy partial on top
    const ting = ctx.createOscillator();
    const tg = ctx.createGain();
    ting.type = 'sine';
    ting.frequency.value = freq * 4.07;
    tg.gain.setValueAtTime(gain * 0.25 * bright, t);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.2, decay * 0.3));
    ting.connect(tg).connect(env);
    car.start(t);
    mod.start(t);
    ting.start(t);
    car.stop(t + decay + 0.05);
    mod.stop(t + decay + 0.05);
    ting.stop(t + decay + 0.05);
    this.voices.push(t + decay);
  }

  private noiseBurst(gain: number, freq: number, q: number, decay: number, type: BiquadFilterType = 'highpass') {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(f).connect(env).connect(this.sfxBus);
    const send = ctx.createGain();
    send.gain.value = 0.25;
    env.connect(send).connect(this.verbIn);
    src.start(t, Math.random() * 0.5);
    src.stop(t + decay + 0.02);
  }

  private glide(f0: number, f1: number, gain: number, dur: number, type: OscillatorType = 'sine', wet = 0.2) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus);
    if (wet) {
      const s = ctx.createGain();
      s.gain.value = wet;
      g.connect(s).connect(this.verbIn);
    }
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // ---- game sounds ----

  /** A marble cracks a pane: a bell on the chord tone at the pane's height (tone 0 bottom .. 1 top). */
  hit(tone: number, dmg = 1) {
    if (!this.take(0)) return;
    const m = this.harp[Math.round(Math.max(0, Math.min(1, tone)) * (this.harp.length - 1))] ?? 72;
    const now = this.ctx!.currentTime;
    if ((this.lastNote.get(m) ?? 0) > now - 0.03) return;
    this.lastNote.set(m, now);
    this.bell(mtof(m), 0.07 + 0.02 * Math.min(2, dmg - 1), 0.9, 0.35, false, 0.8);
  }

  /** A pane breaks: the n-th break of a volley climbs the chord. */
  shatter(combo: number, tone: number) {
    if (!this.take(1)) return;
    const L = this.ladder;
    const m = L[(combo - 1) % L.length];
    this.bell(mtof(m), 0.12, 1.3, 0.45, false, 1.1);
    const now = this.ctx!.currentTime;
    if (now - this.lastTinkle > 0.045) {
      this.lastTinkle = now;
      this.tinkle(3 + Math.round(tone * 2), 0.03);
    }
    this.swell = Math.min(1, this.swell + 0.05);
  }

  /** Tiny high shard pings and a crack of noise. */
  tinkle(n: number, gain: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const top = this.harp.filter((m) => m >= 84);
    for (let i = 0; i < n; i++) {
      const m = (top[Math.floor(Math.random() * top.length)] ?? 88) + 12;
      const delay = Math.random() * 0.12;
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = mtof(m) * (1 + (Math.random() - 0.5) * 0.004);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06 + Math.random() * 0.08);
      o.connect(g).connect(this.sfxBus);
      const s = ctx.createGain();
      s.gain.value = 0.5;
      g.connect(s).connect(this.verbIn);
      o.start(t);
      o.stop(t + 0.2);
    }
    this.noiseBurst(gain * 1.2, 5200, 0.7, 0.06);
  }

  wall() {
    const ctx = this.ctx;
    if (!ctx || ctx.currentTime - this.lastWall < 0.05) return;
    this.lastWall = ctx.currentTime;
    this.glide(240, 150, 0.025, 0.05, 'triangle', 0.05);
  }

  launch(i: number) {
    const ctx = this.ctx;
    if (!ctx || ctx.currentTime - this.lastLaunch < 0.04) return;
    this.lastLaunch = ctx.currentTime;
    this.glide(320 + (i % 8) * 18, 620 + (i % 8) * 30, 0.025, 0.06, 'sine', 0.05);
  }

  land() {
    if (!this.take(0)) return;
    this.glide(520, 380, 0.018, 0.05, 'sine', 0.05);
  }

  seed() {
    if (!this.ctx) return;
    const top = this.ladder.filter((m) => m >= 76);
    const a = top[0] ?? 79;
    this.bell(mtof(a), 0.12, 1.2, 0.5, false, 1.2);
    setTimeout(() => this.bell(mtof(a + 7), 0.12, 1.4, 0.5, false, 1.2), 90);
    setTimeout(() => this.tinkle(6, 0.03), 150);
  }

  sun() {
    if (!this.ctx) return;
    this.glide(110, 46, 0.22, 0.6, 'sine', 0.3);
    this.noiseBurst(0.08, 900, 0.8, 0.35, 'lowpass');
    const c = this.harp;
    for (let i = 0; i < 4; i++) setTimeout(() => this.bell(mtof(c[Math.min(c.length - 1, 2 + i * 2)] ?? 80), 0.08, 1.4, 0.6, false, 1), i * 40);
  }

  prism() {
    if (!this.ctx) return;
    const c = this.harp;
    for (let i = 0; i < 6; i++) setTimeout(() => this.bell(mtof(c[Math.min(c.length - 1, c.length - 1 - i)] ?? 90), 0.06, 0.9, 0.5, false, 1.3), i * 28);
  }

  /** A bell pane: an inharmonic church bell. */
  churchBell(deep = false) {
    const ctx = this.ctx;
    if (!ctx) return;
    const base = mtof(this.root + this.chord[0] - (deep ? 12 : 0));
    const partials: [number, number, number][] = [
      [0.5, 0.12, 3.2],
      [1, 0.16, 2.6],
      [1.2, 0.07, 2],
      [1.5, 0.08, 1.8],
      [2, 0.06, 1.5],
      [2.5, 0.04, 1.1],
      [3, 0.03, 0.8],
    ];
    const t = ctx.currentTime;
    for (const [r, g, d] of partials) {
      const o = ctx.createOscillator();
      const e = ctx.createGain();
      o.frequency.value = base * r;
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(g, t + 0.006);
      e.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(e).connect(this.sfxBus);
      const s = ctx.createGain();
      s.gain.value = 0.6;
      e.connect(s).connect(this.verbIn);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  }

  kin() {
    if (!this.take(1)) return;
    this.glide(1800, 2600, 0.02, 0.08, 'sine', 0.3);
  }

  fire() {
    if (!this.take(1)) return;
    this.noiseBurst(0.07, 1400, 1.2, 0.12, 'bandpass');
    this.glide(160, 70, 0.08, 0.18, 'sine', 0.15);
  }

  spring() {
    if (!this.take(0)) return;
    this.glide(220, 520, 0.04, 0.14, 'sine', 0.1);
  }

  fade() {
    if (!this.take(0)) return;
    this.glide(900, 600, 0.012, 0.12, 'sine', 0.2);
  }

  /** The glass slides down a step. */
  creep(near: boolean) {
    if (!this.ctx) return;
    this.noiseBurst(0.02, 400, 0.5, 0.25, 'lowpass');
    if (near) this.bell(mtof(this.root + this.chord[0] + 12), 0.05, 1.0, 0.4, false, 0.6);
  }

  /** The window slides back up: a soft falling whoosh, then a low chord. */
  slip() {
    if (!this.ctx) return;
    this.glide(900, 160, 0.06, 0.8, 'sine', 0.4);
    this.noiseBurst(0.05, 700, 0.6, 0.7, 'lowpass');
    const c = this.chord;
    setTimeout(() => {
      this.bell(mtof(this.root - 12 + c[0]), 0.1, 2, 0.6, false, 0.5);
      this.bell(mtof(this.root + c[1]), 0.06, 2, 0.6, false, 0.5);
    }, 500);
  }

  /** The last pane: a strum of the whole chord across four octaves over a low root. */
  finale() {
    const ctx = this.ctx;
    if (!ctx) return;
    const c = this.chord;
    const pcs = [...new Set(c.map((p) => ((p % 12) + 12) % 12))].sort((a, b) => a - b);
    const notes: number[] = [];
    for (let m = this.root - 12; m <= this.root + 36; m++) if (pcs.includes((((m - this.root) % 12) + 12) % 12)) notes.push(m);
    this.bell(mtof(this.root - 24 + c[0]), 0.16, 4, 0.7, false, 0.4);
    notes.forEach((m, i) => setTimeout(() => this.bell(mtof(m), 0.09, 3.2, 0.7, false, 1), 60 + i * 55));
    setTimeout(() => this.noiseBurst(0.04, 7000, 0.5, 1.6), 300);
    this.swell = 1;
  }

  /** Glitter being counted: quick rising notes. */
  count(i: number) {
    if (!this.ctx) return;
    const L = this.ladder;
    const m = L[i % L.length] + 12 * Math.min(1, Math.floor(i / L.length));
    this.bell(mtof(Math.min(100, m)), 0.05, 0.4, 0.3, false, 1.2);
  }

  ui(kind: Ui) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (kind === 'tap') this.bell(mtof(this.harp[3] ?? 76), 0.05, 0.4, 0.3, false, 0.8);
    else if (kind === 'pick') {
      this.bell(mtof(this.harp[4] ?? 79), 0.08, 1.2, 0.5, false, 1);
      setTimeout(() => this.bell(mtof(this.harp[7] ?? 84), 0.08, 1.4, 0.5, false, 1), 80);
    } else if (kind === 'open') this.glide(500, 900, 0.03, 0.15, 'sine', 0.3);
    else this.glide(700, 420, 0.03, 0.12, 'sine', 0.2);
  }

  // ---- the pad ----

  startPad() {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (this.pad) {
      const old = this.pad;
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setValueAtTime(old.gain.gain.value, t);
      old.gain.gain.linearRampToValueAtTime(0, t + 1.6);
      old.osc.forEach((o) => o.stop(t + 1.7));
    }
    if (!this.padFilter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 900;
      f.Q.value = 0.4;
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 0.07;
      lg.gain.value = 350;
      lfo.connect(lg).connect(f.frequency);
      lfo.start();
      f.connect(this.musicBus);
      const s = ctx.createGain();
      s.gain.value = 0.7;
      f.connect(s).connect(this.verbIn);
      this.padFilter = f;
    }
    const c = this.chord;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.05, t + 1.4);
    gain.connect(this.padFilter);
    const notes = [this.root - 24 + c[0], this.root - 12 + c[0], this.root - 12 + c[1], this.root - 12 + (c[2] ?? c[0] + 7), this.root + (c[3] ?? c[1])];
    const osc: OscillatorNode[] = [];
    notes.forEach((m, i) => {
      for (const det of [-4, 4]) {
        const o = ctx.createOscillator();
        o.type = i === 0 ? 'sine' : 'triangle';
        o.frequency.value = mtof(m);
        o.detune.value = det;
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.5 : 0.22;
        o.connect(g).connect(gain);
        o.start(t);
        osc.push(o);
      }
    });
    this.pad = { osc, gain };
  }

  stopPad() {
    const ctx = this.ctx;
    if (!ctx || !this.pad) return;
    const t = ctx.currentTime;
    const old = this.pad;
    old.gain.gain.cancelScheduledValues(t);
    old.gain.gain.setValueAtTime(old.gain.gain.value, t);
    old.gain.gain.linearRampToValueAtTime(0, t + 1.2);
    old.osc.forEach((o) => o.stop(t + 1.3));
    this.pad = null;
  }

  suspend() {
    void this.ctx?.suspend();
  }

  resume() {
    void this.ctx?.resume();
  }
}

export const music = new Music();
