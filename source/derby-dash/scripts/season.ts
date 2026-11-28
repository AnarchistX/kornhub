// npx tsx scripts/season.ts — a whole season without a player: cards, odds, official races, payouts.
// Checks the economics: favourites, calibration of the model's chances, and returns by strategy.
import { buildCard } from '../src/engine/cards';
import { buildHistory } from '../src/engine/history';
import { boardAt, estimate, makeTote, oddsText, payouts, runRace } from '../src/engine/odds';
import { restDay, settle } from '../src/engine/settle';
import { newWorld } from '../src/engine/world';

const t0 = Date.now();
const world = newWorld(Number(process.argv[2] ?? 2026));
buildHistory(world);
console.log(`world + history ${Date.now() - t0}ms, ${Object.keys(world.horses).length} horses, avg PPs ${(Object.values(world.horses).reduce((a, h) => a + h.history.length, 0) / Object.keys(world.horses).length).toFixed(1)}`);

let races = 0;
let favWins = 0;
const roi = { all: [0, 0], fav: [0, 0], value: [0, 0], longshot: [0, 0] };
const bins = new Array(10).fill(0).map(() => [0, 0]); // [count, wins] by true chance
let mcMs = 0;
let fields = 0;
const winnerOdds: number[] = [];
for (let day = 0; day < 12; day++) {
  const card = buildCard(world, 1, day, day);
  for (const spec of card) {
    if (spec.entries.length < 4) {
      console.log(`  skip ${spec.id} (${spec.entries.length} runners)`);
      continue;
    }
    const m0 = Date.now();
    const ch = estimate(world, spec);
    mcMs += Date.now() - m0;
    const tote = makeTote(world, spec, ch);
    spec.entries.forEach((e, i) => (e.ml = tote.ml[i]));
    const { odds } = boardAt(tote, 1);
    const run = runRace(world, spec, spec.seed, { dt: 1 / 30 });
    const order = run.runs.map((o) => o.post);
    const pays = payouts(tote, spec, order, []);
    const byPost: Record<number, number> = {};
    spec.entries.forEach((e, i) => (byPost[e.post] = odds[i]));
    const favIdx = odds.indexOf(Math.min(...odds));
    const winIdx = spec.entries.findIndex((e) => e.post === order[0]);
    races++;
    fields += spec.entries.length;
    if (favIdx === winIdx) favWins++;
    winnerOdds.push(odds[winIdx]);
    spec.entries.forEach((_, i) => {
      const won = i === winIdx ? pays.win[0].pays : 0;
      roi.all[0] += 2;
      roi.all[1] += won;
      if (i === favIdx) {
        roi.fav[0] += 2;
        roi.fav[1] += won;
      }
      if (ch.win[i] * (odds[i] + 1) > 1.15) {
        roi.value[0] += 2;
        roi.value[1] += won;
      }
      if (odds[i] >= 15) {
        roi.longshot[0] += 2;
        roi.longshot[1] += won;
      }
      const b = Math.min(9, Math.floor(ch.win[i] * 10));
      bins[b][0]++;
      if (i === winIdx) bins[b][1]++;
    });
    if (spec.num === 6 || spec.name === 'The Crown Derby') {
      const names = order.slice(0, 3).map((p) => world.horses[spec.entries.find((e) => e.post === p)!.horse].name);
      console.log(`  day ${day + 1} R${spec.num} ${spec.name} (${spec.entries.length}) ${spec.dist}f ${spec.surface} ${spec.going}: ${names.join(', ')} · $2 win ${pays.win[0].pays.toFixed(2)} (${oddsText(odds[winIdx])}) ex ${pays.exacta?.pays.toFixed(2)} tri ${pays.trifecta?.pays.toFixed(2)} · ${run.runs[0].time.toFixed(2)}s`);
    }
    settle(world, spec, run, byPost, day);
  }
  restDay(world);
}
const pct = (a: number[]) => `${(((a[1] - a[0]) / Math.max(1, a[0])) * 100).toFixed(1)}%`;
winnerOdds.sort((a, b) => a - b);
console.log(`\nraces ${races}, avg field ${(fields / races).toFixed(1)}, favourites won ${((favWins * 100) / races).toFixed(0)}%, median winner odds ${winnerOdds[winnerOdds.length >> 1].toFixed(1)}-1`);
console.log(`ROI $2 win: every horse ${pct(roi.all)}, favourites ${pct(roi.fav)} (${roi.fav[0] / 2} bets), value bets ${pct(roi.value)} (${roi.value[0] / 2}), 15-1+ ${pct(roi.longshot)} (${roi.longshot[0] / 2})`);
console.log('calibration (true chance bin → actual win rate):', bins.map((b, i) => (b[0] ? `${i * 10}-${i * 10 + 10}%:${((b[1] * 100) / b[0]).toFixed(0)}% (n${b[0]})` : '')).filter(Boolean).join('  '));
console.log(`Monte Carlo ${(mcMs / races).toFixed(0)}ms per race; total ${((Date.now() - t0) / 1000).toFixed(1)}s`);
const top = Object.values(world.horses).filter((h) => h.age === 3).sort((a, b) => b.points - a.points).slice(0, 6);
console.log('Derby points:', top.map((h) => `${h.name} ${h.points}`).join(', '));
