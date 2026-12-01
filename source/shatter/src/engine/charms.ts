// Charms: picked one at a time between windows, up to level 3, lasting until the end of the chapel.
import type { Rng } from './rng';

export type CharmId = 'twin' | 'diamond' | 'kin' | 'prism' | 'iron' | 'rain' | 'springs' | 'fire' | 'big' | 'bell' | 'gold' | 'handful' | 'lantern' | 'sight';

export interface CharmDef {
  id: CharmId;
  name: string;
  /** What each level does, in a few words. */
  text: [string, string, string];
  color: string;
}

export const CHARMS: Record<CharmId, CharmDef> = {
  twin: {
    id: 'twin',
    name: 'Twin',
    text: ['A marble that breaks a pane splits in two, 1 time in 3.', 'Splits 2 times in 3.', 'Splits every time.'],
    color: '#ff86bf',
  },
  diamond: {
    id: 'diamond',
    name: 'Diamond',
    text: ['Marbles go straight through panes they break.', 'And 1 hit in 4 counts double.', 'And 1 hit in 2 counts double.'],
    color: '#a6d9ff',
  },
  kin: {
    id: 'kin',
    name: 'Kinship',
    text: ['A broken pane sends a spark to the nearest pane of its color.', 'Two sparks.', 'Three sparks.'],
    color: '#ffd43f',
  },
  prism: {
    id: 'prism',
    name: 'Prism',
    text: ['Your first marble bursts into 5 rainbow sparks on its first hit.', 'Your first 2 marbles do.', 'They burst into 7 sparks.'],
    color: '#b26aff',
  },
  iron: {
    id: 'iron',
    name: 'Iron',
    text: ['Every 4th marble hits twice as hard.', 'Every 3rd marble.', 'Every 2nd marble.'],
    color: '#9aa3c0',
  },
  rain: {
    id: 'rain',
    name: 'Glass Rain',
    text: ['A broken pane drops a piece that cracks the glass below.', 'Drops 2 pieces.', 'Drops 3 pieces.'],
    color: '#27c8dc',
  },
  springs: {
    id: 'springs',
    name: 'Springs',
    text: ['Half your marbles bounce off the floor once.', 'All of them bounce once.', 'All of them bounce twice.'],
    color: '#a8e85c',
  },
  fire: {
    id: 'fire',
    name: 'Firecracker',
    text: ['1 in 4 broken panes burst and crack their neighbors.', '1 in 2 burst.', '3 in 4 burst.'],
    color: '#ff9a2e',
  },
  big: {
    id: 'big',
    name: 'Big Marbles',
    text: ['Your marbles are bigger.', 'Bigger still.', 'As big as they get.'],
    color: '#f3f1ff',
  },
  bell: {
    id: 'bell',
    name: 'Great Bell',
    text: ['Every 40 hits in a volley, the bell cracks 6 panes.', 'Every 30 hits.', 'Every 20 hits.'],
    color: '#ffc6a1',
  },
  gold: {
    id: 'gold',
    name: 'Golden',
    text: ['Your last marble is gold: it hits three times as hard.', 'Your last 2 marbles.', 'Your last 3 marbles.'],
    color: '#ffc23f',
  },
  handful: {
    id: 'handful',
    name: 'Handful',
    text: ['+3 marbles.', '+3 more marbles.', '+3 more marbles.'],
    color: '#f03c58',
  },
  lantern: {
    id: 'lantern',
    name: 'Lantern',
    text: ['Marbles glow longer: 2 more hits before they fade.', '4 more hits.', '6 more hits.'],
    color: '#ffe4ad',
  },
  sight: {
    id: 'sight',
    name: 'Starsight',
    text: ['The aiming line shows 2 bounces.', 'It shows 3 bounces.', 'It shows 4 bounces.'],
    color: '#cfc0ff',
  },
};

export const CHARM_IDS = Object.keys(CHARMS) as CharmId[];
export const MAX_LEVEL = 3;

export type Charms = Partial<Record<CharmId, number>>;

export const lvl = (c: Charms, id: CharmId) => c[id] ?? 0;

/** Three different charms to choose from. Charms you have are offered as upgrades about a third of the time. */
export function offer(have: Charms, rng: Rng, n = 3): CharmId[] {
  const open = CHARM_IDS.filter((id) => lvl(have, id) < MAX_LEVEL);
  const owned = open.filter((id) => lvl(have, id) > 0);
  const fresh = open.filter((id) => lvl(have, id) === 0);
  const out: CharmId[] = [];
  while (out.length < n && (owned.length || fresh.length)) {
    const fromOwned = owned.length > 0 && (fresh.length === 0 || rng.chance(0.34));
    const pool = fromOwned ? owned : fresh;
    const id = pool.splice(rng.int(pool.length), 1)[0];
    out.push(id);
  }
  return out;
}
