// Sound for the garden, all synthesized: a slow generative score of soft chords and glassy notes
// in each chapter's key, birds in the morning and crickets at night, and quiet sounds for every
// touch: a stone set down, a flower that's content, the day turning.

const ROOTS = [60, 62, 57, 64, 58, 65, 61]; // C, D, A, E, B flat, F, and C sharp for the daily (MIDI)
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
const CHORDS = [
  [0, 4, 7, 11],
  [-3, 0, 4, 7],
  [-7, -3, 0, 4],
  [-5, 0, 2, 7],
];
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfx: GainNode | null = null;
  private music: GainNode | null = null;
  private wet: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private timers: number[] = [];
  private on = true;
  private musicOn = true;
  private vol = 0.8;
  private key = 60;
  private dayTime = 0;
  private playing = false;
  private chordIx = 0;

  configure(on: boolean, musicOn: boolean, vol: number) {
    this.on = on;
    this.musicOn = musicOn;
    this.vol = vol;
    if (!this.ctx || !this.master || !this.music) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(on ? vol : 0, t, 0.08);
    this.music.gain.setTargetAtTime(musicOn ? 0.5 : 0, t, 0.3);
  }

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
      comp.threshold.value = -18;
      comp.ratio.value = 3;
      this.master = c.createGain();
      this.master.gain.value = this.on ? this.vol : 0;
      this.master.connect(comp).connect(c.destination);
      // a long, soft room
      const verb = c.createConvolver();
      const len = c.sampleRate * 3.2;
      const ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      verb.buffer = ir;
      this.wet = c.createGain();
      this.wet.gain.value = 0.5;
      this.wet.connect(verb).connect(this.master);
      this.sfx = c.createGain();
      this.sfx.gain.value = 0.9;
      this.sfx.connect(this.master);
      this.sfx.connect(this.wet);
      this.music = c.createGain();
      this.music.gain.value = this.musicOn ? 0.5 : 0;
      this.padFilter = c.createBiquadFilter();
      this.padFilter.type = 'lowpass';
      this.padFilter.frequency.value = 1400;
      this.padFilter.connect(this.music);
      this.music.connect(this.master);
      this.music.connect(this.wet);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private get ok() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  private voice(freq: number, t: number, dur: number, peak: number, type: OscillatorType, out: AudioNode, attack = 0.01, detune = 0) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + attack + dur + 0.05);
  }

  /** A glassy note: sine with a faint bell partial. */
  private glass(freq: number, t: number, dur: number, peak: number, out?: AudioNode) {
    const o = out ?? this.sfx!;
    this.voice(freq, t, dur, peak, 'sine', o, 0.008);
    this.voice(freq * 2.76, t, dur * 0.35, peak * 0.18, 'sine', o, 0.004);
  }

  // ---------------------------------------------------------------- the score
  /** Start the garden's music in a chapter's key. */
  begin(chapter: number) {
    this.unlock();
    this.key = ROOTS[chapter % ROOTS.length];
    if (this.playing) return;
    this.playing = true;
    this.chordIx = 0;
    const chord = () => {
      if (!this.playing) return;
      if (this.ok && this.musicOn) this.playChord();
      this.timers.push(window.setTimeout(chord, 7600));
    };
    const sparkle = () => {
      if (!this.playing) return;
      if (this.ok && this.musicOn) {
        const n = PENTA[Math.floor(Math.random() * PENTA.length)];
        const night = this.dayTime > 2.5;
        this.glass(hz(this.key + 12 + n), this.ctx!.currentTime, 2.4, night ? 0.035 : 0.05, this.music!);
      }
      this.timers.push(window.setTimeout(sparkle, 1800 + Math.random() * 3400));
    };
    const nature = () => {
      if (!this.playing) return;
      if (this.ok && this.musicOn) {
        const c = this.ctx!;
        const t = c.currentTime;
        if (this.dayTime < 0.6) {
          // morning birds
          const f = 2600 + Math.random() * 1800;
          for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) this.chirp(f * (1 + (Math.random() - 0.5) * 0.2), t + k * 0.12, 0.012);
        } else if (this.dayTime > 2.4) {
          for (let k = 0; k < 3; k++) this.voice(4600, t + k * 0.05, 0.025, 0.006, 'sine', this.music!, 0.003);
        }
      }
      this.timers.push(window.setTimeout(nature, this.dayTime > 2.4 ? 900 + Math.random() * 700 : 3000 + Math.random() * 4000));
    };
    chord();
    this.timers.push(window.setTimeout(sparkle, 2400));
    this.timers.push(window.setTimeout(nature, 1500));
  }

  end() {
    this.playing = false;
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
  }

  private chirp(f: number, t: number, peak: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.25, t + 0.06);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(g).connect(this.music!);
    o.start(t);
    o.stop(t + 0.1);
  }

  private playChord() {
    const c = this.ctx!;
    const t = c.currentTime;
    const ch = CHORDS[this.chordIx % CHORDS.length];
    this.chordIx++;
    for (const s of ch) {
      const f = hz(this.key - 12 + s);
      this.voice(f, t, 7.5, 0.035, 'triangle', this.padFilter!, 2.4, -6);
      this.voice(f, t, 7.5, 0.03, 'sine', this.padFilter!, 2.4, 7);
    }
    this.voice(hz(this.key - 24 + ch[0]), t, 7, 0.04, 'sine', this.padFilter!, 2);
  }

  /** The time of day colours the music: brighter at noon, darker at night. */
  setDay(t: number) {
    this.dayTime = t;
    if (!this.ctx || !this.padFilter) return;
    const bright = t <= 1 ? 1100 + 900 * t : t <= 2 ? 2000 - 700 * (t - 1) : 1300 - 700 * Math.min(1, t - 2);
    this.padFilter.frequency.setTargetAtTime(bright, this.ctx.currentTime, 0.6);
  }

  // ---------------------------------------------------------------- touches
  tap() {
    if (!this.ok) return;
    this.voice(1500, this.ctx!.currentTime, 0.05, 0.02, 'triangle', this.sfx!, 0.003);
  }

  pick() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.voice(320, t, 0.08, 0.05, 'sine', this.sfx!, 0.004);
    this.voice(640, t, 0.05, 0.02, 'triangle', this.sfx!, 0.003);
  }

  /** A stone set down: a soft thunk, and a note from where it lands. */
  place(col: number, w: number) {
    if (!this.ok) return;
    const c = this.ctx!;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(170, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(this.sfx!);
    o.start(t);
    o.stop(t + 0.16);
    const n = PENTA[Math.round((col / Math.max(1, w - 1)) * (PENTA.length - 3))];
    this.glass(hz(this.key + n), t + 0.02, 1.3, 0.06);
  }

  remove() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.voice(260, t, 0.1, 0.04, 'sine', this.sfx!, 0.004);
  }

  /** A flower gets what it wants. */
  bloom(i: number) {
    if (!this.ok) return;
    const n = PENTA[(i * 3) % PENTA.length];
    this.glass(hz(this.key + 12 + n), this.ctx!.currentTime, 1.6, 0.07);
  }

  wilt() {
    if (!this.ok) return;
    this.voice(hz(this.key - 5), this.ctx!.currentTime, 0.5, 0.025, 'sine', this.sfx!, 0.02);
  }

  /** The sun moves on. */
  day(t: number) {
    if (!this.ok) return;
    const c = this.ctx!;
    const s = c.currentTime;
    const notes = [0, 4, 7, -5];
    this.glass(hz(this.key + 12 + notes[Math.round(t) % 4]), s, 1.1, 0.04);
    this.setDay(t);
  }

  /** The whole garden content: a cascade up the scale. */
  solved() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    PENTA.forEach((n, k) => this.glass(hz(this.key + n), t + k * 0.11, 2.4, 0.07));
    this.glass(hz(this.key + 24), t + PENTA.length * 0.11 + 0.1, 3.5, 0.06);
  }
}

export const sound = new Sound();
