// Plays whole chapels headless with a bot, to check the physics and tune the difficulty.
//   npx tsx scripts/sim.ts [chapels=0-4] [bot=smart|random|low] [runs=3]
import { World } from '../src/engine/world';
import { buildWindow } from '../src/engine/glass';
import { WINDOWS_PER_CHAPEL, baseMarbles } from '../src/engine/chapels';
import { offer, type Charms, type CharmId } from '../src/engine/charms';
import { Rng } from '../src/engine/rng';

const [chArg = '0-4', bot = 'smart', runsArg = '3'] = process.argv.slice(2);
const [c0, c1] = chArg.includes('-') ? chArg.split('-').map(Number) : [Number(chArg), Number(chArg)];
const RUNS = Number(runsArg);

let HITS = 0;
function playOut(w: World): number {
  let steps = 0;
  while (w.state === 'fly' && steps < 240 * 60) {
    w.step();
    steps++;
  }
  for (const e of w.takeEvents()) if (e.e === 'hit' && (e.cause === 'marble' || e.cause === 'spark')) HITS++;
  return steps;
}

function lowestPane(w: World) {
  let best = null as null | { cx: number; cy: number };
  for (const p of w.panes) if (p.alive && (!best || p.cy > best.cy)) best = p;
  return best;
}

function chooseAngle(w: World, rng: Rng): number {
  if (bot === 'random') return rng.range(0.25, Math.PI - 0.25);
  if (bot === 'low') {
    const p = lowestPane(w);
    if (!p) return Math.PI / 2;
    return Math.atan2(w.launcherX < 0 ? 0 : 598 - p.cy, p.cx - w.launcherX) + rng.range(-0.08, 0.08);
  }
  if (bot === 'human') {
    // what a player can see: the aiming line. Prefer a line that slips through a gap above the glass, then one
    // that hits low glass or a seed; with a little wobble in the aim.
    let best = Math.PI / 2;
    let bestScore = -Infinity;
    for (let k = 0; k < 28; k++) {
      const a = 0.2 + ((Math.PI - 0.4) * k) / 27;
      const pts = w.trace(a, 1);
      const end = pts[1];
      if (!end) continue;
      let score = 0;
      if (end.y < 12) score += 60; // reached the ceiling: through a gap
      else {
        // which pane did it reach? lower is better
        score += end.y / 10;
        for (const p of w.panes) if (p.alive && p.kind === 'seed' && Math.hypot(p.cx - end.x, p.cy - end.y) < 22) score += 25;
      }
      score += rng.range(0, 18);
      if (score > bestScore) {
        bestScore = score;
        best = a;
      }
    }
    return best + rng.range(-0.04, 0.04);
  }
  // smart: try a fan of angles on copies and keep the one that breaks the most low glass
  let best = Math.PI / 2;
  let bestScore = -Infinity;
  const K = 14;
  for (let k = 0; k < K; k++) {
    const a = 0.2 + ((Math.PI - 0.4) * (k + rng.next())) / K;
    const c = w.clone(rng.int(1e9));
    const before = c.panes.filter((p) => p.alive).length;
    c.fire(a);
    playOut(c);
    const broke = before - c.panes.filter((p) => p.alive).length;
    const clear = c.state === 'clear' ? 1000 : 0;
    const score = broke * 10 + clear - (c.slips > w.slips ? 200 : 0) + (c.count - w.count) * 15 - Math.max(0, c.bottom() - 400) * 0.2;
    if (score > bestScore) {
      bestScore = score;
      best = a;
    }
  }
  return best;
}

const PREF: CharmId[] = ['lantern', 'twin', 'kin', 'fire', 'rain', 'diamond', 'prism', 'iron', 'springs', 'gold', 'bell', 'handful', 'big', 'sight'];

for (let ch = c0; ch <= c1; ch++) {
  const totals = Array.from({ length: WINDOWS_PER_CHAPEL }, () => ({ volleys: 0, slips: 0, secs: 0, panes: 0, marbles: 0, combo: 0, hpm: 0, hp: 0 }));
  for (let run = 0; run < RUNS; run++) {
    const rng = new Rng(1000 * ch + run + 7);
    let marbles = baseMarbles(ch);
    const charms: Charms = {};
    const pick = () => {
      const o = offer(charms, rng);
      const id = bot === 'random' ? rng.pick(o) : [...o].sort((a, b) => PREF.indexOf(a) - PREF.indexOf(b))[0];
      charms[id] = (charms[id] ?? 0) + 1;
      if (id === 'handful') marbles += 3;
    };
    pick();
    for (let wi = 0; wi < WINDOWS_PER_CHAPEL; wi++) {
      const spec = buildWindow(ch, wi);
      const w = new World({ panes: spec.panes, marbles, charms, creep: spec.creep, seed: rng.int(1e9) });
      let volleys = 0;
      const t0 = totals[wi];
      while (w.state !== 'clear' && volleys < 80) {
        const a = chooseAngle(w, rng);
        HITS = 0;
        const n = w.count;
        w.fire(a);
        playOut(w);
        t0.hpm += HITS / n;
        volleys++;
      }
      const t = totals[wi];
      t.volleys += volleys;
      t.slips += w.slips;
      t.secs += w.time;
      t.panes += spec.panes.length;
      t.hp += spec.panes.reduce((a, p) => a + p.hp, 0);
      t.marbles += w.count;
      t.combo += w.bestCombo;
      marbles = w.count;
      if (w.state !== 'clear') console.log(`  chapel ${ch + 1} window ${wi + 1} run ${run}: NOT CLEARED after ${volleys}`);
      if (wi < WINDOWS_PER_CHAPEL - 1) pick();
    }
    console.log(`  run ${run}: charms ${Object.entries(charms).map(([k, v]) => `${k}${v}`).join(' ')} | marbles ${marbles}`);
  }
  console.log(`chapel ${ch + 1} (${bot}, ${RUNS} runs)`);
  totals.forEach((t, i) => {
    const f = (v: number) => (v / RUNS).toFixed(1);
    console.log(`  window ${i + 1}: panes ${f(t.panes)} | volleys ${f(t.volleys)} | slips ${f(t.slips)} | sim ${f(t.secs)}s | marbles after ${f(t.marbles)} | best combo ${f(t.combo)} | glass hp ${f(t.hp)} | hits/marble/volley ${(t.hpm / Math.max(1, t.volleys)).toFixed(1)}`);
  });
}
