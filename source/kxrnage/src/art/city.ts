// The city behind everything: dark pixel art, drawn at a low resolution and scaled up hard.
// Each scene is a few flat layers (sky, far skyline, near buildings, street) that drift at
// different rates with the pointer or the phone's tilt, plus a live layer for snow, the El,
// flickering neon and sodium light.

export type Theme = 'loop' | 'river' | 'under' | 'yards' | 'office' | 'room' | 'el' | 'market' | 'diner' | 'botanica' | 'church';

export const W = 320;
export const H = 180;

const C = {
  sky0: '#06060b',
  sky1: '#0f0d1c',
  sky2: '#241628',
  sky3: '#3b1f25',
  far: '#0d0e18',
  farLit: '#3a3550',
  mid: '#0a0a12',
  near: '#050508',
  amber: '#f0b14a',
  warm: '#ffe4a1',
  blue: '#7aa6ff',
  red: '#c8161f',
  redDim: '#5e0b10',
  sodium: '#ff9536',
  snow: '#e8e6f2',
  steel: '#15161f',
  steelHi: '#2b2c3b',
  water: '#0a0d1a',
  bone: '#d8cdb0',
};

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function canvas(w = W, h = H): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/** Ordered dithering between two colours: the pixel-art gradient. */
function dither(g: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, top: string, bottom: string, steps = 6) {
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < h; y++) {
    const t = y / Math.max(1, h - 1);
    const band = Math.floor(t * steps) / steps;
    const frac = t * steps - Math.floor(t * steps);
    for (let x = 0; x < w; x++) {
      const thr = bayer[(y % 4) * 4 + (x % 4)] / 16;
      const k = band + (frac > thr ? 1 / steps : 0);
      g.fillStyle = mixHex(top, bottom, Math.min(1, k));
      g.fillRect(x0 + x, y0 + y, 1, 1);
    }
  }
}

