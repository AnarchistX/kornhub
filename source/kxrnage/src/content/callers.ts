// Who calls Orion in the middle of a fight. The dead want help, and while you keep them on the
// line they help you back: every turn, their gift; every turn, their price in Nerve; and the line
// pays you by the minute. Hang up whenever you like.
import type { Ctx, Suit, Unit } from '../engine/types';

export interface CallerDef {
  id: string;
  name: string;
  who: string; // how they died, or who they were
  suit: Suit;
  motif: string;
  says: string; // the first thing they say
  gift: string; // what they do for you, every turn on the line
  tick: (c: Ctx) => void;
  price: number; // Nerve a turn
  wage: number; // $ a turn
}

const K: Record<string, CallerDef> = {};
const add = (k: CallerDef) => (K[k.id] = k);
export function caller(id: string): CallerDef {
  const k = K[id];
  if (!k) throw new Error(`no caller ${id}`);
  return k;
}
export const allCallers = () => Object.values(K);

const fronts = (c: Ctx, side: 0 | 1) => [0, 1, 2].map((l) => c.at(side, l, 0)).filter((u): u is Unit => !!u);
const strongest = (us: Unit[], c: Ctx) => us.slice().sort((a, b) => c.power(b) - c.power(a) || b.hold - a.hold)[0];

add({
  id: 'odom',
  name: 'Mrs. Odom',
  who: 'Drowned in her basement, April 1992',
  suit: 'cups',
  motif: 'drowned',
  says: 'Is this Orion? My son don’t eat. You tell him to eat.',
  gift: 'Drown their strongest front unit.',
  tick: (c) => {
    const u = strongest(
      fronts(c, 1).filter((x) => x.drowned === 0),
      c,
    );
    if (u) c.drown(u);
  },
  price: 1,
  wage: 2,
});
add({
  id: 'ray',
  name: 'Ray, from the Ford plant',
  who: 'Burned on the paint line, 1969',
  suit: 'wands',
  motif: 'burned',
  says: 'Thirty-one years. They said it was an accident. You tell me if it was an accident.',
  gift: 'Deal 1 to every enemy front unit.',
  tick: (c) => fronts(c, 1).forEach((u) => c.damage(u, 1)),
  price: 1,
  wage: 2,
});
add({
  id: 'boy',
  name: 'A boy from 66th Place',
  who: 'Shot, 1991. He won’t say his name.',
  suit: 'swords',
  motif: 'kid',
  says: 'Is my mama okay? Don’t tell her it was me calling.',
  gift: 'Mark their strongest unmarked unit (it takes double from strikes).',
  tick: (c) => {
    const u = strongest(
      c.units(1).filter((x) => !x.marked),
      c,
    );
    if (u) c.mark(u);
  },
  price: 1,
  wage: 2,
});
add({
  id: 'pruitt',
  name: 'Mr. Pruitt',
  who: 'Registered voter, 51st Ward, since 1952',
  suit: 'pentacles',
  motif: 'ballot',
  says: 'I’d like to know who I voted for. They won’t tell me.',
  gift: 'Gain 1 Breath.',
  tick: (c) => c.gainBreath(0, 1),
  price: 1,
  wage: 2,
});
add({
  id: 'operator',
  name: 'The operator',
  who: 'Illinois Bell, 1961',
  suit: 'none',
  motif: 'phone',
  says: 'Number, please. Number, please. Number, please.',
  gift: 'Draw 1.',
  tick: (c) => c.draw(0, 1),
  price: 1,
  wage: 2,
});
add({
  id: 'eastland',
  name: 'Mrs. Szymanski',
  who: 'The Eastland, July 24, 1915',
  suit: 'cups',
  motif: 'waves',
  says: 'We were going on a picnic. It rolled over at the dock. At the dock!',
  gift: 'Heal 2 Hold on each of your units.',
  tick: (c) => c.units(0).forEach((u) => c.heal(u, 2)),
  price: 1,
  wage: 2,
});
add({
  id: 'breather',
  name: 'A heavy breather',
  who: 'Unknown',
  suit: 'none',
  motif: 'phone',
  says: '…',
  gift: 'Nothing. He just breathes. The meter runs.',
  tick: () => {},
  price: 0,
  wage: 4,
});

/** The callers who ring in Ja'Monte's fights on his first night. */
export const NIGHT2_CALLERS = ['odom', 'ray', 'boy', 'pruitt', 'operator', 'eastland', 'breather'];
