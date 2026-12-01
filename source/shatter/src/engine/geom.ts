// Plane geometry for the glass: convex polygons, clipping, centroids and Voronoi cells.
export interface V {
  x: number;
  y: number;
}

export function area(p: V[]): number {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j].x * p[i].y - p[i].x * p[j].y;
  return a / 2;
}

export function centroid(p: V[]): V {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const f = p[j].x * p[i].y - p[i].x * p[j].y;
    a += f;
    cx += (p[j].x + p[i].x) * f;
    cy += (p[j].y + p[i].y) * f;
  }
  if (Math.abs(a) < 1e-9) {
    let x = 0;
    let y = 0;
    for (const q of p) {
      x += q.x;
      y += q.y;
    }
    return { x: x / p.length, y: y / p.length };
  }
  return { x: cx / (3 * a), y: cy / (3 * a) };
}

/** Keeps the part of a convex polygon where nx*x + ny*y <= c. */
export function clipHalf(poly: V[], nx: number, ny: number, c: number): V[] {
  const out: V[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const da = nx * a.x + ny * a.y - c;
    const db = nx * b.x + ny * b.y - c;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

/** Merges vertices closer than eps and drops the polygon if it collapses. */
export function tidy(poly: V[], eps = 0.6): V[] {
  const out: V[] = [];
  for (const p of poly) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p.x - q.x, p.y - q.y) > eps) out.push(p);
  }
  while (out.length > 2 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) <= eps) out.pop();
  return out.length >= 3 ? out : [];
}

/** Insets a convex polygon by d (each edge moves inward). */
export function inset(poly: V[], d: number): V[] {
  const c = centroid(poly);
  let out = poly;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    let nx = b.y - a.y;
    let ny = -(b.x - a.x);
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    if (nx * (c.x - a.x) + ny * (c.y - a.y) > 0) {
      nx = -nx;
      ny = -ny;
    }
    out = clipHalf(out, nx, ny, nx * a.x + ny * a.y - d);
    if (out.length < 3) return [];
  }
  return out;
}

export function pointInConvex(poly: V[], x: number, y: number): boolean {
  let sign = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const cr = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
    if (cr !== 0) {
      const s = cr > 0 ? 1 : -1;
      if (sign === 0) sign = s;
      else if (s !== sign) return false;
    }
  }
  return true;
}

/**
 * Voronoi cells of the seeds inside a rectangle. neighbors[i] lists the seeds that can share an edge with seed i
 * (for a jittered grid, the ones within two steps).
 */
export function voronoi(seeds: V[], neighbors: number[][], x0: number, y0: number, x1: number, y1: number): V[][] {
  return seeds.map((s, i) => {
    let poly: V[] = [
      { x: x0, y: y0 },
      { x: x1, y: y0 },
      { x: x1, y: y1 },
      { x: x0, y: y1 },
    ];
    for (const j of neighbors[i]) {
      const o = seeds[j];
      const nx = o.x - s.x;
      const ny = o.y - s.y;
      const c = (o.x * o.x + o.y * o.y - s.x * s.x - s.y * s.y) / 2;
      poly = clipHalf(poly, nx, ny, c);
      if (poly.length < 3) return [];
    }
    return poly;
  });
}
