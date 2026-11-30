// Every card in the story so far: each reader's deck, the dead you can raise, what the botánicas sell,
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

// ---------------------------------------------------------------- Ja'Monte

add({
  id: 'night-caller',
  name: 'Night Caller',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: '',
  up: { power: 1 },
  rarity: 'starter',
  who: 'jamonte',
  flavor: 'Calls at 2:10 every night. Never says anything. Never hangs up first.',
  art: { motif: 'caller', red: 'cord', bg: 'rays' },
});
add({
  id: 'lonely-heart',
  name: 'Lonely Heart',
  suit: 'cups',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  text: 'When this dies, heal 2 Nerve.',
  upText: 'When this dies, heal 4 Nerve.',
  rarity: 'starter',
  who: 'jamonte',
  death: (c) => c.healNerve(c.side, c.up ? 4 : 2),
  flavor: 'Calls about her husband. He’s been gone since 1971. So has she.',
  art: { motif: 'widow', red: 'heart', bg: 'arch' },
});
add({
  id: 'collect-call',
  name: 'Collect Call',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  target: 'anyUnit',
  text: 'Deal 2 to a unit. If it dies, gain $2.',
  upText: 'Deal 3 to a unit. If it dies, gain $2.',
  rarity: 'starter',
  who: 'jamonte',
  play: (c) => {
    if (!c.target) return;
    c.damage(c.target, c.up ? 3 : 2);
    if (c.target.hold <= 0) c.gainCash(2);
  },
  flavor: 'Will you accept the charges?',
  art: { motif: 'phone', red: 'cord', bg: 'rays' },
});
add({
  id: 'hold-music',
  name: 'Hold Music',
  suit: 'cups',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Drown a unit: it can’t strike on its next turn. Draw 1.',
  upText: 'Drown a unit: it can’t strike on its next turn. Draw 2.',
  rarity: 'starter',
  who: 'jamonte',
  play: (c) => {
    if (c.target) c.drown(c.target);
    c.draw(c.side, c.up ? 2 : 1);
  },
  flavor: 'Your call is important to us. Your call is important to us. Your call is',
  art: { motif: 'record', red: 'label', bg: 'plain' },
});
add({
  id: 'cold-reading',
  name: 'Cold Reading',
  suit: 'none',
  kind: 'rite',
  cost: 0,
  text: 'Draw 2. Lose 1 Nerve.',
  upText: 'Draw 3. Lose 1 Nerve.',
  rarity: 'starter',
  who: 'jamonte',
  play: (c) => {
    c.draw(c.side, c.up ? 3 : 2);
    c.payNerve(1);
  },
  flavor: 'Library book, page 41: say something true about everybody. Everybody misses somebody.',
  art: { motif: 'eye', red: 'iris', bg: 'stars' },
});
add({
  id: 'orion',
  name: 'Orion',
  suit: 'none',
  kind: 'dead',
  cost: 3,
  power: 2,
  hold: 4,
  kw: ['reach'],
  text: 'While this is on the table, your calls cost no Nerve.',
  up: { power: 1 },
  rarity: 'starter',
  who: 'jamonte',
  flavor: 'Orion sees all. Orion has an accounting midterm at nine.',
  art: { motif: 'orion', red: 'belt', bg: 'stars' },
});
add({
  id: 'accounting',
  name: 'Accounting 201',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'Gain $3. Draw 1.',
  upText: 'Gain $5. Draw 1.',
  rarity: 'starter',
  who: 'jamonte',
  play: (c) => {
    c.gainCash(c.up ? 5 : 3);
    c.draw(c.side, 1);
  },
  flavor: 'Debits on the left. He has a midterm at nine and a reading at 3:40.',
  art: { motif: 'ledger', red: 'figures', bg: 'grid' },
});
add({
  id: 'jamonte',
  name: 'Ja’Monte Washington',
  suit: 'major',
  kind: 'dead',
  cost: 3,
  power: 2,
  hold: 5,
  kw: ['reach'],
  text: 'Whoever holds this card sees what’s coming.',
  rarity: 'token',
  token: true,
  raise: false,
  flavor: 'Psychic. Accounting major. Somebody else’s now.',
  art: { motif: 'orion', red: 'belt', bg: 'stars' },
});

// what the spiritual supply on 63rd sells him
add({
  id: 'third-eye',
  name: 'Third Eye',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'See their hand. Draw 2.',
  upText: 'See their hand. Draw 3.',
  rarity: 'common',
  who: 'jamonte',
  play: (c) => {
    if (c.side === 0) c.reveal();
    c.draw(c.side, c.up ? 3 : 2);
  },
  flavor: 'Nana said everybody has one. Most people keep it shut.',
  art: { motif: 'eye', red: 'iris', bg: 'rays' },
});
add({
  id: 'party-line',
  name: 'Party Line',
  suit: 'none',
  kind: 'rite',
  cost: 0,
  text: 'If the line is free, the phone rings now. Draw 1.',
  upText: 'If the line is free, the phone rings now. Draw 2.',
  rarity: 'common',
  who: 'jamonte',
  play: (c) => {
    c.ring();
    c.draw(c.side, c.up ? 2 : 1);
  },
  flavor: 'Four families on one line in 1948. Three of them are still on it.',
  art: { motif: 'phone', extra: ['ghost'], red: 'cord' },
});
add({
  id: 'speed-dial',
  name: 'Speed Dial',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'Whoever’s on the line gives their gift again, free.',
  upText: 'Whoever’s on the line gives their gift twice more, free.',
  rarity: 'uncommon',
  who: 'jamonte',
  can: (c) => !!c.f.call?.on,
  play: (c) => c.callAgain(c.up ? 2 : 1),
  flavor: 'Nana is 1. Mama is 2. The dead are everything after.',
  art: { motif: 'phone', red: 'dial', bg: 'grid' },
});
add({
  id: 'policy-slip',
  name: 'Policy Slip',
  suit: 'pentacles',
  kind: 'rite',
  cost: 0,
  text: 'Gain $2. One time in four, gain $12 instead.',
  upText: 'Gain $3. One time in three, gain $12 instead.',
  rarity: 'common',
  who: 'jamonte',
  play: (c) => c.gainCash(c.rnd() < (c.up ? 1 / 3 : 1 / 4) ? 12 : c.up ? 3 : 2),
  flavor: 'Dreamed of fish: play 4-11-44. Dreamed of the dead: play everything.',
  art: { motif: 'ticket', red: 'numbers', bg: 'grid' },
});
add({
  id: 'church-handkerchief',
  name: 'Church Handkerchief',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'Heal 3 Nerve. Draw 1.',
  upText: 'Heal 5 Nerve. Draw 1.',
  rarity: 'common',
  who: 'jamonte',
  play: (c) => {
    c.healNerve(c.side, c.up ? 5 : 3);
    c.draw(c.side, 1);
  },
  flavor: 'Nana kept the cards wrapped in it. It still smells like Sunday.',
  art: { motif: 'card', extra: ['flowers'], red: 'lace', bg: 'arch' },
});
add({
  id: 'long-distance',
  name: 'Long Distance',
  suit: 'none',
  kind: 'rite',
  cost: 2,
  text: 'Deal 1 to their reader for every $2 the line has paid you this fight (up to 8).',
  upText: 'Deal 1 to their reader for every $2 the line has paid you this fight (up to 12).',
  rarity: 'rare',
  who: 'jamonte',
  play: (c) => c.hitReader(c.other(), Math.min(c.up ? 12 : 8, Math.floor((c.f.call?.paid ?? 0) / 2))),
  flavor: 'Mississippi to Chicago, collect, every Sunday, 1958 to 1987.',
  art: { motif: 'phone', extra: ['bolt'], red: 'cord', bg: 'stars' },
});
add({
  id: 'numbers-runner',
  name: 'Numbers Runner',
  suit: 'pentacles',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 2,
  text: 'When this dies, gain $4.',
  upText: 'When this dies, gain $6.',
  rarity: 'common',
  who: 'jamonte',
  death: (c) => c.gainCash(c.up ? 6 : 4),
  flavor: 'Ran slips for the policy wheel on 47th Street. The wheel still owes him.',
  art: { motif: 'fedora', extra: ['ticket'], red: 'slip' },
});
add({
  id: 'paperboy',
  name: 'Paperboy',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  kw: ['pierce'],
  text: '',
  up: { hold: 1 },
  rarity: 'common',
  who: 'jamonte',
  flavor: 'Threw the Defender onto every porch on Union Avenue, 1958. Still has your aim.',
  art: { motif: 'kid', extra: ['paper'], red: 'jacket' },
});
add({
  id: 'block-club',
  name: 'Block Club President',
  suit: 'none',
  kind: 'dead',
  cost: 3,
  power: 2,
  hold: 5,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'uncommon',
  who: 'jamonte',
  flavor: 'Nobody parks on her lawn. Nobody dies on her block without her permission.',
  art: { motif: 'widow', extra: ['keys'], red: 'hat', bg: 'arch' },
});
add({
  id: 'deacon',
  name: 'The Deacon',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 4,
  kw: ['restless'],
  text: '',
  up: { power: 1 },
  rarity: 'uncommon',
  who: 'jamonte',
  flavor: 'Ushered at the same church for forty years. Still ushering. Mind the step.',
  art: { motif: 'saint', red: 'tie', bg: 'arch' },
});
add({
  id: 'bluesman',
  name: 'Forty-Seventh Street Bluesman',
  suit: 'none',
  kind: 'dead',
  cost: 4,
  power: 3,
  hold: 5,
  text: 'When this enters, heal 2 Hold on each of your units and heal 2 Nerve.',
  upText: 'When this enters, heal 3 Hold on each of your units and heal 3 Nerve.',
  rarity: 'rare',
  who: 'jamonte',
  play: (c) => {
    for (const u of c.units(c.side)) if (u !== c.self) c.heal(u, c.up ? 3 : 2);
    c.healNerve(c.side, c.up ? 3 : 2);
  },
  flavor: 'Played every lounge on 47th Street. Plays them still, to whoever’s left.',
  art: { motif: 'guitar', red: 'strings', bg: 'rays' },
});

