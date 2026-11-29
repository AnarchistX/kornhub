// Every card in the first night: Kaz's deck, the dead you can raise, what the botánica sells,
// the Major Arcana, curses and tokens. Rules text says exactly what the code does.
import type { CardDef, Ctx, Side, Unit } from '../engine/types';

const C: Record<string, CardDef> = {};
const add = (d: CardDef) => (C[d.id] = d);

export function card(id: string): CardDef {
  const d = C[id];
  if (!d) throw new Error(`no card ${id}`);
  return d;
}
export const allCards = () => Object.values(C);
export const hasCard = (id: string) => !!C[id];

// helpers for effects
const room = (c: Ctx, side: Side, lane: number) => !c.at(side, lane, 0) || !c.at(side, lane, 1);
const fronts = (c: Ctx, side: Side) => [0, 1, 2].map((l) => c.at(side, l, 0)).filter((u): u is Unit => !!u);
const inLane = (c: Ctx, lane: number) => c.units().filter((u) => u.lane === lane);

// ---------------------------------------------------------------- Kaz

add({
  id: 'runner',
  name: 'Floor Runner',
  suit: 'pentacles',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: '',
  up: { power: 1 },
  rarity: 'starter',
  flavor: 'Ran orders in the bond pit for eleven years. Still running.',
  art: { motif: 'runner', red: 'tie', bg: 'grid' },
});
add({
  id: 'bagman',
  name: 'Bag Man',
  suit: 'pentacles',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 2,
  text: 'When this dies, gain $3.',
  upText: 'When this dies, gain $5.',
  rarity: 'starter',
  death: (c) => c.gainCash(c.up ? 5 : 3),
  flavor: 'Carrying something for somebody. You don’t ask.',
  art: { motif: 'bagman', red: 'bag' },
});
add({
  id: 'cold-call',
  name: 'Cold Call',
  suit: 'pentacles',
  kind: 'rite',
  cost: 1,
  target: 'anyUnit',
  text: 'Deal 2 to a unit.',
  upText: 'Deal 3 to a unit.',
  rarity: 'starter',
  play: (c) => c.target && c.damage(c.target, c.up ? 3 : 2),
  flavor: 'Hello, is this the widow of Mr.— hello?',
  art: { motif: 'phone', red: 'cord', bg: 'rays' },
});
add({
  id: 'margin',
  name: 'Margin',
  suit: 'pentacles',
  kind: 'rite',
  cost: 0,
  text: 'Gain 2 Breath. Next turn you have 2 less.',
  upText: 'Gain 3 Breath. Next turn you have 2 less.',
  rarity: 'starter',
  play: (c) => {
    c.gainBreath(c.side, c.up ? 3 : 2);
    c.owe(c.side, 2);
  },
  flavor: 'Borrowed time is still time.',
  art: { motif: 'hourglass', red: 'sand' },
});
add({
  id: 'grease',
  name: 'Grease',
  suit: 'pentacles',
  kind: 'rite',
  cost: 0,
  cash: 8,
  target: 'enemyUnit',
  text: 'Take an enemy unit that costs 2 or less.',
  upText: 'Take an enemy unit that costs 3 or less.',
  rarity: 'starter',
  can: (c) => !!c.target && card(c.target.def).cost <= (c.up ? 3 : 2) && room(c, c.side, c.target.lane),
  play: (c) => c.target && c.control(c.target, c.side),
  flavor: 'Everybody’s got a price. Most of them are low.',
  art: { motif: 'envelope', red: 'seal' },
});
add({
  id: 'tip-sheet',
  name: 'Tip Sheet',
  suit: 'pentacles',
  kind: 'rite',
  cost: 1,
  text: 'Draw 2. See their hand and their next turn.',
  upText: 'Draw 3. See their hand and their next turn.',
  rarity: 'starter',
  play: (c) => {
    c.draw(c.side, c.up ? 3 : 2);
    if (c.side === 0) c.reveal();
  },
  flavor: 'Pork bellies are going up. Pork bellies are always going up.',
  art: { motif: 'ticker', red: 'arrow', bg: 'grid' },
});
add({
  id: 'mr-breen',
  name: 'Mr. Breen',
  suit: 'pentacles',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 3,
  kw: ['restless'],
  text: '',
  up: { power: 1 },
  rarity: 'starter',
  flavor: 'Died on hold at 10:58 p.m. Still on hold.',
  art: { motif: 'oldman', red: 'eyes' },
});

