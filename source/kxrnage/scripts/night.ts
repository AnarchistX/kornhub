// npx tsx scripts/night.ts [runs] [night] — a bot plays whole nights: picks a route, raises the dead,
// shops, rests, answers payphones, and fights with the same one-play lookahead as the opponent.
// Reports how far it gets. A player who plans ahead should do better.
import { bestDrive, bestSweep, greedyTurn } from '../src/engine/ai';
import { canDrive, canInterrogate, canSweep, drive, endTurn, hangUp, interrogate, pickUp, power, sweep, units } from '../src/engine/fight';
import { buy, canUpgrade, choose, eventChoiceAvailable, finishFight, leaveEvent, leaveReward, leaveShop, newRun, nodeById, pickCard, raiseCard, reachable, readCards, rest, sitWithCard, startBurn, takeKeepsake, travel, type Run } from '../src/engine/run';
import type { Fight } from '../src/engine/types';
import { card } from '../src/content/cards';
import { event as eventDef } from '../src/content/events';

const N = Number(process.argv[2] ?? 100);
const NIGHT = process.argv[3] ?? 'night1';
const CALLS = process.argv[4] !== 'nocalls';

// where the bot likes each Major Arcana: past, present, future
const PLACE: Record<string, number[]> = {
  magician: [2, 3, 3],
  priestess: [1, 2, 2],
  wheel: [1, 2, 2],
  star: [1, 2, 3],
  tower: [1, 3, 4],
  moon: [1, 3, 3],
  death: [1, 2, 3],
  judgement: [2, 2, 2],
  world: [2, 3, 3],
  devil: [1, 1, 3],
};
function arrange(cards: string[]): string[] {
  const perms = (xs: string[]): string[][] => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
  let best = cards;
  let bestScore = -1;
  for (const p of perms(cards)) {
    const sc = p.reduce((a, id, i) => a + (PLACE[id]?.[i] ?? 1), 0);
    if (sc > bestScore) [best, bestScore] = [p, sc];
  }
  return best;
}
// Ja'Monte's phone: pick up while there's Nerve to spare, hang up when it gets thin
function phone(f: Fight) {
  if (!f.call || !CALLS) return;
  const r = f.r[0];
  if (f.call.on && r.nerve < r.maxNerve * 0.3) hangUp(f);
  if (f.call.ringing && r.nerve > r.maxNerve * 0.45) pickUp(f);
}
// Lorraine: lean on their strongest every turn
const ASK = !process.argv.includes('noask');
function ask(f: Fight) {
  if (!ASK || !canInterrogate(f)) return;
  const best = units(f, 1).sort((a, b) => power(f, b) - power(f, a) || b.hold - a.hold)[0];
  if (best) interrogate(f, best.uid);
}
// Birdie: drive whenever a drive is worth it (each tried through the rest of the turn)
const DRIVE = !process.argv.includes('nodrive');
function driveAround(f: Fight) {
  for (let k = 0; DRIVE && k < 4 && canDrive(f); k++) {
    const d = bestDrive(f);
    if (!d) return;
    drive(f, d.uid, d.lane);
    stat.drives++;
  }
}
// Teo: sweep whenever a sweep is worth it (each lane tried through the rest of the turn)
const SWEEP = !process.argv.includes('nosweep');
function sweepAround(f: Fight) {
  for (let k = 0; SWEEP && k < 3 && canSweep(f); k++) {
    const s = bestSweep(f);
    if (!s) return;
    sweep(f, s.lane);
    stat.sweeps++;
  }
}
const stat = { calls: 0, paid: 0, fights: 0, evidence: 0, drives: 0, meter: 0, sweeps: 0, heat: 0 };
const value = (def: string, up?: boolean) => {
  const d = card(def);
  if (d.kind === 'curse') return -10;
  const base = d.kind === 'dead' ? (d.power ?? 0) * 1.4 + (d.hold ?? 0) + (d.kw?.length ?? 0) * 1.2 - d.cost * 0.6 : 3 + (d.rarity === 'arcana' ? 3 : d.rarity === 'rare' ? 2 : d.rarity === 'uncommon' ? 1 : 0);
  return base + (up ? 1 : 0);
};

