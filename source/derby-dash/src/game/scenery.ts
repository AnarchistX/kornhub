// Venue scenery for the broadcast: sky, distant landscape, the stands and buildings around the
// oval, the track surface, rails and the infield. Each venue has its own light and character.
import type { Weather } from '../engine/types';

export type RGB = [number, number, number];
const hex = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgb = (c: RGB, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
export const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

export interface Scene {
  sky: [RGB, RGB, RGB]; // top, middle, horizon
  sun: { x: number; y: number; r: number; color: RGB; glow: number } | null;
  moon?: boolean;
  stars?: boolean;
  clouds: { color: RGB; alpha: number; count: number };
  far: RGB[]; // landscape layers, back to front
  farKind: 'hills' | 'mountains' | 'mesas' | 'downs' | 'city' | 'grand';
  trees: RGB; // tree silhouettes
  treeKind: 'round' | 'pine' | 'cactus' | 'hedge' | 'palm' | 'poplar';
  stand: { wall: RGB; roof: RGB; trim: RGB; glass: RGB; style: 'classic' | 'lodge' | 'adobe' | 'stone' | 'modern' | 'grand' };
  crowd: RGB[];
  dirt: [RGB, RGB, RGB]; // base, dark (far), light marks
  turf: [RGB, RGB, RGB];
  rail: RGB;
  infield: [RGB, RGB]; // grass near, grass far
  flowers: RGB[];
  light: number; // overall brightness of horses (night < 1)
  shadow: { dx: number; alpha: number; len: number };
  night?: boolean;
  floodlights?: boolean;
  sea?: RGB;
  lake?: RGB; // an infield lake with fountains
}

export const SCENES: Record<string, Scene> = {
  bellwater: {
    sky: [hex('#3f8ee0'), hex('#7cb8ec'), hex('#d6ebf7')],
    sun: { x: 0.78, y: 0.12, r: 0.045, color: hex('#fff6d6'), glow: 0.5 },
    clouds: { color: hex('#ffffff'), alpha: 0.85, count: 6 },
    far: [hex('#9fbfd0'), hex('#7da48c'), hex('#5f8f62')],
    farKind: 'hills',
    trees: hex('#2f6a3a'),
    treeKind: 'round',
    stand: { wall: hex('#f2efe6'), roof: hex('#2e7d4f'), trim: hex('#c9c3b2'), glass: hex('#7fa7bf'), style: 'classic' },
    crowd: [hex('#e74c3c'), hex('#f1c40f'), hex('#3498db'), hex('#ffffff'), hex('#2ecc71'), hex('#e67e22'), hex('#9b59b6'), hex('#ecf0f1')],
    dirt: [hex('#b98a5c'), hex('#9a6e46'), hex('#d1a87a')],
    turf: [hex('#4f9a45'), hex('#3f8338'), hex('#62ab55')],
    rail: hex('#f7f7f2'),
    infield: [hex('#58a04a'), hex('#6db35a')],
    flowers: [hex('#ff5e7a'), hex('#ffd23f'), hex('#ffffff')],
    lake: hex('#3f86b8'),
    light: 1,
    shadow: { dx: 0.25, alpha: 0.35, len: 1 },
  },
  sable: {
    sky: [hex('#6f8fb3'), hex('#b8c7d6'), hex('#f3dcc0')],
    sun: { x: 0.18, y: 0.3, r: 0.06, color: hex('#ffe7b8'), glow: 0.7 },
    clouds: { color: hex('#e9eef3'), alpha: 0.55, count: 4 },
    far: [hex('#8ea0b6'), hex('#6e8399'), hex('#4f6475')],
    farKind: 'mountains',
    trees: hex('#1f3b2c'),
    treeKind: 'pine',
    stand: { wall: hex('#8a6243'), roof: hex('#3e2d22'), trim: hex('#c9a27a'), glass: hex('#e8c98e'), style: 'lodge' },
    crowd: [hex('#c0392b'), hex('#2c3e50'), hex('#f39c12'), hex('#27ae60'), hex('#bdc3c7'), hex('#8e44ad')],
    dirt: [hex('#a67a50'), hex('#86603e'), hex('#c49a6e')],
    turf: [hex('#4a8a4c'), hex('#3b7440'), hex('#5c9b5a')],
    rail: hex('#f2f0ea'),
    infield: [hex('#4c8a48'), hex('#629c55')],
    flowers: [hex('#b7a8ff'), hex('#fff5d6')],
    light: 0.95,
    shadow: { dx: 0.9, alpha: 0.28, len: 1.6 },
  },
  copper: {
    sky: [hex('#3a2a5c'), hex('#e07a4f'), hex('#ffd28f')],
    sun: { x: 0.72, y: 0.36, r: 0.1, color: hex('#ffcf6b'), glow: 0.9 },
    clouds: { color: hex('#ffb38a'), alpha: 0.5, count: 3 },
    far: [hex('#c4643c'), hex('#a24a2c'), hex('#7c3620')],
    farKind: 'mesas',
    trees: hex('#2c3f24'),
    treeKind: 'cactus',
    stand: { wall: hex('#e0b183'), roof: hex('#b4542f'), trim: hex('#f4dcc0'), glass: hex('#7a4a34'), style: 'adobe' },
    crowd: [hex('#e74c3c'), hex('#f1c40f'), hex('#1abc9c'), hex('#ffffff'), hex('#e67e22'), hex('#34495e')],
    dirt: [hex('#c98a52'), hex('#a76c3c'), hex('#e0a670')],
    turf: [hex('#6c9a45'), hex('#5a833a'), hex('#7fab52')],
    rail: hex('#fbf2e4'),
    infield: [hex('#8f9a52'), hex('#a8ad62')],
    flowers: [hex('#ff8a3d'), hex('#ffe066')],
    light: 1,
    shadow: { dx: -1.6, alpha: 0.4, len: 2.4 },
  },
  kingsmere: {
    sky: [hex('#7b8791'), hex('#a5b0b6'), hex('#d3d9da')],
    sun: null,
    clouds: { color: hex('#c3cacd'), alpha: 0.7, count: 9 },
    far: [hex('#8fa392'), hex('#6f8c66'), hex('#57744d')],
    farKind: 'downs',
    trees: hex('#33502e'),
    treeKind: 'hedge',
    stand: { wall: hex('#9a978c'), roof: hex('#4e5459'), trim: hex('#c7c2b4'), glass: hex('#5f6a70'), style: 'stone' },
    crowd: [hex('#2c3e50'), hex('#7f8c8d'), hex('#c0392b'), hex('#16a085'), hex('#ecf0f1'), hex('#8e6e53')],
    dirt: [hex('#9c7a58'), hex('#7f6247'), hex('#b8977a')],
    turf: [hex('#4f8f45'), hex('#40793a'), hex('#5f9f52')],
    rail: hex('#f4f4f0'),
    infield: [hex('#4a8541'), hex('#5c954f')],
    flowers: [hex('#f2f2f2'), hex('#d4a5d9')],
    light: 0.9,
    shadow: { dx: 0, alpha: 0.18, len: 0.8 },
  },
  harbor: {
    sky: [hex('#070c1f'), hex('#13203f'), hex('#2c3c63')],
    sun: null,
    moon: true,
    stars: true,
    clouds: { color: hex('#31406a'), alpha: 0.45, count: 3 },
    far: [hex('#1c2747'), hex('#151d36'), hex('#0f1529')],
    farKind: 'city',
    trees: hex('#0e1422'),
    treeKind: 'palm',
    stand: { wall: hex('#d9dde8'), roof: hex('#20283f'), trim: hex('#5ad1ff'), glass: hex('#ffe9a8'), style: 'modern' },
    crowd: [hex('#ff4d6d'), hex('#ffd166'), hex('#4cc9f0'), hex('#ffffff'), hex('#b5179e'), hex('#06d6a0')],
    dirt: [hex('#9c7656'), hex('#6e523c'), hex('#b88f6c')],
    turf: [hex('#3f8a45'), hex('#2f6e37'), hex('#4f9a52')],
    rail: hex('#ffffff'),
    infield: [hex('#2c5a35'), hex('#386a40')],
    flowers: [hex('#ff4d6d'), hex('#4cc9f0')],
    light: 0.92,
    shadow: { dx: 0, alpha: 0.42, len: 0.6 },
    night: true,
    floodlights: true,
    sea: hex('#0d1a33'),
  },
  crown: {
    sky: [hex('#2a1f4f'), hex('#a04a6a'), hex('#f6a25c')],
    sun: { x: 0.12, y: 0.42, r: 0.07, color: hex('#ffb35c'), glow: 0.8 },
    clouds: { color: hex('#f08c7a'), alpha: 0.55, count: 5 },
    far: [hex('#6a4a7a'), hex('#4f3a66'), hex('#3a2c52')],
    farKind: 'grand',
    trees: hex('#22213a'),
    treeKind: 'poplar',
    stand: { wall: hex('#f3ead8'), roof: hex('#7a2a35'), trim: hex('#e0b44a'), glass: hex('#ffd98a'), style: 'grand' },
    crowd: [hex('#ff4d6d'), hex('#ffd166'), hex('#ffffff'), hex('#f78c6b'), hex('#c77dff'), hex('#48cae4'), hex('#e0b44a')],
    dirt: [hex('#b78656'), hex('#956841'), hex('#d0a273')],
    turf: [hex('#4d8f48'), hex('#3d783b'), hex('#5f9f56')],
    rail: hex('#fffaf0'),
    infield: [hex('#4f8f45'), hex('#62a055')],
    flowers: [hex('#ff3d6e'), hex('#ffd23f'), hex('#ffffff'), hex('#e0b44a')],
    light: 0.97,
    shadow: { dx: 1.4, alpha: 0.32, len: 2 },
    floodlights: true,
  },
};

export const sceneOf = (venue: string) => SCENES[venue] ?? SCENES.bellwater;

// ---------------------------------------------------------------- helpers

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A silhouette band, parallaxed by `par` of the camera's metres. */
function ridge(c: CanvasRenderingContext2D, W: number, H: number, cam: number, par: number, base: number, amp: number, freq: number, seed: number, color: RGB, kind: 'smooth' | 'jagged' | 'flat' = 'smooth') {
  c.fillStyle = rgb(color);
  c.beginPath();
  c.moveTo(0, H);
  const step = Math.max(3, W / 160);
  for (let px = 0; px <= W + step; px += step) {
    const u = (px / Math.min(W, H * 1.1)) * 30 + cam * par;
    let y: number;
    if (kind === 'jagged') y = Math.abs(Math.sin(u * freq + seed)) * 0.6 + Math.abs(Math.sin(u * freq * 2.7 + seed * 2)) * 0.3 + Math.sin(u * freq * 7 + seed) * 0.1;
    else if (kind === 'flat') {
      const k = Math.sin(u * freq + seed);
      y = k > 0.2 ? 0.95 : k > 0 ? 0.95 * (k / 0.2) : 0.05 + 0.1 * Math.abs(Math.sin(u * 3));
    } else y = 0.55 + Math.sin(u * freq + seed) * 0.3 + Math.sin(u * freq * 2.3 + seed * 1.7) * 0.15;
    c.lineTo(px, base - y * amp);
  }
  c.lineTo(W + step, H);
  c.closePath();
  c.fill();
}

// ---------------------------------------------------------------- sky and distance

export function drawSky(c: CanvasRenderingContext2D, W: number, H: number, horizon: number, s: Scene, t: number, weather: Weather) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, rgb(s.sky[0]));
  g.addColorStop(0.6, rgb(s.sky[1]));
  g.addColorStop(1, rgb(s.sky[2]));
  c.fillStyle = g;
  c.fillRect(0, 0, W, horizon + 2);
  if (s.stars) {
    for (let i = 0; i < 70; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
      c.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * tw * hash(i * 3)})`;
      c.fillRect(hash(i) * W, hash(i * 7) * horizon * 0.7, 1.5, 1.5);
    }
  }
  if (s.moon) {
    const mx = W * 0.8;
    const my = horizon * 0.22;
    const mr = Math.min(W, H) * 0.035;
    const gl = c.createRadialGradient(mx, my, 0, mx, my, mr * 5);
    gl.addColorStop(0, 'rgba(220,230,255,0.35)');
    gl.addColorStop(1, 'rgba(220,230,255,0)');
    c.fillStyle = gl;
    c.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    c.fillStyle = '#eef2ff';
    c.beginPath();
    c.arc(mx, my, mr, 0, Math.PI * 2);
    c.fill();
  }
  if (s.sun && weather !== 'rain' && weather !== 'fog') {
    const sx = W * s.sun.x;
    const sy = horizon * s.sun.y * 2.2;
    const r = Math.min(W, H) * s.sun.r;
    const gl = c.createRadialGradient(sx, sy, 0, sx, sy, r * 6);
    gl.addColorStop(0, rgb(s.sun.color, s.sun.glow));
    gl.addColorStop(1, rgb(s.sun.color, 0));
    c.fillStyle = gl;
    c.fillRect(sx - r * 6, sy - r * 6, r * 12, r * 12);
    c.fillStyle = rgb(s.sun.color);
    c.beginPath();
    c.arc(sx, sy, r, 0, Math.PI * 2);
    c.fill();
  }
  // clouds drift slowly
  const wideK = W / Math.min(W, H * 1.1);
  const n = Math.round((weather === 'rain' || weather === 'cloudy' ? s.clouds.count + 5 : s.clouds.count) * wideK);
  for (let i = 0; i < n; i++) {
    const cx = ((hash(i * 5) * 1.4 * W + t * (4 + hash(i) * 6)) % (W * 1.4)) - W * 0.2;
    const cy = horizon * (0.12 + hash(i * 9) * 0.5);
    const cw = Math.min(W, H * 1.1) * (0.12 + hash(i * 13) * 0.18);
    c.fillStyle = rgb(weather === 'rain' ? mix(s.clouds.color, [90, 98, 108], 0.5) : s.clouds.color, s.clouds.alpha * (weather === 'rain' ? 1 : 0.85));
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.ellipse(cx + (k - 1.5) * cw * 0.28, cy - Math.sin(k * 1.7) * cw * 0.06, cw * 0.24, cw * 0.11, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
}

export function drawFar(c: CanvasRenderingContext2D, W: number, H: number, horizon: number, s: Scene, cam: number, t: number) {
  const [a, b, d] = s.far;
  switch (s.farKind) {
    case 'mountains':
      ridge(c, W, H, cam, 0.004, horizon - H * 0.02, H * 0.28, 0.35, 1, a, 'jagged');
      ridge(c, W, H, cam, 0.008, horizon + H * 0.0, H * 0.18, 0.5, 4, b, 'jagged');
      ridge(c, W, H, cam, 0.014, horizon + H * 0.02, H * 0.09, 0.8, 7, d);
      break;
    case 'mesas':
      ridge(c, W, H, cam, 0.004, horizon - H * 0.01, H * 0.16, 0.22, 2, a, 'flat');
      ridge(c, W, H, cam, 0.009, horizon + H * 0.01, H * 0.1, 0.35, 5, b, 'flat');
      ridge(c, W, H, cam, 0.016, horizon + H * 0.025, H * 0.04, 0.9, 9, d);
      break;
    case 'downs':
      ridge(c, W, H, cam, 0.005, horizon, H * 0.1, 0.25, 3, a);
      ridge(c, W, H, cam, 0.01, horizon + H * 0.015, H * 0.08, 0.4, 6, b);
      ridge(c, W, H, cam, 0.016, horizon + H * 0.03, H * 0.05, 0.7, 9, d);
      break;
    case 'city': {
      // skyline across the water, windows lit
      if (s.sea) {
        c.fillStyle = rgb(s.sea);
        c.fillRect(0, horizon - H * 0.01, W, H * 0.06);
      }
      const off = (cam * 0.01 * W) / 30;
      for (let i = -2; i < 40; i++) {
        const x = ((i * W) / 28 - (off % ((W / 28) * 40)) + W * 2) % (W * 1.3) - W * 0.15;
        const bh = H * (0.05 + hash(i * 3) * 0.13);
        const bw = W / 30 + hash(i) * W * 0.02;
        c.fillStyle = rgb(mix(a, b, hash(i * 2)));
        c.fillRect(x, horizon - bh - H * 0.01, bw, bh);
        for (let wy = horizon - bh; wy < horizon - H * 0.02; wy += 4) {
          for (let wx = x + 2; wx < x + bw - 2; wx += 4) {
            if (hash(wx * 0.37 + wy * 0.91 + i) > 0.7) {
              c.fillStyle = `rgba(255,220,140,${0.55 + 0.3 * Math.sin(t + wx)})`;
              c.fillRect(wx, wy, 1.5, 1.5);
            }
          }
        }
      }
      // lighthouse
      const lx = W * 0.88;
      c.fillStyle = '#e8e8e8';
      c.fillRect(lx, horizon - H * 0.1, W * 0.012, H * 0.09);
      const beam = (Math.sin(t * 0.8) + 1) / 2;
      const gl = c.createRadialGradient(lx, horizon - H * 0.1, 0, lx, horizon - H * 0.1, W * 0.25);
      gl.addColorStop(0, `rgba(255,245,200,${0.25 + 0.35 * beam})`);
      gl.addColorStop(1, 'rgba(255,245,200,0)');
      c.fillStyle = gl;
      c.beginPath();
      c.moveTo(lx, horizon - H * 0.1);
      c.arc(lx, horizon - H * 0.1, W * 0.25, Math.PI + beam * 0.8, Math.PI + beam * 0.8 + 0.25);
      c.fill();
      break;
    }
    case 'grand':
      ridge(c, W, H, cam, 0.005, horizon, H * 0.09, 0.3, 2, a);
      ridge(c, W, H, cam, 0.01, horizon + H * 0.015, H * 0.06, 0.5, 5, b);
      break;
    default:
      ridge(c, W, H, cam, 0.005, horizon, H * 0.12, 0.3, 1, a);
      ridge(c, W, H, cam, 0.01, horizon + H * 0.015, H * 0.08, 0.45, 4, b);
      ridge(c, W, H, cam, 0.018, horizon + H * 0.03, H * 0.05, 0.8, 8, d);
  }
}

// ---------------------------------------------------------------- stands, buildings, trees (along the oval)

export interface MidCtx {
  c: CanvasRenderingContext2D;
  W: number;
  H: number;
  base: number; // ground line of the background (just beyond the far rail)
  scale: number; // device pixels per metre at this depth
  camU: number; // the camera's position around the oval, metres
  C: number; // oval circumference
  standFrom: number; // u range of the grandstand (relative to the wire, may be negative)
  standTo: number;
  excite: number; // 0..1 crowd on its feet
  t: number;
  /** Draw the grandstand from a pre-rendered picture (fast, for the broadcast). */
  cached?: boolean;
}

interface StandPicture {
  frames: HTMLCanvasElement[]; // calm, then two of the crowd on its feet
  w: number;
  h: number;
  pad: number;
  base: number;
  S0: number;
}

const standPictures = new WeakMap<Scene, Map<number, StandPicture>>();

/** The grandstand rendered once at a fixed scale, in three crowd moods. */
function standPicture(s: Scene, lenM: number): StandPicture {
  let byLen = standPictures.get(s);
  if (!byLen) standPictures.set(s, (byLen = new Map()));
  const key = Math.round(lenM);
  const have = byLen.get(key);
  if (have) return have;
  const S0 = 11;
  const pad = S0 * 8;
  const w = Math.ceil(lenM * S0 + pad * 2);
  const h = Math.ceil(S0 * 36);
  const base = h - 2;
  const make = (excite: number, t: number) => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d')!;
    drawStand({ c, W: w, H: h, base, scale: S0, camU: 0, C: 1, standFrom: 0, standTo: lenM, excite, t }, s, pad, pad + lenM * S0);
    return cv;
  };
  const pic = { frames: [make(0, 0), make(1, 0.21), make(1, 0.6)], w, h, pad, base, S0 };
  byLen.set(key, pic);
  return pic;
}

/** Map an oval position to screen x at the background's parallax, or null if not near. */
function sx(m: MidCtx, u: number): number {
  let d = u - m.camU;
  d = ((d % m.C) + m.C * 1.5) % m.C - m.C / 2;
  return m.W * 0.5 + d * m.scale;
}

export function drawMid(m: MidCtx, s: Scene) {
  const { c, W, base, scale } = m;
  // trees all the way round, behind everything
  for (let k = 0; k < Math.ceil(m.C / 9); k++) {
    const u = k * 9 + hash(k) * 5;
    const x = sx(m, u);
    if (x < -60 || x > W + 60) continue;
    const h = scale * (6 + hash(k * 3) * 6);
    c.fillStyle = rgb(mix(s.trees, s.far[s.far.length - 1], 0.25 * hash(k * 7)));
    switch (s.treeKind) {
      case 'pine':
        c.beginPath();
        c.moveTo(x - h * 0.28, base);
        c.lineTo(x, base - h * 1.4);
        c.lineTo(x + h * 0.28, base);
        c.fill();
        break;
      case 'cactus':
        if (hash(k * 11) > 0.55) {
          c.fillRect(x - h * 0.06, base - h, h * 0.12, h);
          c.fillRect(x - h * 0.3, base - h * 0.6, h * 0.08, h * 0.32);
          c.fillRect(x - h * 0.3, base - h * 0.36, h * 0.3, h * 0.07);
          c.fillRect(x + h * 0.22, base - h * 0.75, h * 0.08, h * 0.35);
          c.fillRect(x + h * 0.06, base - h * 0.47, h * 0.24, h * 0.07);
        }
        break;
      case 'hedge':
        c.beginPath();
        c.ellipse(x, base - h * 0.18, h * 0.9, h * 0.28, 0, 0, Math.PI * 2);
        c.fill();
        break;
      case 'palm':
        c.fillRect(x - 1, base - h * 1.3, 2.5, h * 1.3);
        for (let f = 0; f < 5; f++) {
          c.beginPath();
          c.ellipse(x + Math.cos(f * 1.3) * h * 0.25, base - h * 1.3, h * 0.32, h * 0.07, f * 1.3, 0, Math.PI * 2);
          c.fill();
        }
        break;
      case 'poplar':
        c.beginPath();
        c.ellipse(x, base - h * 0.9, h * 0.18, h * 0.9, 0, 0, Math.PI * 2);
        c.fill();
        break;
      default:
        c.beginPath();
        c.arc(x, base - h * 0.75, h * 0.45, 0, Math.PI * 2);
        c.arc(x + h * 0.3, base - h * 0.6, h * 0.35, 0, Math.PI * 2);
        c.fill();
        c.fillRect(x - 1, base - h * 0.4, 2.5, h * 0.4);
    }
  }
  // the grandstand along the home straight, crowd in it
  const a = sx(m, m.standFrom);
  const b = sx(m, m.standTo);
  if (b > -50 && a < W + 50 && b > a) {
    if (!m.cached) drawStand(m, s, a, b);
    else {
      const pic = standPicture(s, m.standTo - m.standFrom);
      const k = scale / pic.S0;
      const dx = a - pic.pad * k;
      const dy = base - pic.base * k;
      const s0 = Math.max(0, -dx / k);
      const s1 = Math.min(pic.w, (W - dx) / k);
      if (s1 > s0) {
        const smooth = c.imageSmoothingEnabled;
        c.imageSmoothingEnabled = true;
        const f = m.excite > 0.35 ? 1 + (Math.floor(m.t * 5.5) % 2) : 0;
        c.drawImage(pic.frames[f], s0, 0, s1 - s0, pic.h, dx + s0 * k, dy, (s1 - s0) * k, pic.h * k);
        c.imageSmoothingEnabled = smooth;
      }
    }
  }
  // floodlight towers
  if (s.floodlights) {
    for (let k = 0; k < Math.ceil(m.C / 120); k++) {
      const x = sx(m, k * 120 + 30);
      if (x < -40 || x > W + 40) continue;
      const top = base - scale * 30;
      c.fillStyle = '#2a2f3c';
      c.fillRect(x - 1.5, top, 3, base - top);
      c.fillStyle = '#fffbe6';
      c.fillRect(x - scale * 1.8, top - scale * 1.2, scale * 3.6, scale * 1.2);
      const gl = c.createRadialGradient(x, top, 0, x, top, scale * 16);
      gl.addColorStop(0, s.night ? 'rgba(255,250,220,0.55)' : 'rgba(255,250,220,0.25)');
      gl.addColorStop(1, 'rgba(255,250,220,0)');
      c.fillStyle = gl;
      c.fillRect(x - scale * 16, top - scale * 16, scale * 32, scale * 32);
    }
  }
}

function drawStand(m: MidCtx, s: Scene, a: number, b: number) {
  const { c, W, base, scale, t, excite } = m;
  const st = s.stand;
  const h = scale * (st.style === 'grand' ? 24 : st.style === 'lodge' ? 13 : 18);
  const top = base - h;
  const L = Math.max(a, -scale * 4);
  const R = Math.min(b, W + scale * 4);
  const apron = h * 0.17; // the standing crowd along the rail
  const seatTop = top + h * 0.22;
  const seatBot = base - apron;
  // the building, and the seating bowl in the shade of the roof
  c.fillStyle = rgb(st.wall);
  c.fillRect(L, top + h * 0.08, R - L, h * 0.92);
  const shade = mix(st.wall, s.night ? [6, 8, 20] : [28, 30, 42], 0.62);
  c.fillStyle = rgb(shade);
  c.fillRect(Math.max(L, a + scale), seatTop, Math.min(R, b - scale) - Math.max(L, a + scale), seatBot - seatTop);
  // spectators: one seat each, in rows; colours fall into shadow toward the back
  const pitch = Math.max(1.6, scale * 0.55);
  const rows = Math.max(4, Math.floor((seatBot - seatTop) / (pitch * 1.45)));
  const rowH = (seatBot - seatTop) / rows;
  const j0 = Math.max(0, Math.floor((L - a) / pitch));
  const j1 = Math.min(Math.floor((b - a) / pitch), Math.ceil((R - a) / pitch));
  const nc = s.crowd.length;
  for (let r = 0; r < rows; r++) {
    const y = seatTop + r * rowH + rowH * 0.25;
    const dim = 0.62 - 0.42 * (r / (rows - 1 || 1));
    const off = (r % 2) * pitch * 0.5;
    // this row's colours, worked out once: shirts by colour, then faces
    const shirts = s.crowd.map((col) => rgb(mix(col, shade, dim)));
    const face = rgb(mix([226, 186, 150], shade, dim + 0.1));
    const bw = pitch * 0.78;
    const bh = rowH * 0.62;
    const hw = pitch * 0.5;
    const hh = rowH * 0.3;
    const jumpK = excite > 0.25 ? (excite - 0.2) * rowH * 0.5 : 0;
    const heads: number[] = [];
    for (let ci = 0; ci < nc; ci++) {
      c.fillStyle = shirts[ci];
      for (let j = j0; j < j1; j++) {
        const k = hash(j * 0.731 + r * 17.17);
        if (k < 0.1 || Math.floor(k * 977) % nc !== ci) continue; // empty seat, or another colour
        const x = a + scale + j * pitch + off;
        if (x > b - scale * 1.5) break;
        const jump = jumpK ? Math.max(0, Math.sin(t * 8 + k * 40)) * jumpK : 0;
        c.fillRect(x, y - jump, bw, bh);
        heads.push(x + pitch * 0.14, y - jump - hh);
      }
    }
    c.fillStyle = face;
    for (let q = 0; q < heads.length; q += 2) c.fillRect(heads[q], heads[q + 1], hw, hh);
    // a walkway every few rows
    if (r % 4 === 3) {
      c.fillStyle = rgb(mix(st.trim, shade, 0.35));
      c.fillRect(Math.max(L, a + scale), y + rowH * 0.68, Math.min(R, b - scale) - Math.max(L, a + scale), Math.max(1, rowH * 0.18));
    }
  }
  // the roof: a deep overhang with a dark underside, on slim columns
  c.fillStyle = rgb(mix(st.roof, [0, 0, 0], 0.45));
  c.fillRect(L, top + h * 0.15, R - L, h * 0.07);
  c.fillStyle = rgb(st.roof);
  if (st.style === 'adobe' || st.style === 'stone') c.fillRect(Math.max(L, a - scale), top, Math.min(R, b + scale) - Math.max(L, a - scale), h * 0.16);
  else {
    c.beginPath();
    c.moveTo(a - scale * 2, top + h * 0.16);
    c.lineTo(a + scale * 1.5, top);
    c.lineTo(b - scale * 1.5, top);
    c.lineTo(b + scale * 2, top + h * 0.16);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.fillRect(Math.max(L, a + scale * 1.5), top, Math.min(R, b - scale * 1.5) - Math.max(L, a + scale * 1.5), Math.max(1, h * 0.02));
  }
  c.fillStyle = rgb(mix(st.trim, shade, 0.3));
  for (let k = 0; a + k * scale * 9 < b; k++) {
    const x = a + scale * 4 + k * scale * 9;
    if (x < L - 4 || x > R + 4) continue;
    c.fillRect(x, top + h * 0.2, Math.max(1, scale * 0.3), seatBot - top - h * 0.2);
  }
  // the apron: people on their feet along the rail, in full light
  c.fillStyle = rgb(mix(st.trim, [120, 120, 120], 0.3));
  c.fillRect(L, base - apron, R - L, apron);
  const ap = Math.max(1.6, scale * 0.6);
  const k0 = Math.max(0, Math.floor((L - a) / ap));
  const k1 = Math.ceil((R - a) / ap);
  for (let row = 0; row < 2; row++) {
    const shirts = s.crowd.map((col) => rgb(mix(col, [0, 0, 0], row ? 0.25 : 0.08)));
    const heads: number[] = [];
    for (let ci = 0; ci < nc; ci++) {
      c.fillStyle = shirts[ci];
      for (let j = k0; j < k1; j++) {
        const k = hash(j * 1.37 + row * 91.1 + 5);
        if (k < (row ? 0.35 : 0.2) || Math.floor(k * 613) % nc !== ci) continue;
        const x = a + j * ap + row * ap * 0.5;
        const ph = apron * (row ? 0.55 : 0.7) * (0.85 + 0.3 * hash(j * 3.1 + row));
        const yb = base - (row ? apron * 0.35 : 0);
        const jump = excite > 0.25 ? Math.max(0, Math.sin(t * 9 + k * 30)) * (excite - 0.2) * ph * 0.25 : 0;
        c.fillRect(x, yb - ph - jump, ap * 0.8, ph * 0.72);
        heads.push(x + ap * 0.15, yb - ph - jump - ph * 0.26, ph * 0.26);
      }
    }
    c.fillStyle = rgb(mix([226, 186, 150], [0, 0, 0], row ? 0.25 : 0.05));
    for (let q = 0; q < heads.length; q += 3) c.fillRect(heads[q], heads[q + 1], ap * 0.5, heads[q + 2]);
  }
  // a centrepiece over the middle of the stand
  const mid = (a + b) / 2;
  if (mid > -scale * 12 && mid < W + scale * 12) {
    if (st.style === 'grand') {
      c.fillStyle = rgb(st.trim);
      c.beginPath();
      c.arc(mid, top - scale * 2, scale * 5, Math.PI, 0);
      c.fill();
      for (let k = -2; k <= 2; k++) {
        c.beginPath();
        c.moveTo(mid + k * scale * 2.2 - scale, top - scale * 6.5);
        c.lineTo(mid + k * scale * 2.2, top - scale * 9.5 - (k === 0 ? scale * 2 : 0));
        c.lineTo(mid + k * scale * 2.2 + scale, top - scale * 6.5);
        c.fill();
      }
    } else if (st.style === 'classic') {
      c.fillStyle = rgb(st.wall);
      c.fillRect(mid - scale * 4, top - scale * 4, scale * 8, scale * 4);
      c.fillStyle = rgb(mix(st.wall, [0, 0, 0], 0.25));
      for (let k = -1; k <= 1; k++) c.fillRect(mid + k * scale * 2.4 - scale * 0.5, top - scale * 3, scale, scale * 1.6);
      c.fillStyle = rgb(st.roof);
      c.beginPath();
      c.moveTo(mid - scale * 5, top - scale * 4);
      c.lineTo(mid, top - scale * 7);
      c.lineTo(mid + scale * 5, top - scale * 4);
      c.fill();
    }
  }
  // flags along the roof
  for (let k = 0; a + scale * 4 + k * scale * 14 < b; k++) {
    const x = a + scale * 4 + k * scale * 14;
    if (x < -scale * 3 || x > W + scale * 3) continue;
    c.fillStyle = '#ddd';
    c.fillRect(x, top - scale * 4, Math.max(1, scale * 0.15), scale * 4);
    c.fillStyle = rgb(s.crowd[k % s.crowd.length]);
    const wv = Math.sin(t * 6 + k) * scale * 0.4;
    c.beginPath();
    c.moveTo(x + 1, top - scale * 4);
    c.lineTo(x + scale * 2.2, top - scale * 3.5 + wv);
    c.lineTo(x + 1, top - scale * 2.8);
    c.fill();
  }
  // windows glow at night
  if (s.night || st.style === 'modern') {
    c.fillStyle = rgb(st.glass, 0.8);
    for (let k = 0; a + scale * 2 + k * scale * 3 < b - scale * 2; k++) {
      const x = a + scale * 2 + k * scale * 3;
      if (x < -scale * 2 || x > W) continue;
      c.fillRect(x, top + h * 0.09, scale * 1.6, h * 0.05);
    }
  }
}

// ---------------------------------------------------------------- weather overlays

export function drawWeather(c: CanvasRenderingContext2D, W: number, H: number, weather: Weather, t: number, scene: Scene) {
  if (weather === 'rain') {
    c.strokeStyle = scene.night ? 'rgba(200,215,255,0.35)' : 'rgba(220,230,240,0.45)';
    c.lineWidth = Math.max(1, W / 500);
    c.beginPath();
    for (let i = 0; i < 140; i++) {
      const x = (hash(i) * W * 1.2 + t * 260) % (W * 1.2) - W * 0.1;
      const y = (hash(i * 3) * H + t * 900 * (0.8 + hash(i * 5) * 0.4)) % H;
      c.moveTo(x, y);
      c.lineTo(x - W * 0.01, y + H * 0.035);
    }
    c.stroke();
    c.fillStyle = 'rgba(40,50,60,0.12)';
    c.fillRect(0, 0, W, H);
  } else if (weather === 'fog') {
    for (let k = 0; k < 3; k++) {
      const g = c.createLinearGradient(0, H * (0.25 + k * 0.12), 0, H * (0.55 + k * 0.12));
      g.addColorStop(0, 'rgba(235,238,242,0)');
      g.addColorStop(0.5, `rgba(235,238,242,${0.22 - k * 0.05})`);
      g.addColorStop(1, 'rgba(235,238,242,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
  }
}
