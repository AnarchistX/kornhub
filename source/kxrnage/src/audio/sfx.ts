// Sound effects, all synthesized: card on felt, a strike, bones going to dust, the register.
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let volume = 0.8;

export function audio(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = volume;
    out.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlock() {
  const c = audio();
  if (c && c.state === 'suspended') void c.resume();
}

export function setSfxVolume(v: number) {
  volume = v;
  if (out) out.gain.value = v;
}

let noiseBuf: AudioBuffer | null = null;
function noise(c: AudioContext) {
  if (noiseBuf) return noiseBuf;
  noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function env(_c: AudioContext, g: GainNode, t: number, a: number, peak: number, dec: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}

function tone(freq: number, dur: number, peak: number, type: OscillatorType = 'sine', at = 0, slideTo?: number) {
  const c = audio();
  if (!c || !out) return;
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env(c, g, t, 0.006, peak, dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function burst(dur: number, peak: number, filter: BiquadFilterType, freq: number, at = 0, q = 1, sweepTo?: number) {
  const c = audio();
  if (!c || !out) return;
  const t = c.currentTime + at;
  const s = c.createBufferSource();
  s.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  f.Q.value = q;
  const g = c.createGain();
  env(c, g, t, 0.004, peak, dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}

export type Sfx = 'tap' | 'place' | 'rite' | 'strike' | 'hit' | 'hurt' | 'death' | 'cash' | 'turn' | 'end' | 'win' | 'lose' | 'raise' | 'buy' | 'page' | 'travel' | 'tv' | 'heart' | 'whisper' | 'note' | 'title' | 'ring' | 'hangup' | 'meter' | 'drive' | 'stoke' | 'sweep' | 'blow' | 'scald';

export function sfx(name: Sfx) {
  if (!audio() || volume <= 0) return;
  switch (name) {
    case 'tap':
      burst(0.03, 0.12, 'highpass', 3000);
      break;
    case 'page':
      burst(0.12, 0.08, 'bandpass', 2400, 0, 0.7, 5000);
      break;
    case 'place':
      tone(140, 0.12, 0.25, 'sine', 0, 70);
      burst(0.06, 0.12, 'lowpass', 900);
      break;
    case 'rite':
      tone(660, 0.6, 0.06, 'sine');
      tone(990, 0.5, 0.04, 'sine', 0.04);
      burst(0.4, 0.05, 'bandpass', 1800, 0, 4, 600);
      break;
    case 'strike':
      burst(0.14, 0.14, 'bandpass', 600, 0, 1, 2400);
      tone(90, 0.1, 0.18, 'sine', 0.08, 50);
      break;
    case 'hit':
      tone(70, 0.22, 0.32, 'sine', 0, 40);
      burst(0.12, 0.16, 'lowpass', 1400);
      break;
    case 'hurt':
      tone(60, 0.35, 0.36, 'sawtooth', 0, 35);
      burst(0.2, 0.12, 'lowpass', 700);
      break;
    case 'death':
      for (let i = 0; i < 6; i++) burst(0.04, 0.09, 'bandpass', 1800 + Math.random() * 2400, i * 0.035, 3);
      tone(110, 0.8, 0.08, 'triangle', 0.05, 80);
      break;
    case 'cash':
      tone(1568, 0.12, 0.06, 'square', 0);
      tone(2093, 0.25, 0.05, 'square', 0.07);
      break;
    case 'buy':
      tone(1046, 0.1, 0.08, 'triangle', 0);
      tone(1568, 0.3, 0.07, 'triangle', 0.08);
      break;
    case 'turn':
      tone(196, 0.9, 0.09, 'sine');
      tone(294, 0.7, 0.05, 'sine', 0.02);
      break;
    case 'end':
      burst(0.05, 0.1, 'bandpass', 1200, 0, 2);
      break;
    case 'win':
      [261.6, 329.6, 392, 493.9].forEach((f, i) => tone(f, 1.4, 0.06, 'sine', i * 0.06));
      break;
    case 'lose':
      tone(98, 2.2, 0.16, 'sawtooth', 0, 49);
      tone(103, 2.2, 0.1, 'sawtooth', 0, 51);
      break;
    case 'raise':
      tone(220, 1.2, 0.08, 'sine', 0, 440);
      tone(233, 1.2, 0.05, 'sine', 0.05, 466);
      burst(0.9, 0.04, 'bandpass', 400, 0, 2, 2000);
      break;
    case 'travel':
      tone(520, 0.12, 0.06, 'sine', 0);
      tone(390, 0.18, 0.06, 'sine', 0.12);
      break;
    case 'tv':
      burst(0.5, 0.08, 'highpass', 4000);
      break;
    case 'heart':
      // lub-dub, felt more than heard
      tone(52, 0.16, 0.42, 'sine', 0, 38);
      tone(47, 0.2, 0.3, 'sine', 0.2, 34);
      break;
    case 'whisper':
      // breath through water
      burst(1.1, 0.05, 'bandpass', 900, 0, 6, 420);
      burst(0.8, 0.035, 'bandpass', 2600, 0.15, 8, 1300);
      tone(73, 1.2, 0.05, 'triangle', 0, 55);
      break;
    case 'note':
      // an index card slid out of the box
      burst(0.18, 0.09, 'bandpass', 3200, 0, 0.8, 1400);
      tone(880, 0.5, 0.025, 'sine', 0.05);
      break;
    case 'ring':
      // an old desk phone: two short rings of the bell
      for (const start of [0, 0.42])
        for (let i = 0; i < 10; i++) {
          tone(i % 2 ? 1180 : 960, 0.028, 0.045, 'square', start + i * 0.032);
          tone(2360, 0.02, 0.012, 'sine', start + i * 0.032);
        }
      break;
    case 'hangup':
      burst(0.06, 0.16, 'lowpass', 1400);
      tone(140, 0.08, 0.08, 'triangle', 0.01);
      break;
    case 'meter':
      // the meter turns over: a relay clicks and the drum rolls one number
      burst(0.02, 0.12, 'highpass', 2500);
      tone(1650, 0.04, 0.03, 'square', 0.01);
      burst(0.05, 0.05, 'bandpass', 1200, 0.03, 2);
      break;
    case 'stoke':
      // the burners catching: a soft whump and a roar under it
      burst(0.35, 0.09, 'lowpass', 300, 0, 0.7, 900);
      tone(70, 0.3, 0.05, 'triangle', 0.02, 110);
      break;
    case 'sweep':
      // a push broom on concrete, twice
      burst(0.16, 0.08, 'highpass', 1800, 0, 0.6, 3600);
      burst(0.16, 0.07, 'highpass', 1600, 0.2, 0.6, 3400);
      break;
    case 'blow':
      // the boiler goes: a crack, a deep boom, the hiss after
      burst(0.08, 0.3, 'highpass', 2000);
      tone(42, 1.4, 0.3, 'sine', 0.02, 28);
      burst(1.2, 0.22, 'lowpass', 700, 0.05, 0.6, 140);
      burst(1.4, 0.06, 'highpass', 4000, 0.6, 0.6, 2400);
      break;
    case 'scald':
      // steam through the pipes
      burst(0.6, 0.08, 'highpass', 3000, 0, 0.5, 6000);
      tone(220, 0.18, 0.02, 'square', 0.04, 180);
      break;
    case 'drive':
      // a Checker pulling out: the engine coming up, tires on wet pavement
      tone(55, 0.5, 0.09, 'sawtooth', 0, 95);
      tone(110, 0.45, 0.03, 'square', 0.02, 170);
      burst(0.5, 0.06, 'bandpass', 900, 0.05, 0.6, 2200);
      break;
    case 'title':
      // the title card: a low bell under a door slam
      tone(73.4, 2.4, 0.2, 'sine', 0, 69);
      tone(110, 2, 0.08, 'triangle', 0.01);
      tone(155.6, 1.6, 0.05, 'sine', 0.02);
      burst(0.25, 0.18, 'lowpass', 500);
      break;
  }
}
