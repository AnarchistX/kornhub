// Pixel-art racehorses drawn in code. A gallop cycle is rendered once as an index map (which part
// each pixel belongs to), then recoloured per horse: coat, patterns, markings, socks and silks.
// Frames are tiny (72×52) and scaled up with nearest-neighbour, like the portraits.
import type { Look } from '../engine/types';

export const FW = 72;
export const FH = 52;
export const FRAMES = 12;
const GROUND = 48;

// part indices in the template (0 = empty)
const P = {
  coat: 1,
  shade: 2,
  light: 3,
  mane: 4,
  farLeg: 5,
  hoof: 7,
  eye: 8,
  face: 9,
  sockLF: 10,
  sockRF: 11,
  sockLH: 12,
  sockRH: 13,
  legNear: 14,
  silks: 20,
  sleeve: 21,
  cap: 22,
  pants: 23,
  boots: 24,
  skin: 25,
  cloth: 27,
  tack: 28,
  saddle: 29,
} as const;

type V = [number, number];

/** Two-bone IK: joint between `a` (root) and `h` (end), bending to `side` (+1 forward, -1 back). */
function ik(a: V, h: V, l1: number, l2: number, side: number): V {
  let dx = h[0] - a[0];
  let dy = h[1] - a[1];
  let d = Math.hypot(dx, dy);
  if (d > l1 + l2 - 0.01) {
    const k = (l1 + l2 - 0.01) / d;
    dx *= k;
    dy *= k;
    d = l1 + l2 - 0.01;
  }
  const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const ang = Math.atan2(dy, dx) - side * Math.acos(Math.max(-1, Math.min(1, cos)));
  return [a[0] + Math.cos(ang) * l1, a[1] + Math.sin(ang) * l1];
}

interface Part {
  idx: number;
  draw: (c: CanvasRenderingContext2D) => void;
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The parts of one frame of the gallop, back to front. */
function frameParts(p: number): Part[] {
  const TAU = Math.PI * 2;
  // body motion: rises in the suspension, rocks fore and aft
  const bob = Math.sin(TAU * (p - 0.15)) * 1.3;
  const pitch = Math.sin(TAU * (p + 0.1)) * 0.045;
  const cx = 34;
  const cy = 24 + bob;
  const rot = (x: number, y: number): V => {
    const dx = x - cx;
    const dy = y - 24;
    return [cx + dx * Math.cos(pitch) - dy * Math.sin(pitch), cy + dx * Math.sin(pitch) + dy * Math.cos(pitch)];
  };
  const parts: Part[] = [];
  const poly = (idx: number, pts: V[]) =>
    parts.push({
      idx,
      draw: (c) => {
        c.beginPath();
        pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.closePath();
        c.fill();
      },
    });
  const ellipse = (idx: number, x: number, y: number, rx: number, ry: number, a = 0) =>
    parts.push({
      idx,
      draw: (c) => {
        c.beginPath();
        c.ellipse(x, y, rx, ry, a, 0, TAU);
        c.fill();
      },
    });
  const limb = (idx: number, a: V, b: V, w0: number, w1: number) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    poly(idx, [
      [a[0] + nx * w0, a[1] + ny * w0],
      [b[0] + nx * w1, b[1] + ny * w1],
      [b[0] - nx * w1, b[1] - ny * w1],
      [a[0] - nx * w0, a[1] - ny * w0],
    ]);
    ellipse(idx, b[0], b[1], w1, w1);
  };

