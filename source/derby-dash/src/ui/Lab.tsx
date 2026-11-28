// Development view: every star horse galloping, plus generated horses.
import { useEffect, useRef } from 'react';
import { FH, FRAMES, FW, paintHorse } from '../game/horse';
import { newWorld } from '../engine/world';

export function Lab() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const world = newWorld(42);
    const params0 = new URLSearchParams(location.search);
    const strip = params0.get('strip');
    const all = Object.values(world.horses).slice(0, 18 + 12);
    // ?strip=N: every frame of horse N
    const hs = strip !== null ? Array.from({ length: 12 }, () => all[Number(strip)]) : all;
    const strips = hs.map((h, i) => paintHorse(h.look, (i % 14) + 1, i * 7 + 3));
    const cv = ref.current!;
    const scale = 3;
    const cols = 6;
    cv.width = cols * FW * scale;
    cv.height = Math.ceil(strips.length / cols) * FH * scale;
    const c = cv.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    let raf = 0;
    const t0 = performance.now();
    const params = new URLSearchParams(location.search);
    const fixed = params.get('frame');
    const draw = (ms: number) => {
      raf = requestAnimationFrame(draw);
      c.fillStyle = '#3d6b3a';
      c.fillRect(0, 0, cv.width, cv.height);
      strips.forEach((s, i) => {
        const f = strip !== null ? i % FRAMES : fixed !== null ? (Number(fixed) + i) % FRAMES : Math.floor(((ms - t0) / 1000) * 3 * FRAMES + i) % FRAMES;
        const x = (i % cols) * FW * scale;
        const y = Math.floor(i / cols) * FH * scale;
        c.fillStyle = '#c8a77a';
        c.fillRect(x, y + (FH - 4) * scale, FW * scale, 4 * scale);
        c.drawImage(s, f * FW, 0, FW, FH, x, y, FW * scale, FH * scale);
      });
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} style={{ display: 'block', imageRendering: 'pixelated' }} />;
}