function hex(h: string): [number, number, number] {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function mixHex(a: string, b: string, t: number) {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`;
}

function windows(g: CanvasRenderingContext2D, r: () => number, x: number, y: number, w: number, h: number, density: number, colours = [C.amber, C.warm, C.amber, C.blue]) {
  for (let yy = y + 2; yy < y + h - 1; yy += 3)
    for (let xx = x + 1; xx < x + w - 1; xx += 2) {
      if (r() < density) {
        g.fillStyle = colours[Math.floor(r() * colours.length)];
        g.globalAlpha = 0.55 + r() * 0.45;
        g.fillRect(xx, yy, 1, 1);
      }
    }
  g.globalAlpha = 1;
}

/** The Sears Tower, more or less: bundled tubes stepping down, two antennas. */
function sears(g: CanvasRenderingContext2D, x: number, base: number, scale = 1) {
  const s = (n: number) => Math.round(n * scale);
  g.fillStyle = C.far;
  g.fillRect(x, base - s(70), s(18), s(70));
  g.fillRect(x + s(3), base - s(88), s(12), s(18));
  g.fillRect(x + s(6), base - s(100), s(7), s(12));
  g.fillRect(x + s(7), base - s(118), 1, s(18));
  g.fillRect(x + s(11), base - s(114), 1, s(14));
  g.fillStyle = C.red;
  g.fillRect(x + s(7), base - s(118), 1, 1);
  g.fillRect(x + s(11), base - s(114), 1, 1);
}

/** The Hancock: a tapered black box with two antennas and X-bracing. */
function hancock(g: CanvasRenderingContext2D, x: number, base: number, scale = 1) {
  const s = (n: number) => Math.round(n * scale);
  g.fillStyle = C.far;
  for (let i = 0; i < s(92); i++) {
    const inset = Math.floor((i / s(92)) * s(4));
    g.fillRect(x + inset, base - i, s(16) - inset * 2, 1);
  }
  g.fillRect(x + s(4), base - s(108), 1, s(16));
  g.fillRect(x + s(11), base - s(108), 1, s(16));
  g.fillStyle = C.red;
  g.fillRect(x + s(4), base - s(108), 1, 1);
}

function skyline(theme: Theme, seed: number) {
  const r = rng(seed);
  const [sky, gs] = canvas();
  dither(gs, 0, 0, W, H, theme === 'yards' ? '#08060a' : C.sky0, theme === 'yards' ? '#4a1518' : C.sky3, 7);
  // stars, faint
  for (let i = 0; i < 40; i++) {
    gs.fillStyle = r() < 0.2 ? C.warm : '#6b6890';
    gs.globalAlpha = 0.4 + r() * 0.5;
    gs.fillRect(Math.floor(r() * W), Math.floor(r() * 70), 1, 1);
  }
  gs.globalAlpha = 1;
  // a moon behind the haze
  gs.fillStyle = '#cfc6b0';
  gs.globalAlpha = 0.85;
  gs.beginPath();
  gs.arc(254, 34, 9, 0, Math.PI * 2);
  gs.fill();
  gs.fillStyle = C.sky1;
  gs.beginPath();
  gs.arc(258, 31, 9, 0, Math.PI * 2);
  gs.fill();
  gs.globalAlpha = 1;

  const [far, gf] = canvas();
  const base = theme === 'river' ? 118 : 128;
  for (let x = -4; x < W; ) {
    const w = 8 + Math.floor(r() * 16);
    const h = 18 + Math.floor(r() * 44);
    gf.fillStyle = C.far;
    gf.fillRect(x, base - h, w, h);
    if (r() < 0.25) gf.fillRect(x + 2, base - h - 4, w - 4, 4);
    windows(gf, r, x, base - h, w, h, 0.22, [C.farLit, C.amber, C.farLit]);
    x += w + Math.floor(r() * 3);
  }
  sears(gf, 148, base, 1);
  hancock(gf, 210, base, 0.9);
  windows(gf, r, 148, base - 70, 18, 70, 0.3, [C.farLit, C.amber]);

  const [mid, gm] = canvas();
  const mbase = theme === 'river' ? 124 : 146;
  for (let x = -6; x < W; ) {
    const w = 14 + Math.floor(r() * 22);
    const h = 26 + Math.floor(r() * 40);
    gm.fillStyle = C.mid;
    gm.fillRect(x, mbase - h, w, h);
    // water towers on the old ones
    if (r() < 0.3) {
      gm.fillRect(x + 4, mbase - h - 7, 6, 5);
      gm.fillRect(x + 5, mbase - h - 9, 4, 2);
      gm.fillRect(x + 4, mbase - h - 2, 1, 2);
      gm.fillRect(x + 9, mbase - h - 2, 1, 2);
    }
    windows(gm, r, x, mbase - h, w, h, 0.32);
    x += w + 1 + Math.floor(r() * 4);
  }
  // a neon sign or two
  const signs = theme === 'river' ? [] : [
    [32, mbase - 40, 'HOTEL'],
    [244, mbase - 34, 'LIQUORS'],
  ];
  for (const [x, y, text] of signs as [number, number, string][]) {
    gm.fillStyle = C.redDim;
    gm.fillRect(x - 1, y - 1, text.length * 4 + 1, 7);
    pixelText(gm, text, x, y, C.red);
  }
  return { sky, far, mid, base, mbase };
}

/** A 3×5 pixel font, enough for signs. */
const FONT: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['110', '101', '101', '101', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '110', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  Y: ['101', '101', '010', '010', '010'],
  '2': ['110', '001', '010', '100', '111'],
  '4': ['101', '101', '111', '001', '001'],
  ' ': ['000', '000', '000', '000', '000'],
};
export function pixelText(g: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string) {
  g.fillStyle = colour;
  for (let i = 0; i < text.length; i++) {
    const glyph = FONT[text[i]] ?? FONT[' '];
    glyph.forEach((row, ry) => {
      for (let rx = 0; rx < 3; rx++) if (row[rx] === '1') g.fillRect(x + i * 4 + rx, y + ry, 1, 1);
    });
  }
}

function street(theme: Theme, seed: number, mbase: number) {
  const r = rng(seed * 7 + 3);
  const [near, g] = canvas();
  if (theme === 'river') {
    // the river, running backwards, with the city upside down in it
    dither(g, 0, 124, W, H - 124, C.water, '#04050a', 4);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = r() < 0.5 ? C.amber : C.warm;
      g.globalAlpha = 0.2 + r() * 0.35;
      g.fillRect(Math.floor(r() * W), 126 + Math.floor(r() * 50), 1 + Math.floor(r() * 3), 1);
    }
    g.globalAlpha = 1;
    // a bridge
    g.fillStyle = C.steel;
    g.fillRect(0, 120, W, 4);
    for (let x = 0; x < W; x += 12) g.fillRect(x, 112, 2, 8);
    g.fillRect(0, 111, W, 2);
    return near;
  }
  if (theme === 'yards') {
    g.fillStyle = '#07060a';
    g.fillRect(0, 140, W, 40);
    // the stockyards gate: limestone arch, a bull's head over it
    g.fillStyle = '#2a2523';
    g.fillRect(118, 96, 84, 50);
    g.fillStyle = '#07060a';
    g.beginPath();
    g.moveTo(138, 146);
    g.lineTo(138, 118);
    g.quadraticCurveTo(160, 98, 182, 118);
    g.lineTo(182, 146);
    g.fill();
    g.fillStyle = '#3a3330';
    g.fillRect(114, 90, 92, 6);
    g.fillRect(152, 80, 16, 10);
    g.fillStyle = C.bone;
    g.fillRect(156, 83, 8, 5);
    g.fillRect(153, 82, 3, 2);
    g.fillRect(164, 82, 3, 2);
    g.fillStyle = C.red;
    g.fillRect(158, 85, 1, 1);
    g.fillRect(161, 85, 1, 1);
    // fences and pens
    g.fillStyle = '#16131a';
    for (let x = 0; x < W; x += 6) {
      if (x > 112 && x < 208) continue;
      g.fillRect(x, 132, 1, 14);
    }
    g.fillRect(0, 136, 112, 1);
    g.fillRect(208, 136, W - 208, 1);
    g.fillRect(0, 141, 112, 1);
    g.fillRect(208, 141, W - 208, 1);
    return near;
  }
  if (theme === 'under') {
    // Lower Wacker: concrete ceiling, columns, the street under the street
    g.fillStyle = '#0b0c0f';
    g.fillRect(0, 0, W, 34);
    for (let x = 0; x < W; x += 40) {
      g.fillStyle = '#101216';
      g.fillRect(x, 34, 10, 120);
      g.fillStyle = '#191c22';
      g.fillRect(x, 34, 2, 120);
    }
    g.fillStyle = '#08090c';
    g.fillRect(0, 150, W, 30);
    for (let x = 20; x < W; x += 40) {
      g.fillStyle = '#c9d46a';
      g.globalAlpha = 0.9;
      g.fillRect(x, 34, 6, 2);
      g.globalAlpha = 1;
    }
    return near;
  }
  // the El and the street
  const elY = 108;
  g.fillStyle = C.steel;
  g.fillRect(0, elY, W, 6);
  g.fillStyle = C.steelHi;
  g.fillRect(0, elY, W, 1);
  for (let x = 0; x < W; x += 26) {
    g.fillStyle = C.steel;
    g.fillRect(x, elY + 6, 3, H - elY - 6);
    // cross bracing
    for (let k = 0; k < 10; k++) g.fillRect(x + 3 + k * 2, elY + 7 + k * 2, 2, 1);
  }
  // street
  g.fillStyle = '#060608';
  g.fillRect(0, 160, W, 20);
  // snow banks
  g.fillStyle = '#9a98a8';
  for (let x = 0; x < W; x++) {
    const h = 2 + Math.floor(Math.sin(x * 0.13) * 1.5 + r() * 2);
    g.fillRect(x, 160 - h, 1, h);
  }
  // sodium streetlights
  for (let x = 30; x < W; x += 72) {
    g.fillStyle = '#0d0d12';
    g.fillRect(x, 124, 1, 36);
    g.fillRect(x, 124, 6, 1);
    g.fillStyle = C.sodium;
    g.fillRect(x + 5, 125, 2, 1);
  }
  void mbase;
  return near;
}

export interface Scene {
  layers: HTMLCanvasElement[];
  theme: Theme;
  lamps: [number, number][];
  elY: number | null;
  signs: [number, number, number][]; // x, y, width of neon to flicker
}

const cache = new Map<string, Scene>();

/** Indoors: a few rooms drawn the same way. */
function interior(theme: Theme, seed: number): HTMLCanvasElement[] {
  const r = rng(seed);
  const [back, g] = canvas();
  const [front, g2] = canvas();
  if (theme === 'office') {
    dither(g, 0, 0, W, H, '#0a0910', '#18121a', 5);
    // the window: LaSalle Street, the canyon, the Board of Trade at the end with Ceres on top
    g.fillStyle = '#05050a';
    g.fillRect(70, 16, 180, 110);
    dither(g, 72, 18, 176, 106, C.sky0, C.sky2, 5);
    g.fillStyle = C.far;
    g.fillRect(72, 40, 50, 84);
    g.fillRect(198, 36, 50, 88);
    windows(g, r, 72, 40, 50, 84, 0.3);
    windows(g, r, 198, 36, 50, 88, 0.3);
    g.fillStyle = '#14141f';
    g.fillRect(140, 52, 40, 72);
    g.fillRect(148, 40, 24, 12);
    g.fillRect(154, 30, 12, 10);
    windows(g, r, 140, 52, 40, 72, 0.25, [C.amber]);
    // Ceres, faceless, very small, very high
    g.fillStyle = '#9c967f';
    g.fillRect(159, 22, 2, 8);
    g.fillRect(158, 20, 4, 3);
    g.fillStyle = '#05050a';
    for (let x = 70; x <= 250; x += 45) g.fillRect(x, 16, 2, 110);
    g.fillRect(70, 70, 180, 2);
    // desk, lamp, phone
    g2.fillStyle = '#0c0a0b';
    g2.fillRect(0, 132, W, 48);
    g2.fillStyle = '#1b1416';
    g2.fillRect(0, 132, W, 2);
    g2.fillStyle = '#0a0a0c';
    g2.fillRect(210, 104, 3, 28);
    g2.fillRect(200, 100, 22, 6);
    g2.fillStyle = C.amber;
    g2.globalAlpha = 0.85;
    g2.fillRect(204, 106, 14, 1);
    g2.globalAlpha = 1;
    g2.fillStyle = '#141015';
    g2.fillRect(92, 122, 30, 10);
    g2.fillRect(96, 116, 22, 6);
    g2.fillStyle = C.red;
    g2.fillRect(106, 125, 2, 2);
    return [back, front];
  }
  if (theme === 'room') {
    dither(g, 0, 0, W, H, '#07070c', '#120f16', 4);
    g.fillStyle = '#0b0a10';
    g.fillRect(0, 130, W, 50);
    // the TV, on
    g2.fillStyle = '#0f0e12';
    g2.fillRect(120, 70, 80, 62);
    g2.fillStyle = '#5c7cc0';
    g2.globalAlpha = 0.9;
    g2.fillRect(126, 76, 60, 46);
    g2.globalAlpha = 1;
    for (let y = 76; y < 122; y += 2) {
      g2.fillStyle = '#3c5490';
      g2.fillRect(126, y, 60, 1);
    }
    g2.fillStyle = '#0f0e12';
    g2.fillRect(150, 62, 1, 8);
    g2.fillRect(166, 60, 1, 10);
    // grandma's chair
    g2.fillStyle = '#1d1416';
    g2.fillRect(40, 108, 46, 40);
    g2.fillRect(36, 96, 10, 52);
    g2.fillRect(80, 96, 10, 52);
    return [back, front];
  }
  if (theme === 'diner') {
    dither(g, 0, 0, W, H, '#0d0c10', '#1a1312', 4);
    // the window onto the street, the counter, stools, a red neon OPEN
    g.fillStyle = '#05050a';
    g.fillRect(20, 20, 280, 70);
    dither(g, 22, 22, 276, 66, C.sky0, '#2b1a20', 4);
    windows(g, r, 22, 40, 276, 48, 0.08);
    g2.fillStyle = '#1b1517';
    g2.fillRect(0, 118, W, 62);
    g2.fillStyle = '#c9c1ad';
    g2.fillRect(0, 116, W, 3);
    for (let x = 30; x < W; x += 50) {
      g2.fillStyle = '#251a1c';
      g2.fillRect(x, 128, 12, 3);
      g2.fillRect(x + 5, 131, 2, 22);
    }
    pixelText(g2, 'OPEN', 240, 30, C.red);
    pixelText(g2, '24 HOURS', 34, 30, C.red);
    return [back, front];
  }
  if (theme === 'botanica' || theme === 'church') {
    dither(g, 0, 0, W, H, '#0c0a0e', '#1c1214', 4);
    // shelves of seven-day candles
    for (let row = 0; row < 4; row++) {
      g.fillStyle = '#1e1618';
      g.fillRect(16, 30 + row * 28, 288, 2);
      for (let x = 20; x < 300; x += 9) {
        const c = r();
        g.fillStyle = c < 0.3 ? '#d8cdb0' : c < 0.55 ? '#7a1418' : c < 0.75 ? '#c6a24a' : '#3b4c7a';
        g.fillRect(x, 18 + row * 28, 5, 12);
        g.fillStyle = C.sodium;
        g.globalAlpha = 0.6 + r() * 0.4;
        g.fillRect(x + 2, 16 + row * 28, 1, 2);
        g.globalAlpha = 1;
      }
    }
    g2.fillStyle = '#120d0f';
    g2.fillRect(0, 140, W, 40);
    return [back, front];
  }
  return [back, front];
}

export function scene(theme: Theme, seed = 1): Scene {
  const key = `${theme}:${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let s: Scene;
  if (['office', 'room', 'diner', 'botanica', 'church'].includes(theme)) {
    s = { layers: interior(theme, seed), theme, lamps: [], elY: null, signs: [] };
  } else {
    const sk = skyline(theme, seed);
    const near = street(theme, seed, sk.mbase);
    s = {
      layers: [sk.sky, sk.far, sk.mid, near],
      theme,
      lamps: theme === 'loop' || theme === 'el' || theme === 'market' ? [30, 102, 174, 246, 318].map((x) => [x + 6, 125] as [number, number]) : [],
      elY: theme === 'loop' || theme === 'el' || theme === 'market' ? 108 : null,
      signs: theme === 'loop' || theme === 'el' || theme === 'market' ? [[32, sk.mbase - 40, 21], [244, sk.mbase - 34, 29]] : [],
    };
  }
  cache.set(key, s);
  return s;
}

/** Which scene a place on the map looks like. */
export function themeFor(place: string): Theme {
  const p = place.toLowerCase();
  if (p.includes('wacker')) return 'under';
  if (p.includes('river') || p.includes('union station') || p.includes('canal')) return 'river';
  if (p.includes('stock yards') || p.includes('yards') || p.includes('47th')) return 'yards';
  if (p.includes('roosevelt') || p.includes('/') || p.includes('chinatown')) return 'el';
  if (p.includes('maxwell') || p.includes('halsted') || p.includes('archer')) return 'market';
  return 'loop';
}
