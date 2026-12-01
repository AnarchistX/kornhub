// The glass cutter: turns a picture (or a rose window's rings) into convex panes, and gives them strength and
// special panes from the window's difficulty.
import { centroid, inset, tidy, voronoi, type V } from './geom';
import { PALE, PALETTE, PICTURES } from './pictures';
import { CHAPELS, WINDOWS_PER_CHAPEL, chapelDef, cycleOf, difficulty, rollHp, type Difficulty } from './chapels';
import { Rng, hashString } from './rng';

export const FIELD_W = 360;
export const COLS = 11;
export const MARGIN = 8;
export const CELL = (FIELD_W - 2 * MARGIN) / COLS;
export const TOP = 6;
/** Lead between panes: each pane is inset by this much. */
const LEAD = 0.9;

export type PaneKind = 'glass' | 'seed' | 'sun' | 'prism' | 'bell';

export interface PaneSpec {
  pts: V[];
  key: string;
  hex: string;
  hp: number;
  kind: PaneKind;
  bg: boolean;
  /** 0 at the bottom of the window, 1 at the top: picks the pane's note. */
  tone: number;
}

export interface WindowSpec {
  key: string;
  chapel: number;
  index: number;
  name: string;
  picture: string;
  rose: boolean;
  panes: PaneSpec[];
  /** How far the glass slides each volley, in field units. */
  creep: number;
  diff: Difficulty;
}

