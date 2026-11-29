// A pixel scene of the city, in layers that drift apart as you move: the 2.5D backdrop.
import { useEffect, useMemo, useRef } from 'react';
import { H, scene, W, type Theme } from '../art/city';

const urls = new Map<HTMLCanvasElement, string>();
const url = (c: HTMLCanvasElement) => {
  let u = urls.get(c);
  if (!u) {
    u = c.toDataURL();
    urls.set(c, u);
  }
  return u;
};

const DEPTH = [0.15, 0.35, 0.65, 1];

export function City({ theme, seed = 1, className, snow = true, still = false }: { theme: Theme; seed?: number; className?: string; snow?: boolean; still?: boolean }) {
  const s = useMemo(() => scene(theme, seed), [theme, seed]);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLCanvasElement>(null);

  // the live layer: snow, the El going by, sodium glow, a sign that won't stay lit
  useEffect(() => {
    const c = live.current;
    if (!c) return;
    const g = c.getContext('2d')!;
    const flakes = Array.from({ length: snow ? 90 : 0 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 0.15 + Math.random() * 0.35, d: Math.random() * 6 }));
    let train = -400;
    let nextTrain = performance.now() + 2500 + Math.random() * 6000;
    let raf = 0;
    let last = performance.now();
    const reduced = document.documentElement.dataset.reduced === '1';
    const frame = (now: number) => {
      const dt = Math.min(50, now - last) / 16.7;
      last = now;
      g.clearRect(0, 0, W, H);
      // lamp glow
      for (const [x, y] of s.lamps) {
        const gr = g.createRadialGradient(x, y, 0, x, y, 26);
        gr.addColorStop(0, 'rgba(255,149,54,0.35)');
        gr.addColorStop(1, 'rgba(255,149,54,0)');
        g.fillStyle = gr;
        g.fillRect(x - 26, y - 26, 52, 52);
        g.fillStyle = 'rgba(255,149,54,0.12)';
        g.beginPath();
        g.moveTo(x - 2, y);
        g.lineTo(x + 3, y);
        g.lineTo(x + 14, 160);
        g.lineTo(x - 13, 160);
        g.fill();
      }
      // neon that flickers
      for (const [x, y, w] of s.signs) {
        if (Math.random() < 0.04) {
          g.fillStyle = 'rgba(5,5,8,0.85)';
          g.fillRect(x - 1, y - 1, w, 7);
        } else {
          const gr = g.createRadialGradient(x + w / 2, y + 2, 0, x + w / 2, y + 2, w);
          gr.addColorStop(0, 'rgba(200,22,31,0.25)');
          gr.addColorStop(1, 'rgba(200,22,31,0)');
          g.fillStyle = gr;
          g.fillRect(x - w / 2, y - w / 2, w * 2, w);
        }
      }
      // the El
      if (s.elY !== null) {
        if (train < -300 && now > nextTrain) train = W + 10;
        if (train > -300) {
          train -= 2.2 * dt;
          const y = s.elY - 9;
          for (let car = 0; car < 4; car++) {
            const x = Math.round(train + car * 46);
            g.fillStyle = '#1b1c26';
            g.fillRect(x, y, 44, 9);
            g.fillStyle = '#2c2e3c';
            g.fillRect(x, y, 44, 1);
            for (let wx = 3; wx < 42; wx += 5) {
              g.fillStyle = Math.random() < 0.003 ? '#c8161f' : '#ffd98a';
              g.fillRect(x + wx, y + 2, 3, 3);
            }
          }
          if (train < -200) {
            train = -400;
            nextTrain = now + 7000 + Math.random() * 9000;
          }
        }
      }
      // snow
      g.fillStyle = '#e8e6f2';
      for (const f of flakes) {
        if (!reduced && !still) {
          f.y += f.v * dt;
          f.x += Math.sin((now / 900) + f.d) * 0.12 * dt;
          if (f.y > H) {
            f.y = -2;
            f.x = Math.random() * W;
          }
        }
        g.globalAlpha = 0.5 + (f.v - 0.15) * 1.2;
        g.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
      }
      g.globalAlpha = 1;
      if (!still) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [s, snow, still]);

  // parallax: the layers part as the pointer moves, and drift on their own on a phone
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
    };
    const tick = (now: number) => {
      const auto = matchMedia('(pointer: coarse)').matches;
      const gx = auto ? Math.sin(now / 5200) * 0.6 : tx;
      const gy = auto ? Math.cos(now / 7100) * 0.3 : ty;
      x += (gx - x) * 0.05;
      y += (gy - y) * 0.05;
      el.style.setProperty('--px', x.toFixed(3));
      el.style.setProperty('--py', y.toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    addEventListener('pointermove', onMove);
    if (!still) raf = requestAnimationFrame(tick);
    return () => {
      removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [still]);

  return (
    <div ref={box} className={`city ${className ?? ''}`}>
      {s.layers.map((c, i) => (
        <img key={i} src={url(c)} alt="" draggable={false} style={{ ['--d' as string]: String(DEPTH[i] ?? 1) }} />
      ))}
      <canvas ref={live} width={W} height={H} style={{ ['--d' as string]: '1' }} />
    </div>
  );
}