  // legs: hoof paths around each hip and shoulder; stance on the ground, swing with a lift
  const leg = (offset: number, root: V, front: boolean, near: boolean, sock: number) => {
    const ph = (((p - offset) % 1) + 1) % 1;
    const stance = 0.3;
    let hx: number;
    let hy: number;
    const reach = front ? 9 : 7;
    if (ph < stance) {
      hx = lerp(reach, -reach, ph / stance);
      hy = GROUND;
    } else {
      const s = (ph - stance) / (1 - stance);
      const e = s * s * (3 - 2 * s);
      hx = lerp(-reach - 2, reach + 1, e);
      hy = GROUND - Math.sin(Math.PI * Math.min(1, s * 1.15)) * (front ? 11 : 8);
    }
    const hoof: V = [root[0] + hx, Math.min(GROUND, hy)];
    const l1 = front ? 11 : 12;
    const l2 = front ? 12 : 12.5;
    const knee = ik(root, hoof, l1, l2, front ? 1 : -1);
    const base = near ? P.legNear : P.farLeg;
    limb(near ? P.coat : P.farLeg, root, knee, front ? 3 : 4.2, 2.1);
    limb(base, knee, hoof, 1.9, 1.5);
    // sock: the lower third of the cannon
    const sx = lerp(knee[0], hoof[0], 0.55);
    const sy = lerp(knee[1], hoof[1], 0.55);
    limb(near ? sock : P.farLeg, [sx, sy], hoof, 1.7, 1.5);
    ellipse(P.hoof, hoof[0] + (front ? 0.6 : 0.3), hoof[1] - 0.2, 1.7, 1.1);
  };

  const shoulder = rot(45, 27);
  const hip = rot(23, 26);
  // far legs behind the body
  // transverse gallop: hinds, then fores, then a long moment of flight
  leg(0.0, rot(25, 26), false, false, P.sockLH);
  leg(0.38, rot(47, 27), true, false, P.sockLF);

  // tail streaming behind
  const tw = Math.sin(TAU * (p + 0.3)) * 2.2;
  const croup = rot(16, 19);
  poly(P.mane, [croup, [croup[0] - 6, croup[1] + 1 + tw * 0.3], [croup[0] - 13, croup[1] + 6 + tw], [croup[0] - 15, croup[1] + 10 + tw], [croup[0] - 9, croup[1] + 7 + tw * 0.6], [croup[0] - 2, croup[1] + 5]]);

  // body: barrel, hindquarters, chest, with a darker belly and a lit topline
  ellipse(P.coat, ...rot(34, 24.5), 17, 8.2, pitch);
  ellipse(P.coat, ...rot(21, 22.5), 8.5, 8.2);
  ellipse(P.coat, ...rot(46, 23.5), 7.5, 7.8);
  ellipse(P.shade, ...rot(34, 30.5), 13, 2.6, pitch);
  ellipse(P.light, ...rot(31, 17.6), 11, 1.6, pitch);
  // neck and head: the head nods with the stride
  const nod = Math.sin(TAU * (p - 0.05)) * 0.09;
  const nb = rot(49, 22);
  const na = -0.95 + nod;
  const poll: V = [nb[0] + Math.cos(na) * 15, nb[1] + Math.sin(na) * 15];
  poly(P.coat, [rot(43, 17), [poll[0] - 2, poll[1] - 1], [poll[0] + 2.5, poll[1] + 2.5], rot(53, 26), rot(47, 28)]);
  poly(P.mane, [rot(43, 16.5), [poll[0] - 2.6, poll[1] - 1.6], [poll[0] - 1, poll[1] + 0.5], rot(44, 18.5)]);
  const ha = na + 1.35; // head angles down from the neck
  const muzzle: V = [poll[0] + Math.cos(ha) * 10.5, poll[1] + Math.sin(ha) * 10.5];
  poly(P.coat, [
    [poll[0] - 2.2, poll[1] - 0.5],
    [poll[0] + 2.6, poll[1] - 2],
    [muzzle[0] + 2.2, muzzle[1] - 1],
    [muzzle[0] + 1.5, muzzle[1] + 2],
    [muzzle[0] - 1.5, muzzle[1] + 1.6],
    [poll[0] + 0.5, poll[1] + 3.5],
  ]);
  // blaze / star region down the face
  poly(P.face, [
    [lerp(poll[0], muzzle[0], 0.2) + 1.2, lerp(poll[1], muzzle[1], 0.2) - 1.6],
    [muzzle[0] + 1.9, muzzle[1] - 0.6],
    [muzzle[0] + 1.2, muzzle[1] + 0.4],
    [lerp(poll[0], muzzle[0], 0.2) + 0.2, lerp(poll[1], muzzle[1], 0.2) - 0.4],
  ]);
  ellipse(P.coat, poll[0] - 1.2, poll[1] - 2.6, 1.1, 2.2, -0.3); // ear
  ellipse(P.eye, lerp(poll[0], muzzle[0], 0.28), lerp(poll[1], muzzle[1], 0.28) - 0.4, 0.9, 0.9);
  // bridle and reins
  limb(P.tack, [lerp(poll[0], muzzle[0], 0.75), lerp(poll[1], muzzle[1], 0.75)], [poll[0] + 0.4, poll[1] - 0.6], 0.45, 0.45);

