// npx tsx scripts/play.ts — plays two race days through the state API with a simple betting bot.
import { advanceDay, liveOdds, netWorth, newSave, openRace, placeTicket, runOfficial, nextRace } from '../src/engine/state';
import { makeTicket, oddsText } from '../src/engine/odds';

const s = newSave(99);
const t0 = Date.now();
for (let d = 0; d < 2; d++) {
  let race = nextRace(s);
  while (race) {
    openRace(s, race.id);
    const odds = liveOdds(s, race.id, 1);
    const ranked = [...odds.keys()].sort((a, b) => odds[a] - odds[b]);
    const fav = race.entries[ranked[0]].post;
    const second = race.entries[ranked[1]].post;
    const err = placeTicket(s, makeTicket(race.id, 'win', [[fav]], false, 10)) ?? placeTicket(s, makeTicket(race.id, 'exacta', [[fav, second]], true, 2));
    const off = runOfficial(s, race.id);
    const w = off.result.order[0];
    const back = off.returns.reduce((sum, x) => sum + x.amount, 0);
    console.log(`D${d + 1} R${race.num} ${race.name.padEnd(26)} fav #${fav} (${oddsText(odds[ranked[0]])}) -> won #${w.post} ${s.world.horses[w.horse].name} $${off.result.payouts.win[0].pays.toFixed(2)} | back $${back.toFixed(2)} | bank $${s.bankroll.toFixed(2)}${err ? ' | ' + err : ''}`);
    console.log('   call:', off.call.map((c) => c.text).join(' / ').slice(0, 320));
    race = nextRace(s);
  }
  const end = advanceDay(s);
  console.log(`day over: wagered ${end.wagered} returned ${end.returned.toFixed(2)} -> net worth ${netWorth(s).toFixed(2)}`);
}
console.log(`elapsed ${((Date.now() - t0) / 1000).toFixed(1)}s, save size ${(JSON.stringify(s).length / 1024).toFixed(0)} KB`);