// ---------------------------------------------------------------- the dead of 63rd Street

// Line Two: the Orion office on Western Avenue
add({
  id: 'dial-tone',
  name: 'Dial Tone',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'A hum where a voice should be.',
  art: { motif: 'caller', red: 'cord', bg: 'plain' },
});
add({
  id: 'prank-caller',
  name: 'Prank Caller',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  text: 'When this dies, deal 1 to the other reader.',
  up: { hold: 1 },
  rarity: 'enemy',
  death: (c) => c.hitReader(c.other(), 1),
  flavor: 'Is your refrigerator running? Mine stopped in 1979.',
  art: { motif: 'kid', extra: ['phone'], red: 'grin' },
});
add({
  id: 'busy-signal',
  name: 'Busy Signal',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 0,
  hold: 4,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'enemy',
  flavor: 'Beep. Beep. Beep. Beep. Beep.',
  art: { motif: 'phone', red: 'x', bg: 'bars' },
});

// the 63rd Street Owl: the night bus
add({
  id: 'owl-driver',
  name: 'Owl Driver',
  suit: 'none',
  kind: 'dead',
  cost: 3,
  power: 2,
  hold: 4,
  kw: ['reach'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Thirty-one years on the 63. Never missed a stop. Never will.',
  art: { motif: 'bus', red: 'sign', bg: 'plain' },
});
add({
  id: 'standing-room',
  name: 'Standing Room',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Hold on to the strap. Hold on. Hold on.',
  art: { motif: 'man', extra: ['ticket'], red: 'strap' },
});
add({
  id: 'transfer',
  name: 'Transfer',
  suit: 'pentacles',
  kind: 'dead',
  cost: 0,
  power: 1,
  hold: 1,
  text: 'When this dies, its reader draws 1.',
  up: { hold: 1 },
  rarity: 'enemy',
  death: (c) => c.draw(c.side, 1),
  flavor: 'Good for two hours. Punched in 1953.',
  art: { motif: 'ticket', red: 'punch', bg: 'grid' },
});

// the currency exchange on 63rd and Damen
add({
  id: 'check-casher',
  name: 'Check Casher',
  suit: 'pentacles',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: 'When this dies, gain $2.',
  up: { power: 1 },
  rarity: 'enemy',
  death: (c) => c.gainCash(2),
  flavor: 'Two forms of ID, baby. The dead have one.',
  art: { motif: 'coin', extra: ['envelope'], red: 'stamp' },
});
add({
  id: 'money-order',
  name: 'Money Order',
  suit: 'pentacles',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'Made out to a man who died in 1974. Still good. Still good.',
  art: { motif: 'envelope', red: 'seal', bg: 'grid' },
});
add({
  id: 'payday',
  name: 'Payday',
  suit: 'pentacles',
  kind: 'rite',
  cost: 1,
  target: 'ownUnit',
  text: 'A unit of yours gets +1 Power and +1 Hold.',
  upText: 'A unit of yours gets +2 Power and +1 Hold.',
  rarity: 'enemy',
  play: (c) => c.target && c.buff(c.target, c.up ? 2 : 1, 1),
  flavor: 'First and fifteenth. The line goes round the block.',
  art: { motif: 'coin', red: 'x', bg: 'rays' },
});

// the 59th Street yards
add({
  id: 'switchman',
  name: 'Switchman',
  suit: 'wands',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  kw: ['reach'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Lost the arm in 1923. Kept the lantern.',
  art: { motif: 'conductor', extra: ['flame'], red: 'lantern', bg: 'fire' },
});
add({
  id: 'boxcar-man',
  name: 'Boxcar Man',
  suit: 'wands',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  kw: ['restless'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Rode up from Mississippi in 1941. Never got off the train.',
  art: { motif: 'man', extra: ['ticket'], red: 'bandana', bg: 'fire' },
});

// the Englewood Sears, closed 1976
add({
  id: 'display-dummy',
  name: 'Display Dummy',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 0,
  hold: 5,
  kw: ['guard'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Modelling the winter collection of 1958. Forever.',
  art: { motif: 'mannequin', red: 'scarf', bg: 'arch' },
});
add({
  id: 'floorwalker',
  name: 'Floorwalker',
  suit: 'swords',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 3,
  text: 'When this enters, it marks the other reader’s strongest unit.',
  up: { hold: 1 },
  rarity: 'enemy',
  play: (c) => {
    const us = c.units(c.other()).sort((a, b) => c.power(b) - c.power(a) || b.hold - a.hold);
    if (us[0]) c.mark(us[0]);
  },
  flavor: 'He saw you put that in your coat. He has been watching you since 1961.',
  art: { motif: 'fedora', extra: ['eye'], red: 'tie' },
});
add({
  id: 'christmas-shopper',
  name: 'Christmas Shopper',
  suit: 'none',
  kind: 'dead',
  cost: 0,
  power: 1,
  hold: 1,
  text: 'When this dies, add a corpse to its lane.',
  up: { power: 1 },
  rarity: 'enemy',
  death: (c) => c.addCorpses(c.lane, 1),
  flavor: 'Third in line since December 1958. The doors open at nine.',
  art: { motif: 'widow', extra: ['paper'], red: 'bow', bg: 'stars' },
});

// Lacy & Sons, funeral home
add({
  id: 'mourner',
  name: 'Mourner',
  suit: 'cups',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  kw: ['restless'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Has not stopped crying since 1962. Will not be consoled. Do not try.',
  art: { motif: 'widow', extra: ['flowers'], red: 'veil', bg: 'arch' },
});
add({
  id: 'pallbearer',
  name: 'Pallbearer',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  text: 'When this dies, each other unit of its reader’s gets +1 Hold.',
  up: { power: 1 },
  rarity: 'enemy',
  death: (c) => c.units(c.side).forEach((u) => c.buff(u, 0, 1)),
  flavor: 'There are always six. Count them. There are always six.',
  art: { motif: 'man', extra: ['grave'], red: 'gloves' },
});

// Madame Zora and the Zodiac Line
add({
  id: 'tea-leaves',
  name: 'Tea Leaves',
  suit: 'cups',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 3,
  text: '',
  up: { power: 1 },
  rarity: 'elite',
  flavor: 'Drowned in a cup of Lipton in 1964. Read her own fortune on the way down.',
  art: { motif: 'cauldron', red: 'leaves', bg: 'stars' },
});
add({
  id: 'star-sign',
  name: 'Star Sign',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 2,
  kw: ['reach'],
  text: '',
  up: { power: 1 },
  rarity: 'elite',
  flavor: 'A Scorpio. You could tell. Everybody could tell.',
  art: { motif: 'zora', red: 'star', bg: 'stars' },
});
add({
  id: 'retrograde',
  name: 'Retrograde',
  suit: 'none',
  kind: 'rite',
  cost: 2,
  text: 'Drown the other reader’s two strongest units: they can’t strike on their next turn.',
  upText: 'Drown the other reader’s three strongest units: they can’t strike on their next turn.',
  rarity: 'elite',
  play: (c) => {
    const us = c.units(c.other()).sort((a, b) => c.power(b) - c.power(a) || b.hold - a.hold);
    us.slice(0, c.up ? 3 : 2).forEach((u) => c.drown(u));
  },
  flavor: 'Mercury is in retrograde, baby. Nothing you send is getting through.',
  art: { motif: 'wheel', extra: ['eye'], red: 'arrow', bg: 'stars' },
});
add({
  id: 'rising-sign',
  name: 'Rising Sign',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  target: 'ownUnit',
  text: 'A unit of yours gets +2 Power and +2 Hold.',
  upText: 'A unit of yours gets +3 Power and +2 Hold.',
  rarity: 'elite',
  play: (c) => c.target && c.buff(c.target, c.up ? 3 : 2, 2),
  flavor: 'Leo rising. Of course.',
  art: { motif: 'hand', extra: ['eye'], red: 'palm', bg: 'rays' },
});

// the Castle at 63rd and Wallace
add({
  id: 'hotel-guest',
  name: 'Hotel Guest',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: '',
  up: { power: 1 },
  rarity: 'boss',
  flavor: 'Checked in for the World’s Fair, May 1893. Has not checked out.',
  art: { motif: 'ledger', extra: ['keys'], red: 'signature', bg: 'arch' },
});
add({
  id: 'druggist',
  name: 'The Druggist',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  text: 'When this enters, heal 2 Hold on each other unit of its reader’s.',
  up: { power: 1 },
  rarity: 'boss',
  play: (c) => c.units(c.side).forEach((u) => u !== c.self && c.heal(u, 2)),
  flavor: 'Ground floor of the hotel: a drugstore. Everything you could need to sleep.',
  art: { motif: 'pills', red: 'label', bg: 'grid' },
});
add({
  id: 'the-vault',
  name: 'The Vault',
  suit: 'none',
  kind: 'rite',
  cost: 2,
  text: 'Deal 1 to every unit of the other reader’s.',
  upText: 'Deal 2 to every unit of the other reader’s.',
  rarity: 'boss',
  play: (c) => c.units(c.other()).forEach((u) => c.damage(u, c.up ? 2 : 1)),
  flavor: 'Airtight. Soundproof. A gas line nobody asked about.',
  art: { motif: 'vault', extra: ['skull'], red: 'gas', bg: 'bars' },
});
add({
  id: 'the-doctor',
  name: 'The Doctor',
  suit: 'none',
  kind: 'dead',
  cost: 5,
  power: 4,
  hold: 8,
  text: 'At the end of its reader’s turn, deal 1 to every unit of the other reader’s.',
  rarity: 'boss',
  endTurn: (c) => c.units(c.other()).forEach((u) => c.damage(u, 1)),
  flavor: 'He built the hotel for the Fair. Every room had a door. Not every door had a room.',
  art: { motif: 'doctor', red: 'gloves', bg: 'rays' },
});

// ---------------------------------------------------------------- Lorraine

add({
  id: 'one-of-nineteen',
  name: 'One of the Nineteen',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: 'When this enters, gain 1 Evidence.',
  up: { power: 1 },
  rarity: 'starter',
  who: 'lorraine',
  play: (c) => c.side === 0 && c.gainEvidence(1),
  flavor: 'Case open since 1984. Rides in the back. Never complains about her driving.',
  art: { motif: 'ghost', red: 'x', bg: 'bars' },
});
add({
  id: 'case-fourteen',
  name: 'Case Fourteen',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  kw: ['pierce'],
  text: '',
  up: { hold: 1 },
  rarity: 'starter',
  who: 'lorraine',
  flavor: 'Male, about fifteen, 66th Place, 1991. He still won’t tell her his name.',
  art: { motif: 'kid', red: 'jacket', bg: 'bars' },
});
add({
  id: 'eddie-ruiz',
  name: 'Eddie Ruiz, Badge 7731',
  suit: 'swords',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 4,
  kw: ['guard'],
  text: '',
  up: { power: 1 },
  rarity: 'starter',
  who: 'lorraine',
  flavor: 'Her partner. Shot on Cermak Road, 1986. He still takes the passenger seat.',
  art: { motif: 'cop', red: 'badge', bg: 'rays' },
});
add({
  id: 'service-revolver',
  name: 'Service Revolver',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  target: 'anyUnit',
  text: 'Deal 2 to a unit, or 4 if it’s marked.',
  upText: 'Deal 3 to a unit, or 6 if it’s marked.',
  rarity: 'starter',
  who: 'lorraine',
  play: (c) => c.target && c.damage(c.target, (c.up ? 3 : 2) * (c.target.marked ? 2 : 1)),
  flavor: 'Smith & Wesson Model 10. Fired twice in nineteen years. Both times on the record.',
  art: { motif: 'revolver', red: 'flash', bg: 'rays' },
});
add({
  id: 'hard-questions',
  name: 'Hard Questions',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Mark a unit. See their hand. Gain 1 Evidence.',
  upText: 'Mark a unit. See their hand. Gain 2 Evidence.',
  rarity: 'starter',
  who: 'lorraine',
  play: (c) => {
    if (c.target) c.mark(c.target);
    if (c.side === 0) {
      c.reveal();
      c.gainEvidence(c.up ? 2 : 1);
    }
  },
  flavor: 'Where were you on the night of April 13th? Dead? Where were you before that?',
  art: { motif: 'lamp', red: 'bulb', bg: 'plain' },
});
add({
  id: 'warrant',
  name: 'Warrant',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  evidence: 3,
  target: 'enemyUnit',
  text: 'Costs 3 Evidence. Destroy a marked unit.',
  upText: 'Costs 3 Evidence. Destroy a marked unit. Draw 1.',
  rarity: 'starter',
  who: 'lorraine',
  can: (c) => !!c.target?.marked,
  play: (c) => {
    if (c.target) c.destroy(c.target);
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'Signed by a judge who owes her a favor, at 2 a.m., in his bathrobe.',
  art: { motif: 'paper', extra: ['badge'], red: 'seal' },
});
add({
  id: 'canvass',
  name: 'Canvass the Block',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  text: 'Draw 2. Gain 1 Evidence.',
  upText: 'Draw 3. Gain 1 Evidence.',
  rarity: 'starter',
  who: 'lorraine',
  play: (c) => {
    c.draw(c.side, c.up ? 3 : 2);
    if (c.side === 0) c.gainEvidence(1);
  },
  flavor: 'Nobody saw anything. Everybody saw something. The dead saw all of it.',
  art: { motif: 'eye', extra: ['keys'], red: 'iris', bg: 'grid' },
});
add({
  id: 'lorraine',
  name: 'Lorraine Bell',
  suit: 'swords',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 4,
  text: 'When this enters, mark their strongest unit.',
  rarity: 'token',
  token: true,
  raise: false,
  play: (c) => {
    const us = c.units(c.other()).sort((a, b) => c.power(b) - c.power(a) || b.hold - a.hold);
    if (us[0]) c.mark(us[0]);
  },
  flavor: 'Homicide, night watch. Nineteen open cases. Somebody else’s now.',
  art: { motif: 'detective', red: 'badge', bg: 'rays' },
});

// what the property room at Eleventh and State lets her sign out
add({
  id: 'indictment',
  name: 'Indictment',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  text: 'Spend all your Evidence: deal 2 to their reader for each.',
  upText: 'Spend all your Evidence: deal 3 to their reader for each.',
  rarity: 'rare',
  who: 'lorraine',
  can: (c) => c.evidence() > 0,
  play: (c) => {
    const n = c.evidence();
    c.gainEvidence(-n);
    c.hitReader(c.other(), n * (c.up ? 3 : 2));
  },
  flavor: 'The People of the State of Illinois versus whatever you are.',
  art: { motif: 'paper', extra: ['badge'], red: 'seal', bg: 'rays' },
});
add({
  id: 'lineup',
  name: 'Lineup',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  text: 'Mark their two strongest units. See their hand.',
  upText: 'Mark their three strongest units. See their hand.',
  rarity: 'common',
  who: 'lorraine',
  play: (c) => {
    const us = c.units(c.other()).sort((a, b) => c.power(b) - c.power(a) || b.hold - a.hold);
    us.slice(0, c.up ? 3 : 2).forEach((u) => c.mark(u));
    if (c.side === 0) c.reveal();
  },
  flavor: 'Number three, step forward. Number three, you don’t have a face. Step forward anyway.',
  art: { motif: 'man', extra: ['eye'], red: 'number', bg: 'bars' },
});
add({
  id: 'polygraph',
  name: 'Polygraph',
  suit: 'none',
  kind: 'rite',
  cost: 0,
  text: 'Gain 1 Evidence. Draw 1. Lose 1 Nerve.',
  upText: 'Gain 2 Evidence. Draw 1. Lose 1 Nerve.',
  rarity: 'common',
  who: 'lorraine',
  play: (c) => {
    c.gainEvidence(c.up ? 2 : 1);
    c.draw(c.side, 1);
    c.payNerve(1);
  },
  flavor: 'The needle doesn’t move for the dead. It moves for her.',
  art: { motif: 'ticker', red: 'arrow', bg: 'grid' },
});
add({
  id: 'k9',
  name: 'K-9 Unit',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 2,
  text: 'When this enters, mark their strongest unit.',
  up: { power: 1 },
  rarity: 'common',
  who: 'lorraine',
  play: (c) => {
    const us = c.units(c.other()).sort((a, b) => c.power(b) - c.power(a) || b.hold - a.hold);
    if (us[0]) c.mark(us[0]);
  },
  flavor: 'Duke. Retired 1979. Still finds them. Still won’t let go.',
  art: { motif: 'dog', red: 'collar', bg: 'grid' },
});
add({
  id: 'beat-cop',
  name: 'Beat Cop',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  text: '',
  up: { hold: 2 },
  rarity: 'common',
  who: 'lorraine',
  flavor: 'Walked Maxwell Street from 1951 to the day they found him in it.',
  art: { motif: 'cop', red: 'x', bg: 'plain' },
});
add({
  id: 'crime-lab',
  name: 'Crime Lab',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'Deal 2 to every marked enemy unit.',
  upText: 'Deal 3 to every marked enemy unit.',
  rarity: 'uncommon',
  who: 'lorraine',
  play: (c) =>
    c
      .units(c.other())
      .filter((u) => u.marked)
      .forEach((u) => c.damage(u, c.up ? 3 : 2)),
  flavor: 'Fingerprints on a man who hasn’t had fingers since 1957.',
  art: { motif: 'eye', extra: ['pills'], red: 'iris', bg: 'grid' },
});
add({
  id: 'coroner',
  name: 'The Night Coroner',
  suit: 'none',
  kind: 'dead',
  cost: 3,
  power: 1,
  hold: 5,
  text: 'Whenever a marked enemy unit dies, draw 1.',
  up: { power: 1 },
  rarity: 'uncommon',
  who: 'lorraine',
  onDeath: (c, dead) => {
    if (dead.side !== c.side && dead.marked) c.draw(c.side, 1);
  },
  flavor: 'Signs the certificates. Reads them back to the deceased, if they ask.',
  art: { motif: 'oldman', extra: ['tag'], red: 'tag', bg: 'arch' },
});
add({
  id: 'confession',
  name: 'Confession',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  evidence: 3,
  target: 'enemyUnit',
  text: 'Costs 3 Evidence. Take a marked unit, if there’s room on your side of its lane.',
  upText: 'Costs 3 Evidence. Take a marked unit, if there’s room on your side of its lane. Draw 1.',
  rarity: 'uncommon',
  who: 'lorraine',
  can: (c) => !!c.target?.marked && (!c.at(c.side, c.target.lane, 0) || !c.at(c.side, c.target.lane, 1)),
  play: (c) => {
    if (c.target) c.control(c.target, c.side);
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'They always want to talk, in the end. They just want somebody to hear it.',
  art: { motif: 'lamp', extra: ['hand'], red: 'bulb' },
});
add({
  id: 'cold-case',
  name: 'Cold Case',
  suit: 'swords',
  kind: 'dead',
  cost: 4,
  power: 4,
  hold: 5,
  kw: ['restless'],
  text: 'When this enters, gain 2 Evidence.',
  up: { power: 1 },
  rarity: 'rare',
  who: 'lorraine',
  play: (c) => c.side === 0 && c.gainEvidence(2),
  flavor: 'Opened 1959. Closed never. It has waited this long; it can wait for you to finish.',
  art: { motif: 'ghost', extra: ['paper'], red: 'x', bg: 'rays' },
});
add({
  id: 'stakeout',
  name: 'Stakeout',
  suit: 'none',
  kind: 'rite',
  cost: 0,
  text: 'Gain 2 Breath. Next turn you have 2 less.',
  upText: 'Gain 3 Breath. Next turn you have 2 less.',
  rarity: 'common',
  who: 'lorraine',
  play: (c) => {
    c.gainBreath(c.side, c.up ? 3 : 2);
    c.owe(c.side, 2);
  },
  flavor: 'Cold coffee, a thermos, a window that won’t roll all the way up.',
  art: { motif: 'hourglass', red: 'sand' },
});

// ---------------------------------------------------------------- the dead of the case

// the river at Wells Street
add({
  id: 'floater',
  name: 'Floater',
  suit: 'cups',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 3,
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Came up at the Wells Street Bridge. Dry as a bone, which a bone isn’t.',
  art: { motif: 'drowned', red: 'x', bg: 'water' },
});
add({
  id: 'bridge-tender',
  name: 'Bridge Tender',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 4,
  kw: ['guard'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Raised the Wells Street bridge for every ship since 1922. There aren’t any ships.',
  art: { motif: 'conductor', extra: ['keys'], red: 'lantern', bg: 'water' },
});

// Halvorsen Pike & Co.
add({
  id: 'cold-caller',
  name: 'Cold Caller',
  suit: 'pentacles',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: 'When this dies, its reader draws 1.',
  up: { power: 1 },
  rarity: 'enemy',
  death: (c) => c.draw(c.side, 1),
  flavor: 'Sold pork bellies to widows at Halvorsen Pike until his heart stopped mid-pitch.',
  art: { motif: 'trader', extra: ['phone'], red: 'tie' },
});
add({
  id: 'shredder',
  name: 'Shredder',
  suit: 'pentacles',
  kind: 'rite',
  cost: 1,
  text: 'The other reader loses 2 Evidence. Draw 1.',
  upText: 'The other reader loses 3 Evidence. Draw 1.',
  rarity: 'enemy',
  play: (c) => {
    c.gainEvidence(-(c.up ? 3 : 2));
    c.draw(c.side, 1);
  },
  flavor: 'Somebody fed the 1987 ledgers into it on Thursday night. It is still eating.',
  art: { motif: 'paper', extra: ['nails'], red: 'x' },
});

// the Cook County Morgue
add({
  id: 'john-doe',
  name: 'John Doe',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  kw: ['restless'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Drawer 14. Toe tag says DOE. He says it’s Dobrowski, but nobody writes it down.',
  art: { motif: 'skeleton', extra: ['tag'], red: 'tag' },
});
add({
  id: 'cold-drawer',
  name: 'Cold Drawer',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 0,
  hold: 5,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'enemy',
  flavor: 'Thirty-eight degrees. Always occupied. Never by the same one twice.',
  art: { motif: 'drawer', red: 'tag', bg: 'plain' },
});
add({
  id: 'autopsy',
  name: 'Autopsy',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Deal 2 to a unit and mark it.',
  upText: 'Deal 3 to a unit and mark it.',
  rarity: 'enemy',
  play: (c) => {
    if (!c.target) return;
    c.mark(c.target);
    c.damage(c.target, c.up ? 3 : 2);
  },
  flavor: 'Cause of death: yes.',
  art: { motif: 'knife', red: 'blade', bg: 'grid' },
});

// the lockup at Eleventh and State
add({
  id: 'drunk-tank',
  name: 'Drunk Tank',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 2,
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'Picked up on Division Street, New Year’s Eve, 1961. Still sleeping it off.',
  art: { motif: 'man', extra: ['bottle'], red: 'x' },
});
add({
  id: 'jailhouse-lawyer',
  name: 'Jailhouse Lawyer',
  suit: 'pentacles',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 3,
  text: 'When this enters, the other reader loses 1 Evidence.',
  up: { power: 1 },
  rarity: 'enemy',
  play: (c) => c.gainEvidence(-1),
  flavor: 'Knows his rights. Knows yours. Knows a loophole in being dead.',
  art: { motif: 'man', extra: ['paper'], red: 'tie' },
});

// Illinois Bell, Washington Street
add({
  id: 'night-operator',
  name: 'Night Operator',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 3,
  kw: ['reach'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Number, please. Number, please. She has connected every call this city made since 1948.',
  art: { motif: 'oldman', extra: ['phone'], red: 'cord' },
});

// Detective Sergeant Moran
add({
  id: 'billy-club',
  name: 'Billy Club',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Deal 2 to a unit and drown it.',
  upText: 'Deal 3 to a unit and drown it.',
  rarity: 'elite',
  play: (c) => {
    if (!c.target) return;
    c.drown(c.target);
    c.damage(c.target, c.up ? 3 : 2);
  },
  flavor: 'Resisting arrest. They’re all resisting arrest, if you ask him.',
  art: { motif: 'knife', red: 'x', bg: 'bars' },
});
add({
  id: 'lose-the-file',
  name: 'Lose the File',
  suit: 'pentacles',
  kind: 'rite',
  cost: 1,
  text: 'The other reader loses 2 Evidence. Draw 1.',
  upText: 'The other reader loses 3 Evidence. Draw 2.',
  rarity: 'elite',
  play: (c) => {
    c.gainEvidence(-(c.up ? 3 : 2));
    c.draw(c.side, c.up ? 2 : 1);
  },
  flavor: 'Misfiled. Water damage. A clerical error. Suicide.',
  art: { motif: 'paper', extra: ['flame'], red: 'x' },
});
add({
  id: 'informant',
  name: 'Informant',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 1,
  text: 'When this enters, mark the other reader’s strongest unit.',
  up: { hold: 1 },
  rarity: 'elite',
  play: (c) => {
    const us = c.units(c.other()).sort((a, b) => c.power(b) - c.power(a) || b.hold - a.hold);
    if (us[0]) c.mark(us[0]);
  },
  flavor: 'Talks to anybody with a twenty. Talks to Moran for free.',
  art: { motif: 'fedora', extra: ['eye'], red: 'x' },
});

// the Collector
add({
  id: 'red-jacket',
  name: 'Red Jacket',
  suit: 'pentacles',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  kw: ['pierce'],
  text: '',
  up: { hold: 1 },
  rarity: 'boss',
  flavor: 'A runner from a pit that isn’t on the floor plan. Fast. Faceless. Never off the clock.',
  art: { motif: 'redjacket', red: 'jacket', bg: 'rays' },
});
add({
  id: 'contract',
  name: 'Contract',
  suit: 'pentacles',
  kind: 'rite',
  cost: 1,
  text: 'Mark every unit of the other reader’s.',
  upText: 'Mark every unit of the other reader’s. Draw 1.',
  rarity: 'boss',
  play: (c) => {
    c.units(c.other()).forEach((u) => c.mark(u));
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'Signed in 1987, on a cocktail napkin, by a man who needed a favor. Due in full.',
  art: { motif: 'paper', extra: ['coin'], red: 'seal', bg: 'grid' },
});
add({
  id: 'the-collector',
  name: 'The Collector',
  suit: 'pentacles',
  kind: 'dead',
  cost: 5,
  power: 4,
  hold: 8,
  kw: ['reach'],
  text: 'When this enters, mark every unit of the other reader’s.',
  rarity: 'boss',
  play: (c) => c.units(c.other()).forEach((u) => c.mark(u)),
  flavor: 'He put Walter Halvorsen in the river on Thursday. He kept him dry as a courtesy.',
  art: { motif: 'redjacket', red: 'jacket', bg: 'water' },
});

// ---------------------------------------------------------------- Birdie

add({
  id: 'dead-fare',
  name: 'Dead Fare',
  suit: 'cups',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: 'When this enters, the meter goes up 1.',
  up: { power: 1 },
  rarity: 'starter',
  who: 'birdie',
  play: (c) => c.side === 0 && c.gainMeter(1),
  flavor: 'Flagged her down on Wacker. Wants 19 South Water Street. They all want 19 South Water Street.',
  art: { motif: 'fare', red: 'slip', bg: 'water' },
});
add({
  id: 'wet-man',
  name: 'The Wet Man',
  suit: 'cups',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  kw: ['drown'],
  text: '',
  up: { power: 1 },
  rarity: 'starter',
  who: 'birdie',
  flavor: 'Has ridden behind her every night since the Flood. Leaves the seat soaked. Tips in river stones.',
  art: { motif: 'drowned', extra: ['coin'], red: 'eyes', bg: 'water' },
});
add({
  id: 'angie',
  name: 'Angie Russo, Cab 412',
  suit: 'cups',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 4,
  kw: ['guard'],
  text: '',
  up: { power: 1 },
  rarity: 'starter',
  who: 'birdie',
  flavor: 'Drove the Lower Wacker loop for thirty years and went into the river at Wells in 1977. Still runs interference for her.',
  art: { motif: 'cabbie', red: 'cap', bg: 'rays' },
});
add({
  id: 'riptide',
  name: 'Riptide',
  suit: 'cups',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Drown a unit. If it’s in front and the space behind it is empty, drag it back there.',
  upText: 'Drown a unit and deal 1 to it. If it’s in front and the space behind it is empty, drag it back there.',
  rarity: 'starter',
  who: 'birdie',
  play: (c) => {
    if (!c.target) return;
    c.drown(c.target);
    c.drag(c.target);
    if (c.up) c.damage(c.target, 1);
  },
  flavor: 'The river runs backwards. So does everything in it.',
  art: { motif: 'waves', extra: ['coin'], red: 'hand' },
});
add({
  id: 'hit-and-run',
  name: 'Hit and Run',
  suit: 'cups',
  kind: 'rite',
  cost: 0,
  fare: 3,
  target: 'anyUnit',
  text: 'Costs 3 on the meter. Deal 4 to a unit.',
  upText: 'Costs 3 on the meter. Deal 6 to a unit.',
  rarity: 'starter',
  who: 'birdie',
  play: (c) => c.target && c.damage(c.target, c.up ? 6 : 4),
  flavor: 'She didn’t see a thing. Neither did he. He’s been dead since 1961.',
  art: { motif: 'cab', red: 'lights', bg: 'rays' },
});
add({
  id: 'radio-call',
  name: 'Radio Call',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'Draw 2. You can drive one more time this turn.',
  upText: 'Draw 3. You can drive one more time this turn.',
  rarity: 'starter',
  who: 'birdie',
  play: (c) => {
    c.draw(c.side, c.up ? 3 : 2);
    c.moreDrives(1);
  },
  flavor: 'Eleven-eighty-seven, pick up at the Drake. Birdie, honey, it’s Marv. Pick up at the Drake.',
  art: { motif: 'radio', red: 'light', bg: 'grid' },
});
add({
  id: 'old-coins',
  name: 'Old Coins',
  suit: 'cups',
  kind: 'rite',
  cost: 0,
  text: 'The meter goes up 2.',
  upText: 'The meter goes up 3. Draw 1.',
  rarity: 'starter',
  who: 'birdie',
  play: (c) => {
    c.gainMeter(c.up ? 3 : 2);
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'Indian Heads, Liberty dimes, a wheat penny from 1919. The dead pay with what they had on them.',
  art: { motif: 'coin', red: 'coin', bg: 'plain' },
});
add({
  id: 'birdie',
  name: 'Birdie Hollis',
  suit: 'cups',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 4,
  kw: ['reach'],
  text: 'When this enters, drown their strongest unit.',
  rarity: 'token',
  token: true,
  raise: false,
  play: (c) => {
    const us = c.units(c.other()).sort((a, b) => c.power(b) - c.power(a) || b.hold - a.hold);
    if (us[0]) c.drown(us[0]);
  },
  flavor: 'Thirty-one years behind the wheel. The meter is still running.',
  art: { motif: 'cabbie', red: 'cap', bg: 'water' },
});

// what the garage on Lake Street has on the shelf for her
add({
  id: 'detour',
  name: 'Detour',
  suit: 'none',
  kind: 'rite',
  cost: 0,
  text: 'You can drive two more times this turn.',
  upText: 'You can drive two more times this turn. Draw 1.',
  rarity: 'common',
  who: 'birdie',
  play: (c) => {
    c.moreDrives(2);
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'Wacker’s closed at Wells. Wacker is always closed at Wells.',
  art: { motif: 'cab', red: 'sign', bg: 'grid' },
});
add({
  id: 'shotgun',
  name: 'Riding Shotgun',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 2,
  text: 'Whenever you drive this, deal 2 to the enemy front unit in its new lane.',
  up: { hold: 2 },
  rarity: 'common',
  who: 'birdie',
  drove: (c) => {
    const t = c.self && c.at(c.other(), c.self.lane, 0);
    if (t) c.damage(t, 2);
  },
  flavor: 'Rode up front with every hack on the North Side from 1946 to 1959. Brought his own shotgun.',
  art: { motif: 'fedora', extra: ['coin'], red: 'band' },
});
add({
  id: 'snow-chains',
  name: 'Snow Chains',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  target: 'ownUnit',
  text: 'A unit of yours gets +3 Hold. If it’s drowned, it isn’t anymore.',
  upText: 'A unit of yours gets +1 Power and +3 Hold. If it’s drowned, it isn’t anymore.',
  rarity: 'common',
  who: 'birdie',
  play: (c) => {
    if (!c.target) return;
    c.target.drowned = 0;
    c.buff(c.target, c.up ? 1 : 0, 3);
  },
  flavor: 'The blizzard of ’67 put twenty-three inches on the Drive. She was the only cab out.',
  art: { motif: 'chain', red: 'lock', bg: 'plain' },
});
add({
  id: 'archer-avenue',
  name: 'The Girl on Archer Avenue',
  suit: 'cups',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  kw: ['restless'],
  text: 'When this enters, you can drive one more time this turn.',
  up: { power: 1 },
  rarity: 'uncommon',
  who: 'birdie',
  play: (c) => c.moreDrives(1),
  flavor: 'White dress, dancing shoes, thumb out by the cemetery gates. She’s been asking for a ride home since 1934.',
  art: { motif: 'girl', red: 'flower', bg: 'moon' },
});
add({
  id: 'night-dispatcher',
  name: 'Night Dispatcher',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 3,
  text: 'At the end of your turn, the meter goes up 1.',
  up: { hold: 2 },
  rarity: 'uncommon',
  who: 'birdie',
  endTurn: (c) => c.side === 0 && c.gainMeter(1),
  flavor: 'Marv’s chair at the garage. Nobody sits in it. Something does.',
  art: { motif: 'radio', extra: ['ghost'], red: 'light' },
});
add({
  id: 'airport-run',
  name: 'Airport Run',
  suit: 'none',
  kind: 'rite',
  cost: 0,
  fare: 2,
  text: 'Costs 2 on the meter. Draw 3.',
  upText: 'Costs 1 on the meter. Draw 3.',
  up: { fare: 1 },
  rarity: 'uncommon',
  who: 'birdie',
  play: (c) => c.draw(c.side, 3),
  flavor: 'O’Hare, forty minutes. He wants Concourse C, Northwest Orient, 1958. She doesn’t have the heart to tell him.',
  art: { motif: 'ticket', red: 'stub', bg: 'stars' },
});
add({
  id: 'night-rate',
  name: 'Night Rate',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'Double the meter (it stops at 8).',
  upText: 'Double the meter (it stops at 8). Draw 1.',
  rarity: 'uncommon',
  who: 'birdie',
  can: (c) => c.meter() > 0,
  play: (c) => {
    c.gainMeter(c.meter());
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'After midnight it’s time and a half. After death it’s double.',
  art: { motif: 'watch', red: 'hand', bg: 'moon' },
});
add({
  id: 'lake-shore-drive',
  name: 'Lake Shore Drive',
  suit: 'cups',
  kind: 'rite',
  cost: 2,
  text: 'Drown every enemy front unit. You can drive one more time this turn.',
  upText: 'Drown every enemy front unit and deal 1 to each. You can drive one more time this turn.',
  rarity: 'rare',
  who: 'birdie',
  play: (c) => {
    for (const u of fronts(c, c.other())) {
      c.drown(u);
      if (c.up) c.damage(u, 1);
    }
    c.moreDrives(1);
  },
  flavor: 'Eleven miles of lake on one side and the dead on the other. Do sixty. Don’t look left.',
  art: { motif: 'waves', extra: ['star'], red: 'hand', bg: 'moon' },
});
add({
  id: 'ferryman',
  name: 'The Ferryman',
  suit: 'cups',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 5,
  kw: ['drown'],
  text: 'When this enters, the meter goes up 3.',
  up: { power: 1 },
  rarity: 'rare',
  who: 'birdie',
  play: (c) => c.side === 0 && c.gainMeter(3),
  flavor: 'Ran the Rush Street ferry until they built the bridge in 1884. Still takes a coin for the crossing.',
  art: { motif: 'oldman', extra: ['coin'], red: 'eyes', bg: 'water' },
});
add({
  id: 'collect-the-fare',
  name: 'Collect the Fare',
  suit: 'cups',
  kind: 'rite',
  cost: 1,
  text: 'Spend the whole meter: deal 2 to their reader for each click.',
  upText: 'Spend the whole meter: deal 3 to their reader for each click.',
  rarity: 'rare',
  who: 'birdie',
  can: (c) => c.meter() > 0,
  play: (c) => {
    const n = c.meter();
    c.gainMeter(-n);
    c.hitReader(c.other(), n * (c.up ? 3 : 2));
  },
  flavor: 'Nineteen South Water Street. That’s eleven dollars and your soul, mister. Keep the change.',
  art: { motif: 'cab', extra: ['coin'], red: 'lights', bg: 'rays' },
});

// ---------------------------------------------------------------- the dead of the night shift

// the Wolf Point Cab Company, Lake Street
add({
  id: 'grease-monkey',
  name: 'Grease Monkey',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 3,
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Changed the oil on every Checker in the garage from 1948 to 1971. Still under one.',
  art: { motif: 'man', red: 'keys' },
});
add({
  id: 'shop-steward',
  name: 'Shop Steward',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 4,
  kw: ['guard'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Called a strike in the winter of 1964. Nobody ever told him it was over.',
  art: { motif: 'clipboard', red: 'button' },
});
add({
  id: 'tow-truck',
  name: 'Tow Truck',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Deal 1 to a unit. If it’s in front and the space behind it is empty, drag it back there.',
  upText: 'Deal 2 to a unit. If it’s in front and the space behind it is empty, drag it back there.',
  rarity: 'enemy',
  play: (c) => {
    if (!c.target) return;
    c.damage(c.target, c.up ? 2 : 1);
    c.drag(c.target);
  },
  flavor: 'Lake Street Towing, open all night, est. 1952. The driver was est. 1952, too.',
  art: { motif: 'hook', red: 'drip', bg: 'grid' },
});
add({
  id: 'fare-beater',
  name: 'Fare Beater',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  text: 'When this enters, the other reader’s meter goes down 2.',
  up: { hold: 1 },
  rarity: 'enemy',
  play: (c) => c.gainMeter(-2),
  flavor: 'Jumped out at a red light on Clark Street in 1966, straight into a bus.',
  art: { motif: 'runner', red: 'eyes' },
});

// Navy Pier, under renovation
add({
  id: 'drowned-sailor',
  name: 'Drowned Sailor',
  suit: 'cups',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  kw: ['drown'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Naval Air Training, Navy Pier, 1943. Put his Wildcat through the ice off the end of the pier. Still in his flight jacket.',
  art: { motif: 'sailor', red: 'scarf', bg: 'water' },
});
add({
  id: 'marathon-dancer',
  name: 'Marathon Dancer',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  kw: ['restless'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Danced in the pier’s ballroom for twenty-two days in 1932. Won forty dollars. Didn’t stop.',
  art: { motif: 'flapper', red: 'beads', bg: 'stars' },
});
add({
  id: 'lake-ice',
  name: 'Lake Ice',
  suit: 'cups',
  kind: 'rite',
  cost: 2,
  text: 'Drown the other reader’s front units in two lanes: the ones that hit hardest.',
  upText: 'Drown every front unit of the other reader’s.',
  rarity: 'enemy',
  play: (c) => {
    const us = fronts(c, c.other()).sort((a, b) => c.power(b) - c.power(a));
    us.slice(0, c.up ? 3 : 2).forEach((u) => c.drown(u));
  },
  flavor: 'Out past the end of the pier the lake freezes in plates the size of streetcars. They grind all night.',
  art: { motif: 'waves', extra: ['star'], bg: 'moon' },
});

// the Lorelei Hotel, Michigan Avenue
add({
  id: 'doorman',
  name: 'Doorman',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 4,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'enemy',
  flavor: 'Whistled up cabs on Michigan Avenue from 1931 to the night he stepped in front of one.',
  art: { motif: 'doorman', red: 'whistle' },
});
add({
  id: 'flapper',
  name: 'The Girl from the Lorelei',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  kw: ['pierce'],
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'Left the Lorelei in 1928 with a man she didn’t know. Still waiting under the awning for a ride home.',
  art: { motif: 'flapper', red: 'beads' },
});
add({
  id: 'bellhop',
  name: 'Bellhop',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: 'When this enters, its reader draws 1.',
  up: { power: 1 },
  rarity: 'enemy',
  play: (c) => c.draw(c.side, 1),
  flavor: 'Room 1408 rang for ice in 1939. He’s still on his way up.',
  art: { motif: 'doorman', extra: ['keys'], red: 'buttons' },
});

// the S-curve, Lake Shore Drive
add({
  id: 'wrong-way',
  name: 'Wrong-Way Driver',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  kw: ['pierce'],
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'Northbound in the southbound lanes, New Year’s, 1972. He’s still sure he’s right.',
  art: { motif: 'cab', extra: ['skull'], red: 'lights' },
});
add({
  id: 'rubbernecker',
  name: 'Rubbernecker',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: 'When this enters, drown the other reader’s front unit in its lane.',
  up: { hold: 1 },
  rarity: 'enemy',
  play: (c) => {
    const t = c.self && c.at(c.other(), c.self.lane, 0);
    if (t) c.drown(t);
  },
  flavor: 'Slowed down for a look at a wreck in 1964. Has been looking ever since.',
  art: { motif: 'fedora', extra: ['eye'], red: 'eyes' },
});
add({
  id: 'the-wreck',
  name: 'The Wreck at Oak Street',
  suit: 'none',
  kind: 'dead',
  cost: 3,
  power: 2,
  hold: 6,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'enemy',
  flavor: 'A ’59 DeSoto around the lamppost at the S-curve. Nobody got out. Nobody is going to.',
  art: { motif: 'cab', extra: ['flame'] },
});

// Sal Pellegrino, the hearse
add({
  id: 'body-in-the-trunk',
  name: 'Body in the Trunk',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  kw: ['restless'],
  text: '',
  up: { power: 1 },
  rarity: 'elite',
  flavor: 'He’s been in there since 1957. He keeps getting out.',
  art: { motif: 'hearse', red: 'coffin' },
});
add({
  id: 'cement-shoes',
  name: 'Cement Shoes',
  suit: 'none',
  kind: 'rite',
  cost: 2,
  target: 'enemyUnit',
  text: 'Destroy a drowned unit.',
  upText: 'Destroy a drowned unit. Draw 1.',
  rarity: 'elite',
  can: (c) => !!c.target && c.target.drowned > 0,
  play: (c) => {
    if (c.target) c.destroy(c.target);
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'Size nine, quick-dry, delivered to the end of the Clark Street dock. Fits anybody.',
  art: { motif: 'waves', extra: ['skull'], red: 'hand', bg: 'water' },
});
add({
  id: 'pinkie-ring',
  name: 'Pinkie Ring',
  suit: 'pentacles',
  kind: 'rite',
  cost: 1,
  target: 'ownUnit',
  text: 'A unit of yours gets +2 Power. Drown the other reader’s front unit in its lane.',
  upText: 'A unit of yours gets +3 Power. Drown the other reader’s front unit in its lane.',
  rarity: 'elite',
  play: (c) => {
    if (!c.target) return;
    c.buff(c.target, c.up ? 3 : 2, 0);
    const t = c.at(c.other(), c.target.lane, 0);
    if (t) c.drown(t);
  },
  flavor: 'Kiss it. Go on. Everybody on Taylor Street kisses it.',
  art: { motif: 'hand', extra: ['coin'], red: 'ring' },
});

// South Water Street
add({
  id: 'mudlark',
  name: 'Mudlark',
  suit: 'cups',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  kw: [],
  text: '',
  up: { power: 1 },
  rarity: 'boss',
  flavor: 'Sold rags on South Water Street in 1855, back when the mud had no bottom. Found it.',
  art: { motif: 'boy', bg: 'water' },
});
add({
  id: 'market-porter',
  name: 'Market Porter',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  kw: ['reach'],
  text: '',
  up: { hold: 2 },
  rarity: 'boss',
  flavor: 'Carried a hundredweight of onions up from the boats every morning of 1899. Carries anything you give him.',
  art: { motif: 'man', red: 'keys', bg: 'water' },
});
add({
  id: 'no-bottom-here',
  name: 'No Bottom Here',
  suit: 'cups',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Deal 2 to a unit and drown it.',
  upText: 'Deal 3 to a unit and drown it.',
  rarity: 'boss',
  play: (c) => {
    if (!c.target) return;
    c.drown(c.target);
    c.damage(c.target, c.up ? 3 : 2);
  },
  flavor: 'Somebody stuck a sign in the mud at Clark Street in 1855: NO BOTTOM HERE. It was true then, too.',
  art: { motif: 'waves', extra: ['nails'], red: 'hand', bg: 'water' },
});
add({
  id: 'commission-man',
  name: 'The Commission Man',
  suit: 'pentacles',
  kind: 'dead',
  cost: 5,
  power: 4,
  hold: 8,
  kw: ['reach'],
  text: 'When this enters, drown every unit of the other reader’s.',
  rarity: 'boss',
  play: (c) => c.units(c.other()).forEach((u) => c.drown(u)),
  flavor: 'Bought from the farmers, sold to the grocers, kept ten percent. Buys the dead now. Same ten percent.',
  art: { motif: 'marketman', red: 'scale', bg: 'water' },
});

// ---------------------------------------------------------------- Teo

add({
  id: 'coal-heaver',
  name: 'Coal Heaver',
  suit: 'wands',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: 'When this enters, the boiler goes up 1.',
  up: { power: 1 },
  rarity: 'starter',
  who: 'teo',
  play: (c) => c.side === 0 && c.gainHeat(1),
  flavor: 'Shoveled coal into the Board of Trade’s boilers from 1930 until the oil burners came in. Still shows up for his shift.',
  art: { motif: 'heaver', red: 'coal', bg: 'fire' },
});
add({
  id: 'night-watchman',
  name: 'The Night Watchman',
  suit: 'wands',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 4,
  kw: ['guard'],
  text: '',
  up: { power: 1 },
  rarity: 'starter',
  who: 'teo',
  flavor: 'Walked the floors of the old Board of Trade the night of the Fire, October 1871. Went back in for the ledgers.',
  art: { motif: 'watchman', red: 'lantern', bg: 'fire' },
});
add({
  id: 'elevator-operator',
  name: 'Elevator Operator',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  kw: ['reach'],
  text: '',
  up: { hold: 2 },
  rarity: 'starter',
  who: 'teo',
  flavor: 'Ran the express car to forty-four from 1930 to 1961. Still calls the floors.',
  art: { motif: 'operator', red: 'dial', bg: 'arch' },
});
add({
  id: 'pipe-wrench',
  name: 'Pipe Wrench',
  suit: 'wands',
  kind: 'rite',
  cost: 1,
  target: 'anyUnit',
  text: 'Deal 2 to a unit, or 3 if the boiler is at 5 or more.',
  upText: 'Deal 3 to a unit, or 4 if the boiler is at 5 or more.',
  rarity: 'starter',
  who: 'teo',
  play: (c) => c.target && c.damage(c.target, (c.up ? 3 : 2) + (c.heat() >= 5 ? 1 : 0)),
  flavor: 'Twenty-four inches, Ridgid, 1952. Gus’s. Fixes most things. Ends the rest.',
  art: { motif: 'wrench', red: 'jaw', bg: 'rays' },
});
add({
  id: 'night-rounds',
  name: 'Night Rounds',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'Draw 2. You can sweep one more time this turn.',
  upText: 'Draw 3. You can sweep one more time this turn.',
  rarity: 'starter',
  who: 'teo',
  play: (c) => {
    c.draw(c.side, c.up ? 3 : 2);
    c.moreSweeps(1);
  },
  flavor: 'Forty-four floors, two hundred and twelve offices, nine hundred wastebaskets. He knows every one by sound.',
  art: { motif: 'keyring', red: 'tag', bg: 'grid' },
});
add({
  id: 'shovel-coal',
  name: 'Shovel Coal',
  suit: 'wands',
  kind: 'rite',
  cost: 0,
  text: 'The boiler goes up 2.',
  upText: 'The boiler goes up 2. Draw 1.',
  rarity: 'starter',
  who: 'teo',
  play: (c) => {
    c.gainHeat(2);
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'The building burns oil now. There’s still a coal bin in the sub-basement, and it’s never empty.',
  art: { motif: 'shovel', red: 'coal', bg: 'fire' },
});
add({
  id: 'backdraft',
  name: 'Backdraft',
  suit: 'wands',
  kind: 'rite',
  cost: 0,
  heat: 3,
  target: 'enemyUnit',
  text: 'Costs 3 heat. Deal 3 to a unit and 1 to the units beside it.',
  upText: 'Costs 3 heat. Deal 4 to a unit and 2 to the units beside it.',
  rarity: 'starter',
  who: 'teo',
  play: (c) => {
    const t = c.target;
    if (!t) return;
    const { side, rank, lane } = t;
    c.damage(t, c.up ? 4 : 3);
    for (const dl of [-1, 1]) {
      const u = c.at(side, lane + dl, rank);
      if (u) c.damage(u, c.up ? 2 : 1);
    }
  },
  flavor: 'Open the firebox door too fast and the fire comes out to see who’s there.',
  art: { motif: 'flame', extra: ['skull'], red: 'ember', bg: 'fire' },
});
add({
  id: 'teo',
  name: 'Teo Marín',
  suit: 'wands',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 4,
  kw: ['guard'],
  text: 'When this enters, deal 1 to every enemy front unit.',
  rarity: 'token',
  token: true,
  raise: false,
  play: (c) => fronts(c, c.other()).forEach((u) => c.damage(u, 1)),
  flavor: 'Twenty-five years on the night shift. He always did leave the building warmer than he found it.',
  art: { motif: 'janitor', red: 'keys', bg: 'fire' },
});

// what the supply room on four has on the shelf for him
add({
  id: 'fire-axe',
  name: 'Fire Axe',
  suit: 'wands',
  kind: 'rite',
  cost: 1,
  target: 'anyUnit',
  text: 'Deal 3 to a unit. If it dies, the boiler goes up 1.',
  upText: 'Deal 4 to a unit. If it dies, the boiler goes up 1.',
  rarity: 'common',
  who: 'teo',
  play: (c) => {
    if (!c.target) return;
    c.damage(c.target, c.up ? 4 : 3);
    if (c.target.hold <= 0) c.gainHeat(1);
  },
  flavor: 'IN CASE OF FIRE, BREAK GLASS. The glass has been broken since 1958. Nobody can say who did it.',
  art: { motif: 'axe', red: 'blade', bg: 'rays' },
});
add({
  id: 'radiator',
  name: 'Steam Radiator',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 0,
  hold: 5,
  kw: ['guard'],
  text: 'At the end of your turn, if the boiler is at 5 or more, heal 1 Hold on each of yours.',
  up: { hold: 2 },
  rarity: 'common',
  who: 'teo',
  endTurn: (c) => {
    if (c.side !== 0 || c.heat() < 5) return;
    c.units(c.side).forEach((u) => c.heal(u, 1));
  },
  flavor: 'Knocks all night like somebody wants in.',
  art: { motif: 'radiator', red: 'steam', bg: 'plain' },
});
add({
  id: 'mop-bucket',
  name: 'Mop and Bucket',
  suit: 'none',
  kind: 'rite',
  cost: 0,
  target: 'lane',
  text: 'Sweep a lane: its corpses go in the boiler. Draw 1.',
  upText: 'Sweep a lane: its corpses go in the boiler, and 1 more heat. Draw 1.',
  rarity: 'common',
  who: 'teo',
  can: (c) => (c.f.lanes[c.lane]?.corpses ?? 0) > 0,
  play: (c) => {
    c.sweep(c.lane);
    if (c.up) c.gainHeat(1);
    c.draw(c.side, 1);
  },
  flavor: 'Hot water, pine oil, and twenty-five years of not asking what it was.',
  art: { motif: 'bucket', red: 'water', bg: 'grid' },
});
add({
  id: 'sprinkler',
  name: 'Sprinkler System',
  suit: 'cups',
  kind: 'rite',
  cost: 1,
  text: 'The boiler goes down 3. Heal 3 Hold on each unit of yours.',
  upText: 'The boiler goes down 3. Heal 4 Hold on each unit of yours.',
  rarity: 'common',
  who: 'teo',
  play: (c) => {
    c.gainHeat(-3);
    c.units(c.side).forEach((u) => c.heal(u, c.up ? 4 : 3));
  },
  flavor: 'Installed after the Fire of 1871, tested in 1934, and never since. It works. It always works.',
  art: { motif: 'waves', extra: ['flame'], red: 'hand', bg: 'grid' },
});
add({
  id: 'engineer',
  name: 'The Stationary Engineer',
  suit: 'wands',
  kind: 'dead',
  cost: 3,
  power: 2,
  hold: 4,
  text: 'At the end of your turn, the boiler goes up 1.',
  up: { power: 1 },
  rarity: 'uncommon',
  who: 'teo',
  endTurn: (c) => c.side === 0 && c.gainHeat(1),
  flavor: 'Licensed by the City of Chicago, 1946. Reads a pressure gauge the way a priest reads Latin.',
  art: { motif: 'heaver', red: 'gauge', bg: 'fire' },
});
add({
  id: 'fire-escape',
  name: 'Fire Escape',
  suit: 'none',
  kind: 'rite',
  cost: 0,
  target: 'ownUnit',
  text: 'Return a unit of yours to your hand. The boiler goes up 1.',
  upText: 'Return a unit of yours to your hand. The boiler goes up 1. Draw 1.',
  rarity: 'uncommon',
  who: 'teo',
  play: (c) => {
    if (c.target) c.bounce(c.target);
    c.gainHeat(1);
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'Down the back of the building to Van Buren Street, rung by iron rung, in the dark, in the snow.',
  art: { motif: 'ladder', red: 'x', bg: 'stars' },
});
add({
  id: 'blowdown',
  name: 'Blowdown',
  suit: 'wands',
  kind: 'rite',
  cost: 1,
  heat: 4,
  text: 'Costs 4 heat. Deal 2 to every enemy unit.',
  upText: 'Costs 3 heat. Deal 2 to every enemy unit.',
  up: { heat: 3 },
  rarity: 'uncommon',
  who: 'teo',
  play: (c) => c.units(c.other()).forEach((u) => c.damage(u, 2)),
  flavor: 'Open the blowdown valve and the boiler clears its throat. Stand back. Everybody stand back.',
  art: { motif: 'flame', extra: ['star'], red: 'ember', bg: 'rays' },
});
add({
  id: 'water-tower',
  name: 'The Water Tower',
  suit: 'none',
  kind: 'dead',
  cost: 3,
  power: 0,
  hold: 8,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'uncommon',
  who: 'teo',
  flavor: 'Michigan Avenue, 1869. The Fire of 1871 went around it. Everything goes around it.',
  art: { motif: 'watertower', red: 'flame', bg: 'stars' },
});
add({
  id: 'oleary-cow',
  name: 'Mrs. O’Leary’s Cow',
  suit: 'wands',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 4,
  text: 'When this dies, deal 2 to every enemy unit.',
  up: { power: 1 },
  rarity: 'rare',
  who: 'teo',
  death: (c) => c.units(c.other()).forEach((u) => c.damage(u, 2)),
  flavor: 'DeKoven Street, October 8, 1871. She didn’t kick over any lantern. Nobody has ever believed her.',
  art: { motif: 'cow', red: 'lantern', bg: 'fire' },
});
add({
  id: 'great-fire',
  name: 'The Great Fire',
  suit: 'wands',
  kind: 'rite',
  cost: 1,
  text: 'Spend all the heat: deal 2 to their reader for each.',
  upText: 'Spend all the heat: deal 3 to their reader for each.',
  rarity: 'rare',
  who: 'teo',
  can: (c) => c.heat() > 0,
  play: (c) => {
    const n = c.heat();
    c.gainHeat(-n);
    c.hitReader(c.other(), n * (c.up ? 3 : 2));
  },
  flavor: 'Three square miles, three hundred dead, a hundred thousand homeless, and the city rebuilt on top of the ashes in two years flat.',
  art: { motif: 'flame', extra: ['skull', 'grave'], red: 'ember', bg: 'fire' },
});

// ---------------------------------------------------------------- the dead of the Board of Trade

// the boiler room, and the burned coming up out of the tunnels
add({
  id: 'ash-walker',
  name: 'The Burned',
  suit: 'wands',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  kw: ['restless'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'A clerk from the old Board of Trade, October 9, 1871. He’s still carrying the ledger. It’s still on fire.',
  art: { motif: 'burned', red: 'eyes', bg: 'fire' },
});
add({
  id: 'clinker',
  name: 'Clinker',
  suit: 'wands',
  kind: 'rite',
  cost: 1,
  text: 'The other reader’s boiler goes down 2. Draw 1.',
  upText: 'The other reader’s boiler goes down 3. Draw 1.',
  rarity: 'enemy',
  play: (c) => {
    c.gainHeat(-(c.up ? 3 : 2));
    c.draw(c.side, 1);
  },
  flavor: 'What’s left in the firebox when the fire goes out. Heavy, black, and it remembers being warm.',
  art: { motif: 'cauldron', extra: ['skull'] },
});
add({
  id: 'motorman',
  name: 'Tunnel Motorman',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  kw: ['reach'],
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Drove a freight train under the Loop for the Chicago Tunnel Company. The tunnels closed in 1959. He didn’t.',
  art: { motif: 'conductor', extra: ['keys'], red: 'lantern', bg: 'grid' },
});

// the lobby, after hours
add({
  id: 'cleaning-woman',
  name: 'Mrs. Wozniak',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 3,
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Night shift, 1931 to 1967. Trained the man who trained Teo. She doesn’t think much of Teo.',
  art: { motif: 'widow', extra: ['keys'] },
});
add({
  id: 'messenger',
  name: 'Western Union Boy',
  suit: 'swords',
  kind: 'dead',
  cost: 1,
  power: 2,
  hold: 1,
  kw: ['pierce'],
  text: '',
  up: { hold: 1 },
  rarity: 'enemy',
  flavor: 'October 1929. A telegram for a man on the twenty-second floor. He’s still trying to deliver it.',
  art: { motif: 'kid', extra: ['envelope'], red: 'jacket' },
});

// the wheat pit
add({
  id: 'wheat-corner',
  name: 'The Man Who Cornered Wheat',
  suit: 'pentacles',
  kind: 'dead',
  cost: 3,
  power: 3,
  hold: 4,
  text: '',
  up: { power: 1 },
  rarity: 'enemy',
  flavor: 'Tried to corner the wheat market in 1898. The wheat won.',
  art: { motif: 'trader', extra: ['coin'], red: 'tie' },
});

// Superintendent Voss
add({
  id: 'night-guard',
  name: 'Night Guard',
  suit: 'none',
  kind: 'dead',
  cost: 2,
  power: 2,
  hold: 3,
  kw: ['guard'],
  text: '',
  up: { power: 1 },
  rarity: 'elite',
  flavor: 'Pinkerton, 1930. Hired to keep the strikers out of the lobby. Nobody told him which side he was on now.',
  art: { motif: 'cop', red: 'badge' },
});
add({
  id: 'fire-marshal',
  name: 'Fire Marshal',
  suit: 'none',
  kind: 'dead',
  cost: 1,
  power: 1,
  hold: 2,
  text: 'When this enters, the other reader’s boiler goes down 3.',
  up: { hold: 1 },
  rarity: 'elite',
  play: (c) => c.gainHeat(-3),
  flavor: 'Signs off on the boiler every January. Signed off on it in January of 1979, too, the week before Gus.',
  art: { motif: 'captain', extra: ['flame'], red: 'badge' },
});
add({
  id: 'time-clock',
  name: 'Time Clock',
  suit: 'none',
  kind: 'rite',
  cost: 1,
  text: 'The other reader has 1 less Breath next turn. Draw 1.',
  upText: 'The other reader has 1 less Breath next turn. Draw 2.',
  rarity: 'elite',
  play: (c) => {
    c.owe(c.other(), 1);
    c.draw(c.side, c.up ? 2 : 1);
  },
  flavor: 'PUNCH IN. PUNCH OUT. It has kept Teo’s hours since 1968. It has kept some other hours, too.',
  art: { motif: 'watch', red: 'hand', bg: 'grid' },
});
add({
  id: 'pink-slip',
  name: 'Pink Slip',
  suit: 'pentacles',
  kind: 'rite',
  cost: 2,
  target: 'enemyUnit',
  text: 'Destroy a unit with 2 Power or less.',
  upText: 'Destroy a unit with 2 Power or less. Draw 1.',
  rarity: 'elite',
  can: (c) => !!c.target && c.power(c.target) <= 2,
  play: (c) => {
    if (c.target) c.destroy(c.target);
    if (c.up) c.draw(c.side, 1);
  },
  flavor: 'Effective immediately. Effective forever.',
  art: { motif: 'paper', red: 'seal' },
});

// the roof
add({
  id: 'sheaf',
  name: 'Sheaf of Wheat',
  suit: 'pentacles',
  kind: 'dead',
  cost: 2,
  power: 1,
  hold: 4,
  kw: ['guard'],
  text: '',
  up: { hold: 2 },
  rarity: 'boss',
  flavor: 'Bound in 1930, the year she went up. It hasn’t gone to seed. It’s waiting.',
  art: { motif: 'wheat', red: 'band', bg: 'rays' },
});
add({
  id: 'scythe',
  name: 'Scythe',
  suit: 'swords',
  kind: 'rite',
  cost: 1,
  target: 'enemyUnit',
  text: 'Deal 2 to a unit. If it has 2 Hold or less left, it’s cut down.',
  upText: 'Deal 3 to a unit. If it has 2 Hold or less left, it’s cut down.',
  rarity: 'boss',
  play: (c) => {
    if (!c.target) return;
    c.damage(c.target, c.up ? 3 : 2);
    if (c.target.hold > 0 && c.target.hold <= 2) c.destroy(c.target);
  },
  flavor: 'What the harvest is for.',
  art: { motif: 'scythe', red: 'blade', bg: 'moon' },
});
add({
  id: 'goddess',
  name: 'Ceres',
  suit: 'major',
  kind: 'dead',
  cost: 5,
  power: 5,
  hold: 9,
  kw: ['reach'],
  text: 'When this enters, every unit of the other reader’s loses 1 Hold.',
  rarity: 'boss',
  play: (c) => c.units(c.other()).forEach((u) => c.damage(u, 1)),
  flavor: 'Thirty-one feet of aluminum, a sheaf of wheat, a bag of corn, and no face, because the sculptor knew nobody would ever see it.',
  art: { motif: 'ceres', red: 'eyes', bg: 'stars' },
});

export const STARTER: Record<string, string[]> = {
  kaz: ['runner', 'runner', 'runner', 'bagman', 'bagman', 'cold-call', 'cold-call', 'margin', 'grease', 'tip-sheet', 'mr-breen'],
  jamonte: ['night-caller', 'night-caller', 'night-caller', 'lonely-heart', 'collect-call', 'collect-call', 'hold-music', 'cold-reading', 'orion', 'accounting'],
  lorraine: ['one-of-nineteen', 'one-of-nineteen', 'one-of-nineteen', 'case-fourteen', 'eddie-ruiz', 'service-revolver', 'service-revolver', 'hard-questions', 'warrant', 'canvass'],
  birdie: ['dead-fare', 'dead-fare', 'dead-fare', 'wet-man', 'angie', 'riptide', 'riptide', 'hit-and-run', 'radio-call', 'old-coins'],
  teo: ['coal-heaver', 'coal-heaver', 'coal-heaver', 'night-watchman', 'elevator-operator', 'pipe-wrench', 'pipe-wrench', 'night-rounds', 'shovel-coal', 'backdraft'],
};

/** What the botánica stocks, by rarity. */
export const SHOP_POOL = allCards().filter((d) => ['common', 'uncommon', 'rare'].includes(d.rarity) && !d.token);
export const ARCANA = allCards().filter((d) => d.rarity === 'arcana');