  // saddle cloth and saddle
  poly(P.cloth, [rot(31, 19), rot(42, 19), rot(41, 27), rot(32, 27)]);
  poly(P.saddle, [rot(32, 18), rot(41, 18), rot(41, 20), rot(32, 20)]);

  // near legs over the body
  leg(0.1, hip, false, true, P.sockRH);
  leg(0.48, shoulder, true, true, P.sockRF);

  // the jockey: crouched over the withers, pushing with the stride
  const pump = Math.sin(TAU * (p - 0.1)) * 1.2;
  const jb = 0.6 * Math.sin(TAU * (p + 0.25));
  const seat: V = [36, 12.5 + bob * 0.5 + jb];
  const shoulders: V = [47.5, 8.5 + bob * 0.4 + jb];
  // knee tucked high on the withers, short boot down to the iron just behind it
  const knee: V = rot(43.5, 16.5);
  const foot: V = rot(41.2, 21);
  limb(P.pants, seat, knee, 2.4, 1.9); // thigh
  limb(P.boots, knee, foot, 1.5, 1.3);
  poly(P.silks, [
    [seat[0] - 1.5, seat[1] - 2.6],
    [shoulders[0] + 1, shoulders[1] - 2.4],
    [shoulders[0] + 1.5, shoulders[1] + 2.4],
    [seat[0] + 0.5, seat[1] + 2.4],
  ]);
  // arm to the reins
  const hands: V = [lerp(poll[0], 49, 0.5) + 2 + pump, lerp(poll[1], 22, 0.55) + 2];
  const elbow: V = [shoulders[0] + 3.5 + pump * 0.5, shoulders[1] + 4.5];
  limb(P.sleeve, shoulders, elbow, 1.7, 1.5);
  limb(P.sleeve, elbow, hands, 1.5, 1.2);
  ellipse(P.skin, hands[0], hands[1], 1.1, 1.1);
  // head: face and helmet with cap
  ellipse(P.skin, shoulders[0] + 3, shoulders[1] - 1.2, 2.2, 2.2);
  ellipse(P.cap, shoulders[0] + 2.4, shoulders[1] - 2.6, 2.9, 2.2);
  poly(P.cap, [
    [shoulders[0] + 4.5, shoulders[1] - 2.8],
    [shoulders[0] + 7, shoulders[1] - 2.2],
    [shoulders[0] + 4.5, shoulders[1] - 1.6],
  ]); // peak
  return parts;
}

// ---------------------------------------------------------------- template: index maps

let template: Uint8Array[] | null = null;

/** Render each frame part by part, keeping a pixel only where a part covers more than half of it. */
export function getTemplate(): Uint8Array[] {
  if (template) return template;
  const cv = document.createElement('canvas');
  cv.width = FW;
  cv.height = FH;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  template = [];
  for (let f = 0; f < FRAMES; f++) {
    const map = new Uint8Array(FW * FH);
    for (const part of frameParts(f / FRAMES)) {
      c.clearRect(0, 0, FW, FH);
      c.fillStyle = '#fff';
      part.draw(c);
      const d = c.getImageData(0, 0, FW, FH).data;
      for (let i = 0; i < FW * FH; i++) if (d[i * 4 + 3] >= 120) map[i] = part.idx;
    }
    template.push(map);
  }
  return template;
}