function play(seed: number) {
  const run: Run = newRun(seed, NIGHT);
  let steps = 0;
  let bossNerve = -1;
  while (steps++ < 400) {
    switch (run.phase) {
      case 'map': {
        const opts = reachable(run).map((id) => nodeById(run, id));
        const low = run.nerve < run.maxNerve * 0.5;
        const score = (k: string) => (low ? { diner: 5, shop: 3, phone: 3, seance: 2, fight: 1, elite: 0, boss: 9 } : { fight: 4, elite: 3, shop: 3, seance: 2, phone: 2, diner: 1, boss: 9 })[k] ?? 0;
        opts.sort((a, b) => score(b.kind) - score(a.kind));
        const next = opts[0];
        if (next.kind === 'boss') bossNerve = run.nerve;
        travel(run, next.id);
        break;
      }
      case 'reading':
        readCards(run, arrange(run.reading!.cards));
        break;
      case 'fight': {
        const f = run.fight!;
        let g = 0;
        while (!f.over && g++ < 60) {
          phone(f);
          ask(f);
          if (f.heat !== undefined) sweepAround(f);
          greedyTurn(f, 0);
          if (f.over) break;
          if (f.heat !== undefined) {
            sweepAround(f);
            greedyTurn(f, 0);
            if (f.over) break;
          }
          if (f.meter !== undefined) {
            driveAround(f);
            greedyTurn(f, 0);
            if (f.over) break;
          }
          endTurn(f);
        }
        if (!f.over) f.over = 'lost';
        stat.fights++;
        stat.paid += f.call?.paid ?? 0;
        stat.evidence += f.evidence ?? 0;
        if (f.over === 'won') stat.meter += f.meter ?? 0;
        stat.heat += f.heat ?? 0;
        finishFight(run);
        break;
      }
      case 'reward': {
        const rw = run.reward!;
        const best = rw.raise.slice().sort((a, b) => value(b.def, b.up) - value(a.def, a.up))[0];
        raiseCard(run, best ? best.iid : null);
        if (rw.keepsakes.length) takeKeepsake(run, rw.keepsakes[0]);
        leaveReward(run);
        break;
      }
      case 'shop': {
        const s = run.shop!;
        const order = s.items.map((it, i) => ({ it, i })).filter((x) => !x.it.sold).sort((a, b) => (b.it.kind === 'card' ? value(b.it.id) : 6) - (a.it.kind === 'card' ? value(a.it.id) : 6));
        for (const { it, i } of order) if (run.cash >= it.price) buy(run, i);
        if (!s.burned && run.cash >= s.burn) {
          startBurn(run);
          if ((run.phase as string) === 'pick') continue;
        }
        leaveShop(run);
        break;
      }
      case 'diner':
        if (run.nerve < run.maxNerve * 0.75) rest(run);
        else sitWithCard(run);
        break;
      case 'pick': {
        const p = run.pick!;
        if (p.kind === 'remove') {
          const worst = run.deck.slice().sort((a, b) => value(a.def, a.up) - value(b.def, b.up))[0];
          pickCard(run, worst?.iid ?? null);
        } else {
          const best = run.deck.filter(canUpgrade).sort((a, b) => value(b.def) - value(a.def))[0];
          pickCard(run, best?.iid ?? null);
        }
        break;
      }
      case 'event': {
        const ev = run.event!;
        if (ev.outcome === undefined) {
          const n = eventDef(ev.id).choices.length;
          let i = Math.floor(Math.random() * n);
          for (let k = 0; k < n && !eventChoiceAvailable(run, i); k++) i = (i + 1) % n;
          choose(run, i);
        } else leaveEvent(run);
        break;
      }
      case 'dawn':
      case 'dead':
        return { won: run.phase === 'dawn', row: nodeById(run, run.at!).row, bossNerve, deck: run.deck.length, cash: run.cash, keepsakes: run.keepsakes.length, raised: run.stats.raised };
    }
  }
  return { won: false, row: -1, bossNerve, deck: run.deck.length, cash: run.cash, keepsakes: 0, raised: 0 };
}

const res = [];
const t0 = Date.now();
for (let i = 0; i < N; i++) res.push(play(5000 + i));
const won = res.filter((r) => r.won).length;
const reachedBoss = res.filter((r) => r.bossNerve >= 0);
const diedAt = new Map<number, number>();
for (const r of res) if (!r.won) diedAt.set(r.row, (diedAt.get(r.row) ?? 0) + 1);
console.log(`${N} nights in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
console.log(`won ${Math.round((won / N) * 100)}% | reached the boss ${Math.round((reachedBoss.length / N) * 100)}% with ${(reachedBoss.reduce((a, r) => a + r.bossNerve, 0) / Math.max(1, reachedBoss.length)).toFixed(1)} Nerve on average | boss beaten ${Math.round((won / Math.max(1, reachedBoss.length)) * 100)}% of the time`);
console.log('died at row:', [...diedAt.entries()].sort((a, b) => a[0] - b[0]).map(([r, n]) => `${r}:${n}`).join(' '));
console.log(`final deck ${(res.reduce((a, r) => a + r.deck, 0) / N).toFixed(1)} cards, raised ${(res.reduce((a, r) => a + r.raised, 0) / N).toFixed(1)}, keepsakes ${(res.reduce((a, r) => a + r.keepsakes, 0) / N).toFixed(1)}`);
if (stat.paid) console.log(`the line paid $${(stat.paid / stat.fights).toFixed(1)} a fight`);
if (stat.sweeps) console.log(`swept ${(stat.sweeps / stat.fights).toFixed(1)} times a fight; the boiler ended fights at ${(stat.heat / stat.fights).toFixed(1)}`);
if (stat.drives || stat.meter) console.log(`drove ${(stat.drives / stat.fights).toFixed(1)} times a fight; ${(stat.meter / stat.fights).toFixed(1)} clicks left on the meter a fight`);