/** A hue turn for the second time around the chapels and after, so the glass looks new. */
function hueShift(hex: string, deg: number): string {
  if (!deg) return hex;
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) / 255;
  let g = ((n >> 8) & 255) / 255;
  let b = (n & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  let h = 0;
  const l = (mx + mn) / 2;
  const d = mx - mn;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  h = (h + deg + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

interface Cut {
  pts: V[];
  key: string;
  gx: number;
  gy: number;
}

/** One pane per pixel: Voronoi cells around a jittered grid, relaxed once so they look hand-cut. */
function cutPicture(rows: string[], rng: Rng): Cut[] {
  const R = rows.length;
  const seeds: V[] = [];
  const keys: string[] = [];
  const at: [number, number][] = [];
  for (let j = 0; j < R; j++)
    for (let i = 0; i < COLS; i++) {
      seeds.push({ x: MARGIN + (i + 0.5 + rng.range(-0.3, 0.3)) * CELL, y: TOP + (j + 0.5 + rng.range(-0.3, 0.3)) * CELL });
      keys.push(rows[j][i] ?? '.');
      at.push([i, j]);
    }
  const nb = at.map(([i, j]) => {
    const out: number[] = [];
    for (let dj = -2; dj <= 2; dj++)
      for (let di = -2; di <= 2; di++) {
        if (!di && !dj) continue;
        const ii = i + di;
        const jj = j + dj;
        if (ii >= 0 && ii < COLS && jj >= 0 && jj < R) out.push(jj * COLS + ii);
      }
    return out;
  });
  const x0 = MARGIN;
  const y0 = TOP;
  const x1 = MARGIN + COLS * CELL;
  const y1 = TOP + R * CELL;
  let cells = voronoi(seeds, nb, x0, y0, x1, y1);
  const relaxed = seeds.map((s, k) => {
    if (cells[k].length < 3) return s;
    const c = centroid(cells[k]);
    return { x: s.x + (c.x - s.x) * 0.6, y: s.y + (c.y - s.y) * 0.6 };
  });
  cells = voronoi(relaxed, nb, x0, y0, x1, y1);
  const out: Cut[] = [];
  cells.forEach((cell, k) => {
    if (keys[k] === '.' || cell.length < 3) return;
    const pts = tidy(inset(cell, LEAD));
    if (pts.length >= 3) out.push({ pts, key: keys[k], gx: at[k][0], gy: at[k][1] });
  });
  return out;
}

/** Rose window geometry: a hexagon in the middle and rings of 6, 12, 18 and 24 pieces around it. */
export const ROSE_RADII = [24, 56, 90, 126, 163];

function cutRose(cx: number, cy: number): (Cut & { ring: number; s: number })[] {
  const out: (Cut & { ring: number; s: number })[] = [];
  const at = (r: number, a: number): V => ({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  const hex: V[] = [];
  for (let k = 0; k < 6; k++) hex.push(at(ROSE_RADII[0], -Math.PI / 2 + (k * Math.PI) / 3));
  out.push({ pts: tidy(inset(hex, LEAD)), key: '', gx: 0, gy: 0, ring: 0, s: 0 });
  for (let ring = 1; ring < ROSE_RADII.length; ring++) {
    const n = 6 * ring;
    const step = (Math.PI * 2) / n;
    const off = -Math.PI / 2 + (ring % 2 ? 0 : step / 2);
    const rin = ROSE_RADII[ring - 1] + (ring === 1 ? 0 : 3);
    const rout = ROSE_RADII[ring];
    for (let s = 0; s < n; s++) {
      const a0 = off + s * step;
      const a1 = a0 + step;
      const pts = tidy(inset([at(rin, a0), at(rout, a0), at(rout, a1), at(rin, a1)], LEAD));
      if (pts.length >= 3) out.push({ pts, key: '', gx: 0, gy: 0, ring, s });
    }
  }
  return out;
}

export function windowKey(chapel: number, index: number): string {
  return `${chapel}-${index}`;
}

export function windowName(chapel: number, index: number): string {
  if (index >= WINDOWS_PER_CHAPEL - 1) return 'The Rose Window';
  return PICTURES[chapelDef(chapel).pictures[index]].name;
}

export function buildWindow(chapel: number, index: number): WindowSpec {
  const def = chapelDef(chapel);
  const cycle = cycleOf(chapel);
  const shift = cycle === 0 ? 0 : (cycle * 47) % 360;
  const rng = new Rng(hashString(`shatter:${chapel}:${index}`));
  const diff = difficulty(chapel, index);
  const rose = index >= WINDOWS_PER_CHAPEL - 1;
  const panes: PaneSpec[] = [];
  const color = (k: string) => hueShift(PALETTE[k] ?? '#ffffff', PALE.has(k) || k === 'w' ? 0 : shift);

  if (!rose) {
    const pic = PICTURES[def.pictures[index]];
    const R = pic.rows.length;
    for (const c of cutPicture(pic.rows, rng)) {
      const bg = PALE.has(c.key);
      panes.push({
        pts: c.pts,
        key: c.key,
        hex: color(c.key),
        hp: bg ? 1 : rollHp(diff, rng),
        kind: 'glass',
        bg,
        tone: 1 - (c.gy + 0.5) / R,
      });
    }
    placeSpecials(panes, diff, rng);
  } else {
    const cy = TOP + ROSE_RADII[ROSE_RADII.length - 1];
    const cuts = cutRose(FIELD_W / 2, cy);
    // strength by ring and pattern position, so the rose stays symmetrical
    const hpOf = new Map<string, number>();
    for (const c of cuts) {
      const pat = def.rose[Math.min(c.ring, def.rose.length - 1)];
      const key = pat[c.s % pat.length];
      const hk = `${c.ring}:${c.s % pat.length}`;
      if (!hpOf.has(hk)) hpOf.set(hk, rollHp(diff, rng));
      const ctr = centroid(c.pts);
      panes.push({
        pts: c.pts,
        key,
        hex: color(key),
        hp: c.ring === 0 ? Math.max(2, hpOf.get(hk)!) : hpOf.get(hk)!,
        kind: 'glass',
        bg: false,
        tone: 1 - (ctr.y - TOP) / (2 * ROSE_RADII[ROSE_RADII.length - 1]),
      });
    }
    // specials in symmetrical places: seeds around ring 2, a sun in the middle, prisms and bells in the outer rings
    const ringStart = (ring: number) => 1 + (ring <= 1 ? 0 : 3 * (ring - 1) * ring);
    const put = (ring: number, s: number, kind: PaneKind) => {
      const p = panes[ringStart(ring) + s];
      if (p) {
        p.kind = kind;
        p.hp = kind === 'seed' ? 1 : Math.min(p.hp, 2);
      }
    };
    if (diff.suns) {
      panes[0].kind = 'sun';
      panes[0].hp = 2;
    }
    const seedSpots = diff.seeds >= 3 ? [0, 4, 8] : [0, 6];
    for (const s of seedSpots) put(2, s, 'seed');
    if (diff.prisms) {
      put(3, 4, 'prism');
      put(3, 13, 'prism');
    }
    if (diff.bells) {
      put(4, 0, 'bell');
      if (diff.bells > 1) put(4, 12, 'bell');
    }
  }
  return {
    key: windowKey(chapel, index),
    chapel,
    index,
    name: windowName(chapel, index),
    picture: rose ? 'rose' : def.pictures[index],
    rose,
    panes,
    creep: diff.creep * CELL,
    diff,
  };
}

/** Seeds low in the window (easy to reach), suns in the middle band, prisms and bells anywhere, spread apart. */
function placeSpecials(panes: PaneSpec[], d: Difficulty, rng: Rng) {
  const used: PaneSpec[] = [];
  const far = (p: PaneSpec) => {
    const c = centroid(p.pts);
    return used.every((q) => {
      const o = centroid(q.pts);
      return Math.hypot(c.x - o.x, c.y - o.y) > CELL * 2.1;
    });
  };
  const choose = (kind: PaneKind, n: number, ok: (p: PaneSpec) => boolean) => {
    const pool = rng.shuffle(panes.filter((p) => p.kind === 'glass' && !p.bg && ok(p)));
    for (const p of pool) {
      if (n <= 0) break;
      if (!far(p)) continue;
      p.kind = kind;
      p.hp = kind === 'seed' ? 1 : Math.min(p.hp, 2);
      used.push(p);
      n--;
    }
  };
  choose('seed', d.seeds, (p) => p.tone < 0.62);
  choose('sun', d.suns, (p) => p.tone > 0.25 && p.tone < 0.8);
  choose('prism', d.prisms, () => true);
  if (d.bells) {
    // a bell on the commonest color rings the most glass
    const count = new Map<string, number>();
    for (const p of panes) if (!p.bg) count.set(p.key, (count.get(p.key) ?? 0) + 1);
    const top = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    choose('bell', 1, (p) => p.key === top[0]);
    if (d.bells > 1) choose('bell', d.bells - 1, (p) => p.key === (top[1] ?? top[0]));
  }
}

export const CHAPEL_COUNT_FIRST_ROUND = CHAPELS.length;
