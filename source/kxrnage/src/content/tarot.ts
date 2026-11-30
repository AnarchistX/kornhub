// Ja'Monte's tarot: the city's Major Arcana, read before every fight. He lays three: what's behind
// you happens now, what's with you happens every turn, what's coming lands on your fourth turn.
// The same card means something different in each place, so where you put it is the decision.
import type { Ctx, Unit } from '../engine/types';
import { card } from './cards';

export interface Reading {
  text: string;
  run: (c: Ctx) => void;
}

export interface TarotDef {
  id: string;
  numeral: string;
  name: string;
  place: string; // what it is in Chicago
  motif: string;
  red?: string;
  past: Reading;
  present: Reading;
  future: Reading;
}

export const POSITIONS = ['Past', 'Present', 'Future'] as const;
export const POSITION_WHEN = ['Happens now.', 'Every turn.', 'On your 4th turn.'] as const;

const T: Record<string, TarotDef> = {};
const add = (t: TarotDef) => (T[t.id] = t);
export function tarot(id: string): TarotDef {
  const t = T[id];
  if (!t) throw new Error(`no tarot ${id}`);
  return t;
}
export const allTarot = () => Object.values(T);

// helpers
const enemies = (c: Ctx) => c.units(1);
const fronts = (c: Ctx, side: 0 | 1) => [0, 1, 2].map((l) => c.at(side, l, 0)).filter((u): u is Unit => !!u);
const strongest = (us: Unit[], c: Ctx) => us.slice().sort((a, b) => c.power(b) - c.power(a) || b.hold - a.hold)[0];
const turns = (c: Ctx) => c.f.r[0].turns;
const room = (c: Ctx, lane: number) => !c.at(0, lane, 0) || !c.at(0, lane, 1);