// ---------------------------------------------------------------- the drowned (Cups)

add({
  id: 'drowned-temp',
  name: 'Drowned Temp',
  suit: 'cups',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  kw: ['drown'],
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'Worked the basement file room. Nobody remembers hiring her. Nobody remembers her leaving.',
  art: { motif: 'drowned', red: 'lips', bg: 'water' },
});
add({
  id: 'river-hand',
  name: 'River Hand',
  suit: 'cups',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  kw: ['drown'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'The river runs backwards. So does he.',
  art: { motif: 'hand', red: 'ring', bg: 'water' },
});
add({
  id: 'the-soaked',
  name: 'The Soaked',
  suit: 'cups',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 4,
  text: 'When this enters, Drown the enemy front unit in its lane.',
  up: { hold: 1 },
  rarity: 'enemy',
  play: (c) => {
    const u = c.at(c.other(), c.lane, 0);
    if (u) c.drown(u);
  },
  flavor: 'Keeps asking if this is Wacker.',
  art: { motif: 'drowned', extra: ['hat'], red: 'eyes', bg: 'water' },
});
add({
  id: 'undertow',
  name: 'Undertow',
  suit: 'cups',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Drown a unit. Draw a card.',
  upText: 'Drown a unit. Draw 2.',
  rarity: 'common',
  play: (c) => {
    if (c.target) c.drown(c.target);
    c.draw(c.side, c.up ? 2 : 1);
  },
  flavor: 'The river takes what it wants. Tonight it wants him.',
  art: { motif: 'waves', extra: ['hand'], red: 'hand', bg: 'water' },
});

// ---------------------------------------------------------------- the burned (Wands)

add({
  id: 'third-rail',
  name: 'Third Rail',
  suit: 'wands',
  kind: 'dead',
  cost: 2,
  power: 3,
  hold: 1,
  text: 'When this dies, deal 2 to every unit in its lane.',
  up: { hold: 1 },
  rarity: 'enemy',
  death: (c) => {
    for (const u of inLane(c, c.lane)) c.damage(u, 2);
  },
  flavor: 'Touched it on a dare in 1961. Still humming.',
  art: { motif: 'burned', extra: ['bolt'], red: 'spark', bg: 'fire' },
});
add({
  id: 'furnace-boy',
  name: 'Furnace Boy',
  suit: 'wands',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'Shovelled coal under the Rookery until the Rookery stopped needing him.',
  art: { motif: 'boy', extra: ['shovel'], red: 'coal', bg: 'fire' },
});
add({
  id: 'ash-widow',
  name: 'Ash Widow',
  suit: 'wands',
  kind: 'dead',
  cost: 3,
  power: 2,
  hold: 4,
  text: 'At the end of your turn, deal 1 to every enemy front unit.',
  up: { hold: 1 },
  rarity: 'enemy',
  endTurn: (c) => {
    for (const u of fronts(c, c.other())) c.damage(u, 1);
  },
  flavor: '1871. She’s still looking for the house.',
  art: { motif: 'widow', red: 'veil', bg: 'fire' },
});
add({
  id: 'cinders',
  name: 'Cinders',
  suit: 'wands',
  kind: 'rite',
  cost: 2,
  target: 'enemyUnit',
  text: 'Deal 3 to a unit and 1 to the units beside it.',
  upText: 'Deal 4 to a unit and 2 to the units beside it.',
  rarity: 'common',
  play: (c) => {
    const t = c.target;
    if (!t) return;
    const side = t.side;
    const rank = t.rank;
    const lane = t.lane;
    c.damage(t, c.up ? 4 : 3);
    for (const dl of [-1, 1]) {
      const n = c.at(side, lane + dl, rank);
      if (n) c.damage(n, c.up ? 2 : 1);
    }
  },
  flavor: '1871 never really went out.',
  art: { motif: 'flame', red: 'ember', bg: 'fire' },
});

// ---------------------------------------------------------------- the slain (Swords)

add({
  id: 'alley-shiv',
  name: 'Alley Shiv',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  kw: ['pierce'],
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'The Outfit sends its regards. Also this.',
  art: { motif: 'knife', red: 'blade', bg: 'bars' },
});
add({
  id: 'tunnel-rat',
  name: 'Tunnel Rat',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 1,
  text: 'When this enters the front, a Rat follows it into the space behind.',
  up: { power: 1 },
  rarity: 'enemy',
  play: (c) => {
    if (c.self && c.self.rank === 0 && !c.at(c.side, c.lane, 1)) c.summon('rat', c.side, c.lane, 1);
  },
  flavor: 'There are more. There are always more.',
  art: { motif: 'rat', red: 'eyes', bg: 'grid' },
});
add({
  // you, as the dead see you: what's left when your Nerve runs out
  id: 'kaz',
  name: 'Teddy Kaczmarek',
  suit: 'pentacles',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 5,
  text: 'Whoever holds this card makes $1 whenever one of theirs goes down.',
  rarity: 'token',
  token: true,
  raise: false,
  flavor: 'Broker. Reader. Somebody else’s now.',
  art: { motif: 'kaz', red: 'cig', bg: 'rays' },
});
add({
  id: 'rat',
  name: 'Rat',
  suit: 'swords',
  kind: 'dead',
  cost: 0,
  power: 1,
  hold: 1,
  text: '',
  rarity: 'token',
  token: true,
  raise: false,
  flavor: 'One of the more.',
  art: { motif: 'rat', red: 'eyes' },
});
add({
  id: 'hit-man',
  name: 'Retired Hit Man',
  suit: 'swords',
  kind: 'dead',
  cost: 3,
  power: 4,
  hold: 2,
  kw: ['marker'],
  text: 'Marks what it strikes.',
  up: { hold: 2 },
  rarity: 'enemy',
  flavor: 'Retired in 1979. Into the river, mostly.',
  art: { motif: 'fedora', extra: ['knife'], red: 'band' },
});
add({
  id: 'goofer-dust',
  name: 'Goofer Dust',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Mark a unit. Draw a card.',
  upText: 'Mark a unit. Draw 2.',
  rarity: 'common',
  play: (c) => {
    if (c.target) c.mark(c.target);
    c.draw(c.side, c.up ? 2 : 1);
  },
  flavor: 'Graveyard dirt. Ask for it by name.',
  art: { motif: 'grave', red: 'dust' },
});

// ---------------------------------------------------------------- the bought (Pentacles)

add({
  id: 'ward-voter',
  name: 'Ward Voter',
  suit: 'pentacles',
  kind: 'dead',
  cost: 0,
  power: 1,
  hold: 1,
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'Votes early. Votes often. Votes dead.',
  art: { motif: 'ballot', red: 'x' },
});
add({
  id: 'floor-trader',
  name: 'Dead Floor Trader',
  suit: 'pentacles',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 2,
  kw: ['reach'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Screams bids from the back of the pit. Still on the clock.',
  art: { motif: 'trader', red: 'jacket', bg: 'grid' },
});
add({
  id: 'precinct-worker',
  name: 'Precinct Worker',
  suit: 'pentacles',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 3,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'enemy',
  flavor: 'Knocks on doors. Your door. At 3 a.m.',
  art: { motif: 'clipboard', red: 'button' },
});

// ---------------------------------------------------------------- the city

add({
  id: 'wacker-thing',
  name: 'Lower Wacker Thing',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 0,
  hold: 5,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'enemy',
  flavor: 'The city keeps things down here.',
  art: { motif: 'eye', extra: ['tentacles'], red: 'iris', bg: 'arch' },
});
add({
  id: 'hot-dog-man',
  name: 'Hot Dog Man',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  text: 'Whenever anyone plays a rite, this gets +1 Power.',
  up: { hold: 1 },
  rarity: 'enemy',
  onRite: (c) => c.self && c.buff(c.self, 1, 0),
  flavor: 'No ketchup. He was very clear about the ketchup.',
  art: { motif: 'hotdog', red: 'sign' },
});
add({
  id: 'stockyard-hog',
  name: 'Stockyard Hog',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  feed: 1,
  power: 3,
  hold: 3,
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Hog Butcher for the World. The hogs remember.',
  art: { motif: 'hog', red: 'eye' },
});
add({
  id: 'carcass',
  name: 'Carcass',
  suit: 'none',
  kind: 'dead',
  cost: 3,
  feed: 1,
  power: 1,
  hold: 6,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'enemy',
  flavor: 'On the hook since the yards closed in ’71.',
  art: { motif: 'carcass', red: 'meat' },
});
add({
  id: 'kill-floor-man',
  name: 'Kill Floor Man',
  suit: 'none',
  kind: 'dead',
  cost: 4,
  feed: 2,
  power: 5,
  hold: 4,
  text: 'When this kills a unit, an extra corpse falls in its lane.',
  up: { hold: 2 },
  rarity: 'enemy',
  kill: (c) => c.addCorpses(c.lane, 1),
  flavor: 'Forty years on the kill floor. Nobody told him to stop.',
  art: { motif: 'butcher', red: 'apron' },
});
add({
  id: 'the-butcher',
  name: 'Hog Butcher for the World',
  suit: 'none',
  kind: 'dead',
  cost: 5,
  feed: 3,
  power: 6,
  hold: 7,
  text: 'When this strikes, deal 2 to the enemy front units in the lanes beside it.',
  up: { hold: 3 },
  rarity: 'boss',
  strike: (c) => {
    for (const dl of [-1, 1]) {
      const u = c.at(c.other(), c.lane + dl, 0);
      if (u) c.damage(u, 2);
    }
  },
  flavor: '“Hog Butcher for the World, Tool Maker, Stacker of Wheat.” — Carl Sandburg, 1914',
  art: { motif: 'butcher', extra: ['cleaver', 'hog'], red: 'apron', bg: 'rays' },
});

// enemy rites
add({
  id: 'patronage',
  name: 'Patronage',
  suit: 'pentacles',
  kind: 'rite',
  cost: 2,
  text: 'Give each of your units +1 Power and +1 Hold.',
  rarity: 'elite',
  can: (c) => c.units(c.side).length > 0,
  play: (c) => {
    for (const u of c.units(c.side)) c.buff(u, 1, 1);
  },
  flavor: 'Jobs for the boys. Even the dead ones.',
  art: { motif: 'envelope', extra: ['coin'], red: 'seal' },
});
add({
  id: 'get-out-the-vote',
  name: 'Get Out the Vote',
  suit: 'pentacles',
  kind: 'rite',
  cost: 2,
  text: 'Two Ward Voters fill your empty spaces.',
  rarity: 'elite',
  can: (c) => [0, 1, 2].some((l) => room(c, c.side, l)),
  play: (c) => {
    let n = 2;
    for (let l = 0; l < 3 && n > 0; l++)
      while (n > 0 && room(c, c.side, l)) {
        c.summon('ward-voter', c.side, l);
        n--;
      }
  },
  flavor: 'The 51st Ward turns out. It always turns out.',
  art: { motif: 'ballot', extra: ['skull'], red: 'x' },
});
add({
  id: 'envelope',
  name: 'Envelope',
  suit: 'pentacles',
  kind: 'rite',
  cost: 2,
  target: 'enemyUnit',
  text: 'Take an enemy unit that costs 2 or less.',
  rarity: 'elite',
  can: (c) => !!c.target && card(c.target.def).cost <= 2 && room(c, c.side, c.target.lane),
  play: (c) => c.target && c.control(c.target, c.side),
  flavor: 'Thick. Unmarked. Somebody else’s problem now.',
  art: { motif: 'envelope', red: 'seal' },
});
add({
  id: 'hook',
  name: 'Hook',
  suit: 'none',
  kind: 'rite',
  cost: 2,
  target: 'enemyUnit',
  text: 'Deal 4 to a unit. If it dies, an extra corpse falls in its lane.',
  rarity: 'boss',
  play: (c) => {
    const t = c.target;
    if (!t) return;
    const lane = t.lane;
    c.damage(t, 4);
    if (t.hold <= 0) c.addCorpses(lane, 1);
  },
  flavor: 'Hung up to drain.',
  art: { motif: 'hook', red: 'drip' },
});
add({
  id: 'render',
  name: 'Render',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  feed: 2,
  text: 'Heal 6 Nerve.',
  rarity: 'boss',
  can: (c) => c.f.r[c.side].nerve < c.f.r[c.side].maxNerve,
  play: (c) => c.healNerve(c.side, 6),
  flavor: 'Nothing goes to waste. Not the squeal, not you.',
  art: { motif: 'cauldron', red: 'fat', bg: 'fire' },
});

// ---------------------------------------------------------------- the botánica

add({
  id: 'saint-candle',
  name: 'Saint Candle',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  target: 'ownUnit',
  text: 'Give a unit +2 Hold.',
  upText: 'Give a unit +4 Hold.',
  rarity: 'common',
  play: (c) => c.target && c.buff(c.target, 0, c.up ? 4 : 2),
  flavor: 'St. Jude, patron of lost causes. $1.99.',
  art: { motif: 'candle', red: 'flame', bg: 'arch' },
});
add({
  id: 'black-salt',
  name: 'Black Salt',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'Deal 1 to every enemy front unit.',
  upText: 'Deal 1 to every enemy unit.',
  rarity: 'common',
  can: (c) => c.units(c.other()).length > 0,
  play: (c) => {
    const targets = c.up ? c.units(c.other()) : fronts(c, c.other());
    for (const u of targets) c.damage(u, 1);
  },
  flavor: 'Pour a line across the doorway. Hope it holds.',
  art: { motif: 'salt', red: 'label' },
});
add({
  id: 'war-water',
  name: 'War Water',
  suit: 'none',
  kind: 'rite',
  cost: 2,
  target: 'anyUnit',
  text: 'Deal 4 to a unit.',
  upText: 'Deal 6 to a unit.',
  rarity: 'common',
  play: (c) => c.target && c.damage(c.target, c.up ? 6 : 4),
  flavor: 'Rusty nails, swamp water, a grudge.',
  art: { motif: 'bottle', extra: ['nails'], red: 'water' },
});
add({
  id: 'lake-water',
  name: 'Blessed Lake Water',
  suit: 'cups',
  kind: 'rite',
  cost: 1,
  text: 'Heal 5 Nerve.',
  upText: 'Heal 8 Nerve.',
  rarity: 'common',
  can: (c) => c.f.r[c.side].nerve < c.f.r[c.side].maxNerve,
  play: (c) => c.healNerve(c.side, c.up ? 8 : 5),
  flavor: 'As seen on TV. Brother Lyle blessed it personally, by phone.',
  art: { motif: 'bottle', extra: ['waves'], red: 'label', bg: 'water' },
});
add({
  id: 'bone-rattle',
  name: 'Bone Rattle',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  feed: 2,
  target: 'ownSpace',
  text: 'A 2/2 Risen gets up in one of your empty spaces.',
  upText: 'A 3/3 Risen gets up in one of your empty spaces.',
  rarity: 'common',
  play: (c) => {
    const u = c.summon('risen', c.side, c.lane, c.rank);
    if (u) c.buff(u, c.up ? 2 : 1, c.up ? 2 : 1);
  },
  flavor: 'Shake it until something answers.',
  art: { motif: 'rattle', red: 'ribbon' },
});
add({
  id: 'risen',
  name: 'Risen',
  suit: 'none',
  kind: 'dead',
  cost: 0,
  power: 1,
  hold: 1,
  text: '',
  rarity: 'token',
  token: true,
  raise: false,
  flavor: 'Whoever it was.',
  art: { motif: 'skeleton', red: 'eyes' },
});
add({
  id: 'exhume',
  name: 'Exhume',
  suit: 'none',
  kind: 'rite',
  cost: 0,
  target: 'lane',
  text: 'Put 2 corpses in a lane.',
  upText: 'Put 3 corpses in a lane.',
  rarity: 'common',
  play: (c) => c.addCorpses(c.lane, c.up ? 3 : 2),
  flavor: 'Lincoln Park has plenty. Nobody’s counting.',
  art: { motif: 'shovel', extra: ['skull'], red: 'soil' },
});
add({
  id: 'stop-loss',
  name: 'Stop Loss',
  suit: 'pentacles',
  kind: 'rite',
  cost: 1,
  target: 'ownUnit',
  text: 'Return one of your units to your hand. Gain 1 Breath.',
  upText: 'Return one of your units to your hand. Gain 2 Breath.',
  rarity: 'common',
  play: (c) => {
    if (c.target) c.bounce(c.target);
    c.gainBreath(c.side, c.up ? 2 : 1);
  },
  flavor: 'Get out while you’re only ruined.',
  art: { motif: 'hand', extra: ['card'], red: 'line' },
});
add({
  id: 'short-sale',
  name: 'Short Sale',
  suit: 'pentacles',
  kind: 'rite',
  cost: 0,
  cash: 4,
  target: 'enemyUnit',
  text: 'Mark a unit. When it dies, gain $10.',
  upText: 'Mark a unit. When it dies, gain $15.',
  rarity: 'uncommon',
  play: (c) => {
    if (!c.target) return;
    c.mark(c.target);
    c.f.shorts = [...(c.f.shorts ?? []), { uid: c.target.uid, pay: c.up ? 15 : 10 }];
  },
  flavor: 'Bet against it. Then help it along.',
  art: { motif: 'arrow-down', extra: ['coin'], red: 'arrow' },
});
add({
  id: 'dead-cat-bounce',
  name: 'Dead Cat Bounce',
  suit: 'pentacles',
  kind: 'rite',
  cost: 1,
  text: 'Return a dead card from your discard pile to your hand. Draw a card.',
  upText: 'Return a dead card from your discard pile to your hand. Draw 2.',
  rarity: 'common',
  can: (c) => c.f.r[c.side].discard.some((x) => card(x.def).kind === 'dead'),
  play: (c) => {
    c.recall(c.side, (d) => d.kind === 'dead');
    c.draw(c.side, c.up ? 2 : 1);
  },
  flavor: 'Even a dead cat bounces, if you drop it from high enough.',
  art: { motif: 'cat', red: 'eyes' },
});
add({
  id: 'insider-trading',
  name: 'Insider Trading',
  suit: 'pentacles',
  kind: 'rite',
  cost: 0,
  cash: 10,
  text: 'Draw 2. See their hand and their next turn.',
  upText: 'Draw 3. See their hand and their next turn.',
  rarity: 'uncommon',
  play: (c) => {
    c.draw(c.side, c.up ? 3 : 2);
    if (c.side === 0) c.reveal();
  },
  flavor: 'You didn’t hear it from me. You didn’t hear it at all.',
  art: { motif: 'eye', extra: ['ticker'], red: 'iris' },
});
add({
  id: 'hostile-takeover',
  name: 'Hostile Takeover',
  suit: 'pentacles',
  kind: 'rite',
  cost: 2,
  cash: 12,
  target: 'enemyUnit',
  text: 'Take an enemy unit that costs 4 or less.',
  upText: 'Take any enemy unit.',
  rarity: 'rare',
  can: (c) => !!c.target && (c.up || card(c.target.def).cost <= 4) && room(c, c.side, c.target.lane),
  play: (c) => c.target && c.control(c.target, c.side),
  flavor: 'We’re not buying the company. We’re buying you.',
  art: { motif: 'puppet', red: 'strings' },
});
add({
  id: 'offering',
  name: 'Offering',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  target: 'ownUnit',
  text: 'Give a unit +1/+1 for each corpse in its lane (up to 3).',
  upText: 'Give a unit +1/+1 for each corpse in its lane (up to 5).',
  rarity: 'uncommon',
  can: (c) => !!c.target && c.f.lanes[c.target.lane].corpses > 0,
  play: (c) => {
    if (!c.target) return;
    const n = Math.min(c.up ? 5 : 3, c.f.lanes[c.target.lane].corpses);
    c.buff(c.target, n, n);
  },
  flavor: 'Bread, a cigarette, a photograph. Something they liked.',
  art: { motif: 'candle', extra: ['skull', 'flowers'], red: 'flowers' },
});
add({
  id: 'botanica-saint',
  name: 'Botánica Saint',
  suit: 'none',
  kind: 'dead',
  cost: 3,
  power: 2,
  hold: 5,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'uncommon',
  flavor: 'Plaster saint from the window display. Weeps on Fridays.',
  art: { motif: 'saint', red: 'tears', bg: 'arch' },
});
add({
  id: 'night-pharmacist',
  name: 'Night Pharmacist',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 3,
  text: 'In the back: at the end of your turn, heal the unit in front of this 2.',
  upText: 'In the back: at the end of your turn, heal the unit in front of this 3.',
  rarity: 'common',
  endTurn: (c) => {
    if (!c.self || c.self.rank !== 1) return;
    const u = c.at(c.side, c.lane, 0);
    if (u) c.heal(u, c.up ? 3 : 2);
  },
  flavor: 'Open all night. Doesn’t ask what it’s for.',
  art: { motif: 'bottle', extra: ['pills'], red: 'label' },
});
add({
  id: 'repo-man',
  name: 'Repo Man',
  suit: 'pentacles',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 3,
  text: 'When this enters, gain $3.',
  upText: 'When this enters, gain $6.',
  rarity: 'common',
  play: (c) => c.gainCash(c.up ? 6 : 3),
  flavor: 'Your car. Your couch. Your soul, eventually.',
  art: { motif: 'man', extra: ['keys'], red: 'keys' },
});
add({
  id: 'el-conductor',
  name: 'El Conductor',
  suit: 'none',
  kind: 'dead',
  cost: 3,
  power: 2,
  hold: 4,
  kw: ['reach'],
  text: '',
  up: { power: 1 },
  rarity: 'uncommon',
  flavor: 'Next stop: you.',
  art: { motif: 'conductor', red: 'lamp' },
});
add({
  id: 'mob-accountant',
  name: 'Mob Accountant',
  suit: 'pentacles',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 2,
  text: 'At the end of your turn, gain $1.',
  upText: 'At the end of your turn, gain $2.',
  rarity: 'uncommon',
  endTurn: (c) => c.gainCash(c.up ? 2 : 1),
  flavor: 'Keeps two sets of books. Both are wrong.',
  art: { motif: 'ledger', red: 'ink' },
});

// ---------------------------------------------------------------- the Major Arcana

add({
  id: 'judgement',
  name: 'Judgement',
  numeral: 'XX',
  suit: 'major',
  kind: 'rite',
  cost: 4,
  text: 'Every corpse rises as your 1/1 Risen, filling your empty spaces in its lane.',
  upText: 'Every corpse rises as your 2/2 Risen, filling your empty spaces in its lane.',
  rarity: 'arcana',
  can: (c) => c.f.lanes.some((l, i) => l.corpses > 0 && room(c, c.side, i)),
  play: (c) => {
    for (let lane = 0; lane < 3; lane++)
      while (c.f.lanes[lane].corpses > 0 && room(c, c.side, lane)) {
        c.takeCorpses(lane, 1);
        const u = c.summon('risen', c.side, lane);
        if (u && c.up) c.buff(u, 1, 1);
      }
  },
  flavor: 'The Flood. April 13, 1992. The river went in. Something came out.',
  art: { motif: 'flood', extra: ['skull'], red: 'sun', bg: 'water' },
});
add({
  id: 'tower',
  name: 'The Tower',
  numeral: 'XVI',
  suit: 'major',
  kind: 'rite',
  cost: 4,
  target: 'lane',
  text: 'Destroy every unit in a lane, on both sides.',
  upText: 'Destroy every enemy unit in a lane.',
  rarity: 'arcana',
  can: (c) => inLane(c, c.lane).length > 0,
  play: (c) => {
    for (const u of inLane(c, c.lane)) if (!c.up || u.side !== c.side) c.destroy(u);
  },
  flavor: 'The Sears Tower. 1,450 feet. On a clear night you can see four states and every one of the dead.',
  art: { motif: 'tower', red: 'lightning', bg: 'stars' },
});
add({
  id: 'devil',
  name: 'The Devil',
  numeral: 'XV',
  suit: 'major',
  kind: 'rite',
  cost: 1,
  cash: 15,
  target: 'enemyUnit',
  text: 'Take any enemy unit.',
  upText: 'Take any enemy unit. Draw a card.',
  rarity: 'arcana',
  can: (c) => !!c.target && room(c, c.side, c.target.lane),
  play: (c) => {
    if (c.target) c.control(c.target, c.side);
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'The Exchange. Under the trading floor there’s a second pit.',
  art: { motif: 'ceres', red: 'eyes', bg: 'rays' },
});
add({
  id: 'wheel',
  name: 'Wheel of Fortune',
  numeral: 'X',
  suit: 'major',
  kind: 'rite',
  cost: 1,
  text: 'Shuffle your hand into your deck. Draw that many plus 2. Gain 1 Breath.',
  upText: 'Shuffle your hand into your deck. Draw that many plus 3. Gain 2 Breath.',
  rarity: 'arcana',
  play: (c) => {
    const r = c.f.r[c.side];
    const n = r.hand.length;
    r.deck.push(...r.hand.splice(0));
    for (let i = r.deck.length - 1; i > 0; i--) {
      const j = Math.floor(c.rnd() * (i + 1));
      [r.deck[i], r.deck[j]] = [r.deck[j], r.deck[i]];
    }
    c.draw(c.side, n + (c.up ? 3 : 2));
    c.gainBreath(c.side, c.up ? 2 : 1);
  },
  flavor: 'Built for the 1893 World’s Fair. Round and round, and so are they.',
  art: { motif: 'wheel', red: 'cars', bg: 'stars' },
});

// ---------------------------------------------------------------- curses

add({
  id: 'debt',
  name: 'Debt',
  suit: 'pentacles',
  kind: 'curse',
  cost: 0,
  text: 'Can’t be played. While it’s in your hand, you lose $2 at the end of your turn.',
  rarity: 'curse',
  held: (c) => c.gainCash(-2),
  flavor: 'Compounded daily.',
  art: { motif: 'chain', red: 'lock' },
});
add({
  id: 'haunting',
  name: 'A Haunting',
  suit: 'none',
  kind: 'curse',
  cost: 0,
  text: 'Can’t be played. Takes up space.',
  rarity: 'curse',
  flavor: 'It’s your mother. It’s always your mother.',
  art: { motif: 'ghost', red: 'mouth' },
});

// ---------------------------------------------------------------- pools

export const STARTER: Record<string, string[]> = {
  kaz: ['runner', 'runner', 'runner', 'bagman', 'bagman', 'cold-call', 'cold-call', 'margin', 'grease', 'tip-sheet', 'mr-breen'],
};

/** What the botánica stocks, by rarity. */
export const SHOP_POOL = allCards().filter((d) => ['common', 'uncommon', 'rare'].includes(d.rarity) && !d.token);
export const ARCANA = allCards().filter((d) => d.rarity === 'arcana');
