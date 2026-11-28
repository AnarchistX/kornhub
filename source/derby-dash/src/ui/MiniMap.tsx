// The oval from above: home straight along the top (the grandstand side), runners as numbered dots.
import { useEffect, useRef } from 'react';
import { LANE_M, ovalPoint, type Course } from '../engine/race';
import type { Surface } from '../engine/types';
import type { Snapshot } from '../game/broadcast';
import { SADDLECLOTH } from '../game/horse';

export function MiniMap({ course, surface, mine, snap }: { course: Course; surface: Surface; mine: Set<number>; snap: { current: Snapshot | null } }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const c = cv.getContext('2d')!;
    let raf = 0;
    let W = 0;
    let H = 0;
    let dpr = 1;
    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.width = Math.max(1, Math.round(r.width * dpr));
      H = cv.height = Math.max(1, Math.round(r.height * dpr));
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const band = 13 * LANE_M;
    const halfW = course.L / 2 + course.R + band;
    const halfH = course.R + band;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const pad = 12 * dpr;
      const k = Math.min((W - pad * 2) / (halfW * 2), (H - pad * 2) / (halfH * 2));
      const cx = W / 2;
      const cy = H / 2;
      const P = (u: number, lane: number) => {
        const p = ovalPoint(course, u, lane);
        return [cx + p.x * k, cy - p.y * k] as const;
      };
      c.clearRect(0, 0, W, H);
      // the track band
      const path = (lane: number) => {
        c.beginPath();
        for (let u = 0; u <= course.C; u += course.C / 160) {
          const [x, y] = P(u, lane);
          if (u === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.closePath();
      };
      c.fillStyle = '#245236';
      path(-0.8);
      c.fill();
      path(6);
      c.lineWidth = band * k;
      c.strokeStyle = surface === 'turf' ? '#3f8a45' : '#9c7149';
      c.stroke();
      c.lineWidth = Math.max(1, dpr);
      c.strokeStyle = 'rgba(255,255,255,0.5)';
      path(-0.8);
      c.stroke();
      // the stands along the home straight
      const [sx0, sy0] = P(-course.stretch, 13.5);
      const [sx1] = P(course.L - course.stretch, 13.5);
      c.fillStyle = 'rgba(255,255,255,0.14)';
      c.fillRect(sx0, sy0 - 7 * dpr, sx1 - sx0, 4 * dpr);
      // finish line and the start
      const wire = (u: number, color: string) => {
        const [x0, y0] = P(u, -1);
        const [x1, y1] = P(u, 13);
        c.strokeStyle = color;
        c.lineWidth = 2 * dpr;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
        c.stroke();
      };
      wire(course.start, 'rgba(120,220,140,0.8)');
      wire(0, '#fff');
      const s = snap.current;
      if (!s) return;
      // runners: back of the field first so the leaders sit on top
      const order = [...s.x.keys()].sort((a, b) => s.x[a] - s.x[b]);
      const r = Math.max(4.5 * dpr, Math.min(7 * dpr, W / 34));
      order.forEach((i, rank) => {
        const post = i + 1;
        const [x, y] = P(course.start + Math.min(s.x[i], course.dist + 60), s.lane[i]);
        const [bg, fg] = SADDLECLOTH[(post - 1) % SADDLECLOTH.length];
        const isMine = mine.has(post);
        const lead = rank >= order.length - 3;
        c.fillStyle = bg;
        c.strokeStyle = isMine ? '#ffd23f' : 'rgba(0,0,0,0.6)';
        c.lineWidth = isMine ? 2.2 * dpr : 1 * dpr;
        c.beginPath();
        c.arc(x, y, isMine || lead ? r : r * 0.8, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        if (isMine || lead) {
          c.fillStyle = fg;
          c.font = `800 ${Math.round(r * 1.35)}px "Barlow Condensed", sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(String(post), x, y + r * 0.06);
        }
      });
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [course, surface, mine, snap]);
  return <canvas ref={ref} />;
}
