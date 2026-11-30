// The city behind everything: dark pixel art, drawn at a low resolution and scaled up hard.
// Each scene is a few flat layers (sky, far skyline, near buildings, street) that drift at
// different rates with the pointer or the phone's tilt, plus a live layer for snow, the El,
// flickering neon and sodium light.

export type Theme = 'loop' | 'river' | 'under' | 'yards' | 'office' | 'room' | 'el' | 'market' | 'diner' | 'botanica' | 'church' | 'hotline' | 'street63' | 'post' | 'morgue' | 'cab' | 'boiler' | 'roof';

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
  const low = theme === 'street63' || theme === 'post';
  if (low) {
    // Englewood: bungalows and two-flats, and downtown seven miles north, very small
    for (let x = -4; x < W; ) {
      const w = 10 + Math.floor(r() * 14);
      const h = 6 + Math.floor(r() * 12);
      gf.fillStyle = C.far;
      gf.fillRect(x, base - h, w, h);
      if (r() < 0.5) {
        // a pitched roof
        for (let k = 0; k < Math.floor(w / 2); k++) gf.fillRect(x + k, base - h - Math.min(k, w - k), 1, 1);
      }
      windows(gf, r, x, base - h, w, h, 0.12, [C.amber, C.farLit]);
      x += w + 1 + Math.floor(r() * 4);
    }
    sears(gf, 262, base - 6, 0.42);
    hancock(gf, 236, base - 6, 0.36);
  } else {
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
  }

  const [mid, gm] = canvas();
  const mbase = theme === 'river' ? 124 : 146;
  for (let x = -6; x < W; ) {
    const w = 14 + Math.floor(r() * 22);
    const h = low ? 16 + Math.floor(r() * 16) : 26 + Math.floor(r() * 40);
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
  const signs = theme === 'river' ? [] : low ? STREET63_SIGNS(mbase) : [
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

/** 63rd Street's neon: the currency exchange, a liquor store, chicken, the beauty supply. */
const STREET63_SIGNS = (mbase: number): [number, number, string][] => [
  [14, mbase - 24, 'CURRENCY'],
  [118, mbase - 22, 'CHICKEN'],
  [206, mbase - 26, 'LIQUORS'],
  [272, mbase - 20, 'BEAUTY'],
];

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
  '1': ['010', '110', '010', '010', '111'],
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
  if (theme === 'post') {
    // the post office at 63rd and Wallace, 1938: limestone, flat roof, an eagle over the door,
    // on the lot where the doctor's hotel stood
    g.fillStyle = '#07060a';
    g.fillRect(0, 150, W, 30);
    g.fillStyle = '#26221f';
    g.fillRect(70, 98, 180, 54);
    g.fillStyle = '#332d29';
    g.fillRect(66, 94, 188, 6);
    for (let x = 84; x < 240; x += 26) {
      g.fillStyle = '#0d0b0c';
      g.fillRect(x, 110, 12, 22);
      g.fillStyle = C.amber;
      g.globalAlpha = 0.18 + r() * 0.3;
      g.fillRect(x + 1, 111, 10, 20);
      g.globalAlpha = 1;
    }
    // the door, and the eagle
    g.fillStyle = '#0a0809';
    g.fillRect(150, 122, 20, 30);
    g.fillStyle = C.bone;
    g.fillRect(155, 102, 10, 3);
    g.fillRect(151, 101, 4, 2);
    g.fillRect(165, 101, 4, 2);
    g.fillRect(159, 105, 2, 3);
    pixelText(g, 'POST OFFICE', 138, 140 - 26, C.bone);
    // the flagpole, and something red that isn't a flag
    g.fillStyle = '#0e0d12';
    g.fillRect(262, 70, 1, 82);
    g.fillStyle = C.red;
    g.fillRect(263, 71, 8, 5);
    // snow on the steps and the curb
    g.fillStyle = '#9a98a8';
    for (let x = 0; x < W; x++) {
      const h = 2 + Math.floor(Math.sin(x * 0.11) * 1.5 + r() * 2);
      g.fillRect(x, 150 - h, 1, h);
    }
    // a mail truck, early
    g.fillStyle = '#1c1c22';
    g.fillRect(14, 132, 34, 18);
    g.fillRect(48, 138, 10, 12);
    g.fillStyle = C.red;
    g.fillRect(16, 140, 30, 2);
    g.fillStyle = C.sodium;
    g.fillRect(56, 141, 2, 2);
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
  if (theme === 'morgue') {
    // the county morgue: tile, steel, one tube light that won't stop buzzing
    dither(g, 0, 0, W, H, '#0a0d0d', '#141a19', 5);
    for (let y = 8; y < 128; y += 8)
      for (let x = (y / 8) % 2 ? 0 : 6; x < W; x += 12) {
        g.fillStyle = '#1a2221';
        g.fillRect(x, y, 11, 7);
      }
    // the wall of drawers
    g.fillStyle = '#0b0e10';
    g.fillRect(40, 34, 240, 84);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 6; c++) {
        g.fillStyle = '#2a3236';
        g.fillRect(44 + c * 39, 38 + r * 27, 35, 23);
        g.fillStyle = '#4b565b';
        g.fillRect(58 + c * 39, 48 + r * 27, 8, 2);
      }
    // the tube light
    g.fillStyle = '#cfe7df';
    g.globalAlpha = 0.85;
    g.fillRect(120, 14, 80, 2);
    g.globalAlpha = 0.12;
    g.fillRect(90, 16, 140, 30);
    g.globalAlpha = 1;
    // a gurney with somebody under a sheet, and a toe tag
    g2.fillStyle = '#0c0f10';
    g2.fillRect(0, 140, W, 40);
    g2.fillStyle = '#3a4246';
    g2.fillRect(96, 118, 128, 4);
    g2.fillRect(102, 122, 2, 20);
    g2.fillRect(216, 122, 2, 20);
    g2.fillStyle = '#c9c9c0';
    g2.beginPath();
    g2.moveTo(100, 118);
    g2.quadraticCurveTo(120, 104, 150, 110);
    g2.quadraticCurveTo(185, 102, 220, 118);
    g2.fill();
    g2.fillStyle = C.red;
    g2.fillRect(222, 114, 3, 5);
    return [back, front];
  }
  if (theme === 'hotline') {
    dither(g, 0, 0, W, H, '#0a0810', '#170f1b', 5);
    // the storefront window onto Western Avenue: across the street, sodium light on the snow
    g.fillStyle = '#05050a';
    g.fillRect(16, 14, 288, 76);
    dither(g, 18, 16, 284, 72, C.sky0, '#2a1a26', 4);
    g.fillStyle = C.far;
    g.fillRect(18, 54, 284, 34);
    windows(g, r, 18, 54, 284, 34, 0.08, [C.sodium, C.amber]);
    g.fillStyle = '#9a98a8';
    g.fillRect(18, 86, 284, 2);
    g.fillStyle = '#05050a';
    for (let x = 16; x <= 304; x += 72) g.fillRect(x, 14, 2, 76);
    // the neon in the window, backwards from in here: ORION SEES ALL, one S dark since August
    const neon = '#c25bff';
    pixelText(g, 'ORION', 104, 46, neon);
    pixelText(g, 'S', 128, 46, '#3a2047');
    pixelText(g, 'EES ALL', 132, 46, neon);
    g.fillStyle = neon;
    g.globalAlpha = 0.12;
    g.fillRect(98, 40, 66, 17);
    g.globalAlpha = 1;
    // the booths: partitions, desks, phones, a light on every line
    g2.fillStyle = '#0d0b10';
    g2.fillRect(0, 120, W, 60);
    for (let x = 4; x < W; x += 64) {
      g2.fillStyle = '#17141c';
      g2.fillRect(x, 94, 3, 70);
      g2.fillStyle = '#211c27';
      g2.fillRect(x + 6, 114, 52, 4);
      g2.fillStyle = '#0a090c';
      g2.fillRect(x + 14, 108, 12, 6);
      g2.fillRect(x + 12, 105, 16, 3);
      g2.fillStyle = r() < 0.7 ? C.red : '#3a1012';
      g2.fillRect(x + 32, 110, 2, 2);
      g2.fillRect(x + 36, 110, 2, 2);
    }
    // the space heater
    g2.fillStyle = '#1a1214';
    g2.fillRect(250, 142, 22, 18);
    g2.fillStyle = C.sodium;
    g2.globalAlpha = 0.85;
    for (let y = 145; y < 158; y += 3) g2.fillRect(253, y, 16, 1);
    g2.globalAlpha = 1;
    return [back, front];
  }
  if (theme === 'cab') {
    // through the windshield: a wet street running away under the sodium lamps
    dither(g, 0, 0, W, H, C.sky0, '#2c1724', 6);
    const vx = 160;
    const vy = 88;
    g.fillStyle = '#0a0a11';
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(vx - 6, vy);
    g.lineTo(vx + 6, vy);
    g.lineTo(W, H);
    g.fill();
    // buildings on both sides, their roofs running down to the far end of the street
    for (const side of [-1, 1]) {
      for (let k = 0; k < 7; k++) {
        const x0 = side < 0 ? k * 22 : W - k * 22;
        const x1 = side < 0 ? x0 + 22 : x0 - 22;
        const near = 1 - k / 8;
        const top = vy - 70 * near - r() * 14 * near;
        const bot = vy + (H - vy) * near * 0.55;
        g.fillStyle = k % 2 ? C.mid : C.far;
        g.beginPath();
        g.moveTo(x0, top);
        g.lineTo(x1, top + 6 * (1 - near));
        g.lineTo(x1, bot);
        g.lineTo(x0, bot);
        g.fill();
        windows(g, r, Math.min(x0, x1), Math.round(top) + 2, 22, Math.round(bot - top) - 6, 0.18 * near, [C.amber, C.warm, C.farLit]);
      }
    }
    g.fillStyle = '#0a0a11';
    g.beginPath();
    g.moveTo(40, H);
    g.lineTo(vx - 6, vy);
    g.lineTo(vx + 6, vy);
    g.lineTo(W - 40, H);
    g.fill();
    // the lane line, and the lamps doubled in the wet
    g.fillStyle = '#c9b67a';
    for (let t = 0.08; t < 1; t += 0.13) {
      const y = vy + (H - vy) * t * t;
      g.fillRect(vx - 1, Math.round(y), Math.max(1, Math.round(3 * t)), Math.max(1, Math.round(6 * t)));
    }
    for (const side of [-1, 1])
      for (let t = 0.15; t < 1; t += 0.2) {
        const y = vy + (H - vy) * t * t * 0.7;
        const x = vx + side * (12 + 140 * t * t);
        const h = 4 + 40 * t * t;
        g.fillStyle = '#16141c';
        g.fillRect(Math.round(x), Math.round(y - h), 1, Math.round(h));
        g.fillStyle = C.sodium;
        g.fillRect(Math.round(x - side * 2), Math.round(y - h), 3, 1);
        g.globalAlpha = 0.18;
        g.fillRect(Math.round(x - side * 2), Math.round(y + 4), 3, Math.round(h * 0.8));
        g.globalAlpha = 1;
      }
    // a cab coming the other way, far off: two headlights
    g.fillStyle = C.warm;
    g.fillRect(vx + 8, vy + 6, 1, 1);
    g.fillRect(vx + 11, vy + 6, 1, 1);

    // the cab itself: pillars, the mirror, the dash, the wheel, the meter
    g2.fillStyle = '#07060a';
    g2.fillRect(0, 0, W, 9);
    g2.beginPath();
    g2.moveTo(0, 0);
    g2.lineTo(58, 0);
    g2.lineTo(30, 132);
    g2.lineTo(0, 132);
    g2.fill();
    g2.beginPath();
    g2.moveTo(W, 0);
    g2.lineTo(W - 58, 0);
    g2.lineTo(W - 30, 132);
    g2.lineTo(W, 132);
    g2.fill();
    // the inside edge of each pillar catches a little light
    g2.fillStyle = '#1c1720';
    for (let y = 0; y < 132; y++) {
      g2.fillRect(Math.round(58 - (28 * y) / 132), y, 1, 1);
      g2.fillRect(Math.round(W - 59 + (28 * y) / 132), y, 1, 1);
    }
    // a wiper parked across the bottom of the glass
    g2.strokeStyle = '#08070b';
    g2.lineWidth = 2;
    g2.beginPath();
    g2.moveTo(70, 126);
    g2.lineTo(150, 112);
    g2.stroke();
    // the mirror, and who's in it
    g2.fillStyle = '#0d0b10';
    g2.fillRect(158, 8, 4, 17);
    g2.fillRect(132, 24, 56, 15);
    g2.fillStyle = '#241d28';
    g2.fillRect(134, 26, 52, 11);
    g2.fillStyle = '#3a2f3c';
    g2.fillRect(134, 26, 52, 1);
    g2.fillStyle = C.red;
    g2.fillRect(145, 31, 2, 1);
    g2.fillRect(150, 31, 2, 1);
    g2.fillStyle = '#c9c1ad';
    g2.globalAlpha = 0.7;
    g2.fillRect(167, 30, 1, 1);
    g2.fillRect(171, 30, 1, 1);
    g2.fillRect(177, 32, 1, 1);
    g2.fillRect(180, 32, 1, 1);
    g2.globalAlpha = 1;
    // the dash
    g2.fillStyle = '#0c0a0d';
    g2.beginPath();
    g2.moveTo(0, 132);
    g2.quadraticCurveTo(160, 112, W, 132);
    g2.lineTo(W, H);
    g2.lineTo(0, H);
    g2.fill();
    g2.fillStyle = '#1d171b';
    g2.fillRect(0, 131, W, 1);
    // the medallion on the dash, and the radio's handset on its hook
    g2.fillStyle = '#6d6250';
    g2.fillRect(186, 128, 10, 6);
    g2.fillStyle = '#0c0a0d';
    g2.fillRect(189, 130, 4, 2);
    g2.fillStyle = '#18141a';
    g2.fillRect(118, 134, 8, 14);
    g2.fillRect(120, 148, 1, 10);
    // the meter: red numbers in a black window
    g2.fillStyle = '#040303';
    g2.fillRect(222, 120, 54, 22);
    g2.fillStyle = '#2a0c0a';
    g2.fillRect(224, 122, 50, 18);
    const digit: Record<string, string[]> = {
      '1': ['01', '01', '01', '01', '01'],
      '9': ['111', '101', '111', '001', '111'],
      '3': ['111', '001', '111', '001', '111'],
      '.': ['0', '0', '0', '0', '1'],
    };
    let dx = 230;
    for (const ch of '19.93') {
      const glyph = digit[ch];
      glyph.forEach((row, ry) =>
        [...row].forEach((on, rx) => {
          if (on !== '1') return;
          g2.fillStyle = '#ff4b3a';
          g2.fillRect(dx + rx * 2, 125 + ry * 2, 2, 2);
        }),
      );
      dx += glyph[0].length * 2 + 3;
    }
    g2.fillStyle = '#ff4b3a';
    g2.globalAlpha = 0.12;
    g2.fillRect(222, 116, 54, 30);
    g2.globalAlpha = 1;
    pixelText(g2, 'FARE', 226, 144, '#7a2a22');
    // the wheel
    g2.strokeStyle = '#141116';
    g2.lineWidth = 7;
    g2.beginPath();
    g2.ellipse(92, 176, 62, 34, 0, Math.PI, Math.PI * 2);
    g2.stroke();
    g2.strokeStyle = '#2a2328';
    g2.lineWidth = 1;
    g2.beginPath();
    g2.ellipse(92, 174, 61, 33, 0, Math.PI * 1.1, Math.PI * 1.6);
    g2.stroke();
    return [back, front];
  }
  if (theme === 'boiler') {
    // three floors under LaSalle Street: brick, pipe, two old boilers, and the coal bin nobody uses
    dither(g, 0, 0, W, H, '#0b0707', '#1b0f0b', 5);
    for (let y = 6; y < 150; y += 6)
      for (let x = (y / 6) % 2 ? 0 : 7; x < W; x += 14) {
        g.fillStyle = r() < 0.5 ? '#170d0b' : '#140b0a';
        g.fillRect(x, y, 13, 5);
      }
    // pipes along the ceiling, with flanges and drops
    for (const [y, t] of [
      [14, 6],
      [26, 4],
      [36, 3],
    ] as [number, number][]) {
      g.fillStyle = '#2b2321';
      g.fillRect(0, y, W, t);
      g.fillStyle = '#463936';
      g.fillRect(0, y, W, 1);
      for (let x = 18; x < W; x += 46) {
        g.fillStyle = '#3a2f2c';
        g.fillRect(x, y - 1, 3, t + 2);
      }
    }
    for (const [x, to] of [
      [36, 50],
      [158, 44],
      [262, 140],
    ] as [number, number][]) {
      g.fillStyle = '#2b2321';
      g.fillRect(x, 20, 4, to - 20);
    }
    // the two boilers, a firebox door in each, and a gauge on top
    for (const [cx, label, half] of [
      [38, 1, 44],
      [160, 2, 56],
    ] as [number, number, number][]) {
      const top = label === 2 ? 44 : 50;
      g.fillStyle = '#1f1715';
      g.fillRect(cx - half, top, half * 2, 142 - top);
      g.fillStyle = '#2c2220';
      g.fillRect(cx - half, top, half * 2, 3);
      for (let x = cx - half + 4; x < cx + half - 2; x += 8) {
        g.fillStyle = '#3d312d';
        g.fillRect(x, top + 6, 1, 1);
        g.fillRect(x, 136, 1, 1);
      }
      // the firebox: a door with a glowing grate
      const fy = label === 2 ? 80 : 92;
      g.fillStyle = '#0d0807';
      g.fillRect(cx - 17, fy, 34, 28);
      g.fillStyle = label === 2 ? '#c8521c' : '#a8441a';
      g.fillRect(cx - 13, fy + 4, 26, 20);
      g.fillStyle = label === 2 ? '#ffb347' : '#e0702a';
      g.fillRect(cx - 9, fy + 10, 18, 9);
      g.fillStyle = '#0d0807';
      for (let x = cx - 13; x < cx + 13; x += 4) g.fillRect(x, fy + 4, 1, 20);
      // the pressure gauge
      const gx = cx + half - 18;
      const gy = top + 14;
      g.fillStyle = '#c9c1ad';
      g.beginPath();
      g.arc(gx, gy, 7, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#0d0807';
      g.beginPath();
      g.arc(gx, gy, 5.5, Math.PI, Math.PI * 2);
      g.fill();
      g.fillStyle = '#c9c1ad';
      g.fillRect(gx - 5, gy, 11, 2);
      g.strokeStyle = C.red;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(gx, gy);
      g.lineTo(gx + (label === 2 ? 4 : -3), gy - 5);
      g.stroke();
      pixelText(g, label === 2 ? 'NO 2' : 'NO 1', cx - 7, fy - 9, '#7b6a55');
    }
    // the floor, and the coal bin
    g2.fillStyle = '#0c0807';
    g2.fillRect(0, 142, W, 38);
    g2.fillStyle = '#211613';
    g2.fillRect(0, 142, W, 1);
    g2.fillStyle = '#070505';
    for (let i = 0; i < 60; i++) {
      const x = 290 + Math.floor(r() * 34);
      const y = 132 + Math.floor(r() * 14);
      g2.fillRect(x, y, 2 + Math.floor(r() * 3), 2);
    }
    // a shovel against the bin
    g2.fillStyle = '#2a2220';
    g2.fillRect(284, 96, 2, 44);
    g2.fillRect(281, 138, 8, 6);
    return [back, front];
  }
  if (theme === 'roof') {
    // six hundred feet up: the sky, the city lights a long way down, and her
    dither(g, 0, 0, W, H, C.sky0, '#2a1830', 7);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = r() < 0.2 ? C.warm : '#7d79a0';
      g.globalAlpha = 0.35 + r() * 0.55;
      g.fillRect(Math.floor(r() * W), Math.floor(r() * 90), 1, 1);
    }
    g.globalAlpha = 1;
    // the tops of everything else, far below
    for (let x = -4; x < W; ) {
      const w = 8 + Math.floor(r() * 18);
      const h = 6 + Math.floor(r() * 22);
      g.fillStyle = C.far;
      g.fillRect(x, 150 - h, w, h + 30);
      windows(g, r, x, 150 - h, w, h, 0.3, [C.amber, C.farLit, C.warm]);
      x += w + Math.floor(r() * 3);
    }
    // the pyramid roof she stands on
    g.fillStyle = '#16131c';
    g.beginPath();
    g.moveTo(150, 132);
    g.lineTo(200, 104);
    g.lineTo(250, 132);
    g.fill();
    g.fillStyle = '#232030';
    g.fillRect(188, 98, 24, 8);
    // Ceres: robe, a sheaf in one arm, a bag in the other hand, and no face
    const SKIN = '#8e93a6';
    const SHADE = '#5d6274';
    g.fillStyle = SKIN;
    g.beginPath();
    g.moveTo(190, 98);
    g.lineTo(193, 40);
    g.lineTo(207, 40);
    g.lineTo(212, 98);
    g.fill();
    g.fillStyle = SHADE;
    for (let x = 194; x < 210; x += 4) g.fillRect(x, 50, 1, 46);
    g.fillStyle = SKIN;
    g.beginPath();
    g.ellipse(200, 33, 5, 7, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = SHADE;
    g.fillRect(196, 26, 8, 3);
    // the sheaf, held up against her shoulder
    g.fillStyle = SKIN;
    g.fillRect(186, 44, 6, 3);
    for (let k = 0; k < 6; k++) {
      g.fillRect(180 + k, 14 + (k % 3) * 2, 1, 32);
      g.fillStyle = '#b3b2a0';
      g.fillRect(179 + k, 12 + (k % 3) * 2, 3, 5);
      g.fillStyle = SKIN;
    }
    // the bag of corn, hanging from her other hand
    g.fillRect(208, 46, 7, 3);
    g.fillRect(212, 49, 2, 12);
    g.fillStyle = SHADE;
    g.fillRect(209, 60, 9, 10);
    // the parapet, and snow on it
    g2.fillStyle = '#100e14';
    g2.fillRect(0, 150, W, 30);
    for (let x = 0; x < W; x += 24) {
      g2.fillStyle = '#18151d';
      g2.fillRect(x, 150, 23, 3);
    }
    g2.fillStyle = '#d9d6e2';
    g2.globalAlpha = 0.6;
    for (let x = 0; x < W; x += 2) if (r() < 0.7) g2.fillRect(x, 149, 2, 1);
    g2.globalAlpha = 1;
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
  if (['office', 'room', 'diner', 'botanica', 'church', 'hotline', 'morgue', 'cab', 'boiler', 'roof'].includes(theme)) {
    // the boiler room's fireboxes flicker like lamps do
    const lamps: [number, number][] = theme === 'boiler' ? [[38, 104], [160, 93]] : [];
    s = { layers: interior(theme, seed), theme, lamps, elY: null, signs: [] };
  } else {
    const sk = skyline(theme, seed);
    const near = street(theme, seed, sk.mbase);
    s = {
      layers: [sk.sky, sk.far, sk.mid, near],
      theme,
      lamps: theme === 'loop' || theme === 'el' || theme === 'market' || theme === 'street63' ? [30, 102, 174, 246, 318].map((x) => [x + 6, 125] as [number, number]) : [],
      elY: theme === 'loop' || theme === 'el' || theme === 'market' || theme === 'street63' ? 108 : null,
      signs:
        theme === 'street63'
          ? STREET63_SIGNS(sk.mbase).map(([x, y, t]) => [x, y, t.length * 4 + 1] as [number, number, number])
          : theme === 'loop' || theme === 'el' || theme === 'market'
            ? [
                [32, sk.mbase - 40, 21],
                [244, sk.mbase - 34, 29],
              ]
            : [],
    };
  }
  cache.set(key, s);
  return s;
}

/** Which scene a place on the map looks like. */
export function themeFor(place: string): Theme {
  const p = place.toLowerCase();
  // Night 5: the Board of Trade
  if (p.includes('boiler') || p.includes('sub-basement') || p.includes('machine room')) return 'boiler';
  if (p.includes('the roof')) return 'roof';
  if (p.includes('freight tunnels') || p.includes('loading dock')) return 'under';
  if (p.includes('st. patrick')) return 'church';
  if (/lobby|security desk|supply room|trading floor|bond pit|wheat pit|visitors|floor$|superintendent|freight elevator|boardroom|dining room/.test(p)) return 'office';
  // Night 4: the night shift
  if (p.includes('south water') || p.includes('lower michigan')) return 'under';
  if (p.includes('cab company') || p.includes('lake street el') || p.includes('taylor street') || p.includes('halsted')) return 'el';
  if (p.includes('navy pier') || p.includes('grand avenue') || p.includes('s-curve') || p.includes('oak street') || p.includes('dock') || p.includes('clark street bridge')) return 'river';
  if (p.includes('lorelei') || p.includes('gold coast') || p.includes('rush street') || p.includes('division')) return 'loop';
  // Night 3: the Halvorsen case
  if (p.includes('morgue')) return 'morgue';
  if (p.includes('halvorsen') || p.includes('eleventh and state') || p.includes('squad room')) return 'office';
  if (p.includes('cathedral')) return 'church';
  if (p.includes('wells street') || p.includes('wolf point')) return 'river';
  if (p.includes(' el')) return 'el';
  // Night 2: Western Avenue to Wallace
  if (p.includes('orion')) return 'hotline';
  if (p.includes('wallace') || p.includes('post office')) return 'post';
  if (p.includes('63rd') || /western|hoyne|damen|wood street|marshfield|ashland|ogden|loomis|throop|racine|zodiac|morgan|peoria|union avenue|emerald|lowe|currency|englewood|sears/.test(p)) return 'street63';
  if (p.includes('wacker')) return 'under';
  if (p.includes('river') || p.includes('union station') || p.includes('canal')) return 'river';
  if (p.includes('stock yards') || p.includes('yards') || p.includes('47th')) return 'yards';
  if (p.includes('roosevelt') || p.includes('/') || p.includes('chinatown')) return 'el';
  if (p.includes('maxwell') || p.includes('halsted') || p.includes('archer')) return 'market';
  return 'loop';
}