add({
  id: 'magician',
  numeral: 'I',
  name: 'The Magician',
  place: 'Maxwell Street, where anything is for sale',
  motif: 'hand',
  red: 'x',
  past: { text: 'Draw 2.', run: (c) => c.draw(0, 2) },
  present: { text: 'On your even turns, draw 1.', run: (c) => turns(c) % 2 === 0 && c.draw(0, 1) },
  future: { text: 'Draw 3.', run: (c) => c.draw(0, 3) },
});
add({
  id: 'priestess',
  numeral: 'II',
  name: 'The High Priestess',
  place: 'the 1-900 line',
  motif: 'phone',
  red: 'cord',
  past: { text: 'The phone rings now.', run: () => {} }, // the line rings on turn 1 (fight.ts)
  present: { text: 'Calls cost you 1 less Nerve.', run: () => {} }, // read by the line (fight.ts)
  future: {
    text: 'Nana calls: heal 5 Nerve and draw 1.',
    run: (c) => {
      c.say('Nana, on line one: “Sit up straight, baby. Eat something.”');
      c.healNerve(0, 5);
      c.draw(0, 1);
    },
  },
});
add({
  id: 'wheel',
  numeral: 'X',
  name: 'Wheel of Fortune',
  place: 'the 1893 Ferris wheel',
  motif: 'wheel',
  red: 'x',
  past: { text: 'Gain $8.', run: (c) => c.gainCash(8) },
  present: { text: 'Gain $2.', run: (c) => c.gainCash(2) },
  future: { text: 'Gain $15.', run: (c) => c.gainCash(15) },
});
add({
  id: 'star',
  numeral: 'XVII',
  name: 'The Star',
  place: 'the four stars on the city flag',
  motif: 'candle',
  red: 'flame',
  past: { text: 'Heal 4 Nerve.', run: (c) => c.healNerve(0, 4) },
  present: { text: 'Heal 1 Nerve.', run: (c) => c.healNerve(0, 1) },
  future: { text: 'Heal 8 Nerve.', run: (c) => c.healNerve(0, 8) },
});
add({
  id: 'tower',
  numeral: 'XVI',
  name: 'The Tower',
  place: 'the Sears Tower',
  motif: 'tower',
  red: 'x',
  past: { text: 'Deal 1 to every enemy unit.', run: (c) => enemies(c).forEach((u) => c.damage(u, 1)) },
  present: { text: 'Deal 1 to their reader.', run: (c) => c.hitReader(1, 1) },
  future: { text: 'Deal 3 to every enemy unit.', run: (c) => enemies(c).forEach((u) => c.damage(u, 3)) },
});
add({
  id: 'moon',
  numeral: 'XVIII',
  name: 'The Moon',
  place: 'the lake in January',
  motif: 'waves',
  red: 'x',
  past: { text: 'Drown every enemy unit.', run: (c) => enemies(c).forEach((u) => c.drown(u)) },
  present: {
    text: 'On your odd turns, drown their strongest front unit.',
    run: (c) => {
      if (turns(c) % 2 === 0) return;
      const u = strongest(fronts(c, 1), c);
      if (u) c.drown(u);
    },
  },
  future: {
    text: 'Drown every enemy unit and deal 1 to each.',
    run: (c) =>
      enemies(c).forEach((u) => {
        c.drown(u);
        c.damage(u, 1);
      }),
  },
});
add({
  id: 'death',
  numeral: 'XIII',
  name: 'Death',
  place: 'the river that runs backwards',
  motif: 'skeleton',
  red: 'x',
  past: { text: 'Add a corpse to every lane.', run: (c) => [0, 1, 2].forEach((l) => c.addCorpses(l, 1)) },
  present: {
    text: 'Where 2 or more corpses lie, one gets up as a 1/1 Risen for you.',
    run: (c) => {
      const lanes = [0, 1, 2].filter((l) => c.f.lanes[l].corpses >= 2 && room(c, l)).sort((a, b) => c.f.lanes[b].corpses - c.f.lanes[a].corpses);
      if (!lanes.length) return;
      c.takeCorpses(lanes[0], 1);
      c.summon('risen', 0, lanes[0]);
    },
  },
  future: {
    text: 'Every corpse gets up as a 1/1 Risen for you, while there’s room.',
    run: (c) => {
      for (let l = 0; l < 3; l++)
        while (c.f.lanes[l].corpses > 0 && room(c, l)) {
          c.takeCorpses(l, 1);
          c.summon('risen', 0, l);
        }
    },
  },
});
add({
  id: 'judgement',
  numeral: 'XX',
  name: 'Judgement',
  place: 'the Flood',
  motif: 'flood',
  red: 'x',
  past: { text: 'Deal 3 to their reader.', run: (c) => c.hitReader(1, 3) },
  present: {
    text: 'Deal 1 to every enemy unit in the lane with the most corpses.',
    run: (c) => {
      const lane = [0, 1, 2].sort((a, b) => c.f.lanes[b].corpses - c.f.lanes[a].corpses)[0];
      if (c.f.lanes[lane].corpses === 0) return;
      enemies(c)
        .filter((u) => u.lane === lane)
        .forEach((u) => c.damage(u, 1));
    },
  },
  future: { text: 'Deal 2 to every unit on the table, yours too.', run: (c) => c.units().forEach((u) => c.damage(u, 2)) },
});
add({
  id: 'world',
  numeral: 'XXI',
  name: 'The World',
  place: 'the White City, 1893',
  motif: 'ceres',
  red: 'x',
  past: { text: 'Gain 2 Breath.', run: (c) => c.gainBreath(0, 2) },
  present: { text: 'On your odd turns, gain 1 Breath.', run: (c) => turns(c) % 2 === 1 && c.gainBreath(0, 1) },
  future: {
    text: 'Gain 3 Breath and draw 2.',
    run: (c) => {
      c.gainBreath(0, 3);
      c.draw(0, 2);
    },
  },
});
add({
  id: 'devil',
  numeral: 'XV',
  name: 'The Devil',
  place: 'the Exchange',
  motif: 'puppet',
  red: 'x',
  past: {
    text: 'Gain $12. Lose 3 Nerve.',
    run: (c) => {
      c.gainCash(12);
      c.payNerve(3);
    },
  },
  present: {
    text: 'Gain $3. Lose 1 Nerve.',
    run: (c) => {
      c.gainCash(3);
      c.payNerve(1);
    },
  },
  future: {
    text: 'Take their strongest unit that costs 3 or less, if there’s room.',
    run: (c) => {
      const options = enemies(c).filter((u) => card(u.def).cost <= 3 && room(c, u.lane));
      const u = strongest(options, c);
      if (u) c.control(u, 0);
    },
  },
});

/** What Ja'Monte holds when his first night starts. */
export const START_TAROT = ['magician', 'priestess', 'wheel', 'star', 'tower'];
