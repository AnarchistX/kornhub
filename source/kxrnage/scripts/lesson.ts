// npx tsx scripts/lesson.ts — plays Grandma's lesson the way her notes ask, and prints the table
// and the preview after every step, to check that what she says is what happens.
import { bestPlay, preview } from '../src/engine/ai';
import { choices, endTurn, newFight, play } from '../src/engine/fight';
import { card } from '../src/content/cards';
import { LESSON, LESSON_DECK } from '../src/content/lesson';
import type { Fight } from '../src/engine/types';

const { f } = newFight({ seed: 7, hero: 'kaz', deck: LESSON_DECK, nerve: 40, maxNerve: 40, cash: 25, keepsakes: [], foe: 'elevator', ordered: true });

const name = (uid: number | null) => {
  if (uid === null) return 'the reader';
  for (const l of f.lanes) for (const s of l.units) for (const u of s) if (u && u.uid === uid) return card(u.def).name;
  return `#${uid}`;
};
const board = (f: Fight) => {
  const row = (side: 0 | 1, rank: 0 | 1) => f.lanes.map((l) => { const u = l.units[side][rank]; return (u ? `${card(u.def).name} ${u.power}/${u.hold}${u.drowned ? '~' : ''}` : '·').padEnd(24); }).join('');
  console.log('   their back  ', row(1, 1));
  console.log('   their front ', row(1, 0));
  console.log('   corpses     ', f.lanes.map((l) => String(l.corpses).padEnd(24)).join(''));
  console.log('   your front  ', row(0, 0));
  console.log('   your back   ', row(0, 1));
  console.log(`   you ${f.r[0].nerve}  them ${f.r[1].nerve}  breath ${f.r[0].breath}  hand: ${f.r[0].hand.map((h) => card(h.def).name).join(', ')}`);
  console.log(`   their plan: ${f.plan.map((p) => `${card(p.def).name}${p.lane !== undefined ? ` → lane ${p.lane}` : ''}`).join('; ') || 'nothing'}`);
  const p = preview(f);
  console.log(`   preview: you −${p.me}, them −${p.them}${p.lethal ? ' LETHAL' : ''}${p.win ? ' WIN' : ''}`);
  for (const s of p.swings) console.log(`     ${s.side ? 'they' : 'you '}: ${name(s.uid)} hits ${name(s.to)} for ${s.dmg}${s.to !== null && p.dies[s.to] !== undefined ? ' (kills)' : ''}`);
};

console.log(`turn ${f.r[0].turns}`);
board(f);
for (const step of LESSON) {
  if (!step.do) continue;
  if ('end' in step.do) {
    endTurn(f);
    console.log(`\n[end turn] → turn ${f.r[0].turns}${f.over ? ` OVER: ${f.over}` : ''}`);
    board(f);
    continue;
  }
  if ('play' in step.do) {
    const want = step.do;
    const c = f.r[0].hand.find((h) => h.def === want.play);
    if (!c) {
      console.log(`!! ${step.id}: no ${want.play} in hand`);
      continue;
    }
    const ch = choices(f, 0, c.iid).find((o) => (want.on ? o.uid !== undefined && name(o.uid) === card(want.on).name : o.lane === want.lane && o.rank === want.rank));
    if (!ch) {
      console.log(`!! ${step.id}: can't play ${want.play} there`);
      continue;
    }
    const ev = play(f, 0, c.iid, ch);
    console.log(`\n[${step.id}] play ${card(want.play).name}${ev.length ? '' : ' (FAILED)'}`);
    board(f);
  }
}

// the last turn is yours: what would Grandma suggest, one play at a time?
console.log('\n--- free turn, following Ask Grandma ---');
for (let i = 0; i < 6; i++) {
  const b = bestPlay(f, 0);
  if (!b) break;
  const c = f.r[0].hand.find((h) => h.iid === b.iid)!;
  console.log(`hint: ${card(c.def).name} ${b.ch.uid !== undefined ? `on ${name(b.ch.uid)}` : `lane ${b.ch.lane} rank ${b.ch.rank}`} (gain ${b.gain.toFixed(2)})`);
  play(f, 0, b.iid, b.ch);
}
const last = preview(f);
console.log(`after hints: you −${last.me}, them −${last.them}${last.win ? ' WIN' : ''}`);
endTurn(f);
console.log('over:', f.over, 'them', f.r[1].nerve);
