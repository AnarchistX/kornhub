// Keepsakes: small things you carry through the night that bend the rules a little.
import type { CardDef, Ctx, Unit } from '../engine/types';

export interface RunLike {
  nerve: number;
  maxNerve: number;
  cash: number;
}

export interface Keepsake {
  id: string;
  name: string;
  text: string;
  flavor: string;
  motif: string;
  price: number;
  /** At the start of every fight. */
  start?: (c: Ctx) => void;
  /** Bonus Power for your units. */
  power?: (d: CardDef, u: Unit) => number;
  /** Changes what a $ cost comes to. */
  cash?: (n: number) => number;
  firstBreath?: number;
  firstDraw?: number;
  /** When one of your dead enters the table. */
  enter?: (c: Ctx, u: Unit) => void;
  /** After every fight you win. */
  afterFight?: (r: RunLike) => string | void;
  /** Whenever you arrive at a stop. */
  arrive?: (r: RunLike) => string | void;
}

const K: Record<string, Keepsake> = {};
const add = (k: Keepsake) => (K[k.id] = k);

export const keepsake = (id: string): Keepsake | undefined => K[id];
export const allKeepsakes = () => Object.values(K);

add({
  id: 'rosary',
  name: 'Grandma’s Rosary',
  text: 'Every fight starts with a corpse in each lane.',
  flavor: 'Fifty-nine beads. She wore three of them smooth.',
  motif: 'rosary',
  price: 95,
  start: (c) => {
    for (let l = 0; l < 3; l++) c.addCorpses(l, 1);
  },
});
add({
  id: 'pager',
  name: 'Motorola Pager',
  text: 'Draw an extra card on your first turn.',
  flavor: '911-911-911. It’s never good news.',
  motif: 'pager',
  price: 80,
  firstDraw: 1,
});
add({
  id: 'pork-belly',
  name: 'Lucky Pork Belly',
  text: 'Gain $6 after every fight you win.',
  flavor: 'One contract, 40,000 pounds, framed. Don’t ask where the pork is.',
  motif: 'hog',
  price: 85,
  afterFight: (r) => {
    r.cash += 6;
    return '+$6, lucky pork belly';
  },
});
add({
  id: 'zippo',
  name: 'Zippo',
  text: 'Your Wands dead have +1 Power.',
  flavor: 'Engraved: “Khe Sanh ’68.” It isn’t yours.',
  motif: 'lighter',
  price: 90,
  power: (d) => (d.suit === 'wands' ? 1 : 0),
});
add({
  id: 'transit-card',
  name: 'Transit Card',
  text: 'Heal 3 Nerve whenever you arrive at a stop.',
  flavor: 'Somebody wrote a phone number on the back. Nobody answers it.',
  motif: 'ticket',
  price: 80,
  arrive: (r) => {
    const h = Math.min(3, r.maxNerve - r.nerve);
    if (h > 0) {
      r.nerve += h;
      return `+${h} Nerve, transit card`;
    }
  },
});
add({
  id: 'fake-rolex',
  name: 'Fake Rolex',
  text: 'Your $ costs are $3 less.',
  flavor: 'From Maxwell Street. Keeps perfect time, if the time is wrong.',
  motif: 'watch',
  price: 90,
  cash: (n) => (n > 0 ? Math.max(0, n - 3) : n),
});
add({
  id: 'ticker',
  name: 'Ticker Tape',
  text: '+1 Breath on your first turn of every fight.',
  flavor: 'Up a sixteenth. Up an eighth. Up.',
  motif: 'ticker',
  price: 90,
  firstBreath: 1,
});
add({
  id: 'union-card',
  name: 'Union Card',
  text: 'Your dead enter with +1 Hold.',
  flavor: 'Local 1546. Paid up through 1994, dead or not.',
  motif: 'card',
  price: 95,
  enter: (c, u) => c.buff(u, 0, 1),
});
