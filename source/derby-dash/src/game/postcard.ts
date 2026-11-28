// A still of a venue for the race-day header and the title screen: sky, distance, the grandstand
// across the track, the far rail.
import type { Surface, Weather } from '../engine/types';
import { drawFar, drawMid, drawSky, drawWeather, mix, rgb, sceneOf } from './scenery';

export function paintPostcard(cv: HTMLCanvasElement, venue: string, weather: Weather, surface: Surface = 'dirt') {
  const c = cv.getContext('2d')!;
  const W = cv.width;
  const H = cv.height;
  const s = sceneOf(venue);
  const base = H * 0.74;
  const horizon = H * 0.5;
  drawSky(c, W, H, horizon, s, 3, weather);
  drawFar(c, W, H, horizon, s, 40, 0);
  c.fillStyle = rgb(mix(s.infield[1], s.far[s.far.length - 1], 0.3));
  c.fillRect(0, horizon - 1, W, base - horizon + 2);
  const scale = Math.max(W, H * 1.6) / 160;
  drawMid({ c, W, H, base, scale, camU: -18 - (W * 0.25) / scale + 40, C: 1609, standFrom: -380, standTo: 22, excite: 0.05, t: 2 }, s);
  const [b, d] = surface === 'turf' ? s.turf : s.dirt;
  const g = c.createLinearGradient(0, base, 0, H);
  g.addColorStop(0, rgb(d));
  g.addColorStop(1, rgb(b));
  c.fillStyle = g;
  c.fillRect(0, base, W, H - base);
  // the outside rail
  const rh = H * 0.05;
  c.fillStyle = rgb(mix(s.rail, [0, 0, 0], 0.25));
  for (let x = 0; x < W; x += scale * 3.2) c.fillRect(x, base - rh * 0.2, Math.max(1, scale * 0.25), rh);
  c.fillStyle = rgb(s.rail);
  c.fillRect(0, base - rh * 0.2, W, Math.max(2, rh * 0.16));
  drawWeather(c, W, H, weather, 1.3, s);
  if (s.night) {
    c.fillStyle = 'rgba(0,0,20,0.18)';
    c.fillRect(0, 0, W, H);
  }
}
