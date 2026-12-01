// A window drawn small and whole, for the gallery and the end-of-window card.
import { buildWindow } from '../engine/glass';

const cache = new Map<string, string>();

export function thumb(chapel: number, index: number, size = 120, locked = false): string {
  const key = `${chapel}:${index}:${size}:${locked}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const spec = buildWindow(chapel, index);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of spec.panes)
    for (const q of p.pts) {
      x0 = Math.min(x0, q.x);
      y0 = Math.min(y0, q.y);
      x1 = Math.max(x1, q.x);
      y1 = Math.max(y1, q.y);
    }
  const pad = 4;
  const s = (size - pad * 2) / Math.max(x1 - x0, y1 - y0);
  const c = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(size * dpr);
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  const ox = (size - (x1 - x0) * s) / 2 - x0 * s;
  const oy = (size - (y1 - y0) * s) / 2 - y0 * s;
  for (const p of spec.panes) {
    g.beginPath();
    p.pts.forEach((q, i) => (i ? g.lineTo(ox + q.x * s, oy + q.y * s) : g.moveTo(ox + q.x * s, oy + q.y * s)));
    g.closePath();
    g.fillStyle = locked ? 'rgba(255,255,255,0.08)' : p.hex;
    g.fill();
    g.strokeStyle = locked ? 'rgba(255,255,255,0.12)' : '#150f1e';
    g.lineWidth = Math.max(0.8, 2 * s);
    g.lineJoin = 'round';
    g.stroke();
  }
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}
