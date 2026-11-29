// npx tsx scripts/night.ts [runs] — a bot plays whole first nights: picks a route, raises the dead,
// shops, rests, answers payphones, and fights with the same one-play lookahead as the opponent.
// Reports how far it gets. A player who plans ahead should do better.
import { greedyTurn } from '../src/engine/ai';
import { endTurn } from '../src/engine/fight';
import { buy, canUpgrade, choose, eventChoiceAvailable, finishFight, leaveEvent, leaveReward, leaveShop, newRun, nodeById, pickCard, raiseCard, reachable, rest, sitWithCard, startBurn, takeKeepsake, travel, type Run } from '../src/engine/run';
import { card } from '../src/content/cards';
import { event as eventDef } from '../src/content/events';

const N = Number(process.argv[2] ?? 100);
const value = (def: string, up?: boolean) => {
  const d = card(def);
  if (d.kind === 'curse') return -10;
  const base = d.kind === 'dead' ? (d.power ?? 0) * 1.4 + (d.hold ?? 0) + (d.kw?.length ?? 0) * 1.2 - d.cost * 0.6 : 3 + (d.rarity === 'arcana' ? 3 : d.rarity === 'rare' ? 2 : d.rarity === 'uncommon' ? 1 : 0);
  return base + (up ? 1 : 0);
};

function play(seed: number) {
  const run: Run = newRun(seed);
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
      case 'fight': {
        const f = run.fight!;
        let g = 0;
        while (!f.over && g++ < 60) {
          greedyTurn(f, 0);
          if (f.over) break;
          endTurn(f);
        }
        if (!f.over) f.over = 'lost';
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
        const order = s.items.map((it, i) => ({ it, i })).filter((x) => !x.it.sold).sort((a, b) => (b.it.kind === 'keepsake' ? 6 : value(b.it.id)) - (a.it.kind === 'keepsake' ? 6 : value(a.it.id)));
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