// ---------------------------------------------------------------- recolouring

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const shadeRgb = (c: [number, number, number], k: number): [number, number, number] => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];

/** Cheap deterministic noise for patterns. */
const noise = (x: number, y: number, s: number) => {
  const v = Math.sin(x * 12.9898 + y * 78.233 + s * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
function smoothNoise(x: number, y: number, s: number, scale: number) {
  const fx = x / scale;
  const fy = y / scale;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const a = noise(ix, iy, s);
  const b = noise(ix + 1, iy, s);
  const c = noise(ix, iy + 1, s);
  const d = noise(ix + 1, iy + 1, s);
  const u = tx * tx * (3 - 2 * tx);
  const v = ty * ty * (3 - 2 * ty);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

export const SADDLECLOTH: [string, string][] = [
  ['#d6262b', '#ffffff'], // 1 red
  ['#f4f4f0', '#111111'], // 2 white
  ['#1f4fb8', '#ffffff'], // 3 blue
  ['#f5d73a', '#111111'], // 4 yellow
  ['#1d8a4b', '#ffffff'], // 5 green
  ['#141414', '#f5d73a'], // 6 black
  ['#f08a1c', '#111111'], // 7 orange
  ['#f39bc4', '#111111'], // 8 pink
  ['#2ec7c9', '#111111'], // 9 turquoise
  ['#6b2fa3', '#ffffff'], // 10 purple
  ['#9aa0a6', '#d6262b'], // 11 grey
  ['#9fd534', '#111111'], // 12 lime
  ['#7a4a26', '#ffffff'], // 13 brown
  ['#8c1d3c', '#f5d73a'], // 14 maroon
];

/** The animation strip for one horse: FRAMES frames side by side, FW×FH each, outlined. */
export function paintHorse(look: Look, saddle: number, seed: number): HTMLCanvasElement {
  const frames = getTemplate();
  const cv = document.createElement('canvas');
  cv.width = FW * FRAMES;
  cv.height = FH;
  const c = cv.getContext('2d')!;
  const img = c.createImageData(FW * FRAMES, FH);
  const coat = hex(look.coat);
  const shade = hex(look.shade);
  const light = shadeRgb(coat, 1.18);
  const mane = hex(look.mane);
  const pointsC = hex(look.points);
  const far = shadeRgb(shade, 0.78);
  const pat = hex(look.patternColor);
  const white: [number, number, number] = [236, 232, 224];
  const silks = hex(look.silks);
  const trim = hex(look.trim);
  const cap = hex(look.cap);
  const [clothBg] = SADDLECLOTH[(saddle - 1) % SADDLECLOTH.length];
  const cloth = hex(clothBg);
  const sockFor: Record<number, boolean> = {
    [P.sockLF]: !!(look.socks & 1),
    [P.sockRF]: !!(look.socks & 2),
    [P.sockLH]: !!(look.socks & 4),
    [P.sockRH]: !!(look.socks & 8),
  };
  const silksAt = (x: number, y: number, sleeve: boolean): [number, number, number] => {
    switch (look.silksPattern) {
      case 'hoops':
        return Math.floor(y / 2) % 2 ? trim : silks;
      case 'stripes':
        return Math.floor(x / 2) % 2 ? trim : silks;
      case 'sash':
        return Math.abs(((x + y) % 12) - 6) < 2 && !sleeve ? trim : silks;
      case 'diamonds':
        return (Math.floor((x + y) / 3) + Math.floor((x - y + 60) / 3)) % 2 ? trim : silks;
      case 'chevrons':
        return Math.floor((y + Math.abs((x % 8) - 4)) / 2) % 2 ? trim : silks;
      case 'quarters':
        return (x % 12 < 6) !== (y % 10 < 5) ? trim : silks;
      case 'spots':
        return x % 4 === 1 && y % 4 === 1 ? trim : silks;
      case 'sleeves':
        return sleeve ? trim : silks;
      case 'braces':
        return !sleeve && (x % 8 === 2 || x % 8 === 3) ? trim : silks;
      default:
        return silks;
    }
  };
  for (let f = 0; f < FRAMES; f++) {
    const map = frames[f];
    for (let y = 0; y < FH; y++) {
      for (let x = 0; x < FW; x++) {
        const idx = map[y * FW + x];
        if (!idx) continue;
        let col: [number, number, number];
        // coat patterns are fixed to the horse, not the frame: use body-relative coordinates
        const bx = x;
        const by = y;
        switch (idx) {
          case P.coat:
          case P.shade:
          case P.light: {
            col = idx === P.shade ? shade : idx === P.light ? light : coat;
            if (look.pattern === 'pinto' && smoothNoise(bx, by, seed, 7) > 0.55) col = idx === P.shade ? shadeRgb(pat, 0.82) : pat;
            else if (look.pattern === 'dapple' && smoothNoise(bx, by, seed, 2.2) > 0.62 && by < 30) col = shadeRgb(pat, 1.0);
            else if (look.pattern === 'roan' && noise(bx, by, seed) > 0.62) col = pat;
            else if (look.pattern === 'appaloosa' && bx < 30 && by < 30 && smoothNoise(bx, by, seed, 9) > 0.3) col = noise(bx, by, seed + 1) > 0.82 ? shade : pat;
            break;
          }
          case P.mane:
            col = mane;
            break;
          case P.legNear:
            col = pointsC;
            break;
          case P.farLeg:
            col = far;
            break;
          case P.sockLF:
          case P.sockRF:
          case P.sockLH:
          case P.sockRH:
            col = sockFor[idx] ? white : pointsC;
            break;
          case P.hoof:
            col = [52, 44, 40];
            break;
          case P.eye:
            col = [20, 14, 14];
            break;
          case P.face:
            col = look.face === 'blaze' || (look.face === 'stripe' && x % 2 === 0) ? white : look.face === 'star' && y < 18 ? white : coat;
            if (look.pattern === 'pinto' && look.face === 'none') col = coat;
            break;
          case P.silks:
            col = silksAt(x, y, false);
            break;
          case P.sleeve:
            col = silksAt(x, y, true);
            break;
          case P.cap:
            col = cap;
            break;
          case P.pants:
            col = [236, 234, 228];
            break;
          case P.boots:
            col = [28, 24, 26];
            break;
          case P.skin:
            col = [214, 168, 138];
            break;
          case P.cloth:
            col = cloth;
            break;
          case P.tack:
            col = [40, 28, 24];
            break;
          case P.saddle:
            col = [58, 38, 30];
            break;
          default:
            col = coat;
        }
        const o = (y * FW * FRAMES + f * FW + x) * 4;
        img.data[o] = col[0];
        img.data[o + 1] = col[1];
        img.data[o + 2] = col[2];
        img.data[o + 3] = 255;
      }
    }
  }
  // a one-pixel dark outline around the silhouette
  const W = FW * FRAMES;
  const src = new Uint8ClampedArray(img.data);
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      if (src[o + 3]) continue;
      let edge = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= FH) continue;
        if (Math.floor(nx / FW) !== Math.floor(x / FW)) continue;
        if (src[(ny * W + nx) * 4 + 3]) edge = true;
      }
      if (edge) {
        img.data[o] = 22;
        img.data[o + 1] = 16;
        img.data[o + 2] = 20;
        img.data[o + 3] = 235;
      }
    }
  }
  c.putImageData(img, 0, 0);
  return cv;
}
