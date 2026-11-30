// The shapes of everything in a fight. State is plain data (saved as JSON, cloned for the AI's
// lookahead); card behaviour lives in the card definitions, looked up by id.

export type Side = 0 | 1; // 0 is you, 1 is them
export type Rank = 0 | 1; // 0 front, 1 back
export type Suit = 'cups' | 'wands' | 'swords' | 'pentacles' | 'major' | 'none';
export type Kind = 'dead' | 'rite' | 'curse';
export type Rarity = 'starter' | 'common' | 'uncommon' | 'rare' | 'arcana' | 'enemy' | 'elite' | 'boss' | 'curse' | 'token';
export type Kw = 'guard' | 'reach' | 'pierce' | 'restless' | 'drown' | 'marker';

/** What a rite needs you to pick. */
export type Target = 'none' | 'enemyUnit' | 'ownUnit' | 'anyUnit' | 'lane' | 'ownSpace';

/** The engraving: a composition of motifs, drawn by the art kit. */
export interface Art {
  motif: string; // main figure
  extra?: string[]; // smaller motifs around it
  red?: string; // what's picked out in blood red
  bg?: 'rays' | 'arch' | 'stars' | 'water' | 'fire' | 'bars' | 'plain' | 'grid' | 'moon';
}

export interface CardDef {
  id: string;
  name: string;
  suit: Suit;
  kind: Kind;
  cost: number; // Breath
  cash?: number; // $ instead of / as well as Breath
  feed?: number; // corpses eaten when played
  power?: number;
  hold?: number;
  kw?: Kw[];
  text: string;
  upText?: string;
  flavor?: string;
  rarity: Rarity;
  target?: Target;
  art: Art;
  /** What upgrading changes, beyond the effect reading `c.up`. */
  up?: { cost?: number; cash?: number; power?: number; hold?: number; kw?: Kw[]; fare?: number; heat?: number };
  /** Arcana number for the Major Arcana. */
  numeral?: string;
  /** Rites: the effect. Dead: when it enters the table. */
  play?: (c: Ctx) => void;
  /** Dead: when it dies. */
  death?: (c: Ctx) => void;
  /** Dead: after it strikes (hit is the unit it struck, or null for the reader). */
  strike?: (c: Ctx, hit: Unit | null, dmg: number) => void;
  /** Dead: at the end of its owner's turn, while on the table. */
  endTurn?: (c: Ctx) => void;
  /** Dead: whenever any rite is played, by either reader. */
  onRite?: (c: Ctx) => void;
  /** Dead: whenever any other unit on the table dies (while this one is there). */
  onDeath?: (c: Ctx, dead: Unit) => void;
  /** Dead: when it kills a unit with its strike. */
  kill?: (c: Ctx, victim: Unit) => void;
  /** Extra weight the AI gives to playing it (situational cards), judged after the play. */
  aiBonus?: (f: Fight, side: Side) => number;
  /** Can a rite with this target be played right now (beyond having a target)? */
  can?: (c: Ctx) => boolean;
  /** Never put in a deck after the fight (made by effects). */
  token?: boolean;
  /** Can be raised after the fight (enemy dead default to yes). */
  raise?: boolean;
  /** Curses: at the end of your turn while this is in your hand. */
  held?: (c: Ctx) => void;
  /** Only this reader's botánica sells it (their own cards). */
  who?: string;
  /** Lorraine: Evidence it costs, spent when played. */
  evidence?: number;
  /** Birdie: clicks of the meter it costs, spent when played. */
  fare?: number;
  /** Dead: when Birdie drives it into another lane. */
  drove?: (c: Ctx) => void;
  /** Teo: heat it takes out of the boiler, spent when played. */
  heat?: number;
}

/** One card in a deck. */
export interface Inst {
  iid: number;
  def: string;
  up?: boolean;
  raised?: boolean; // came to you from a fight
}

export interface Unit {
  uid: number;
  def: string;
  iid: number; // the card it came from (-1 for tokens)
  up: boolean;
  raised: boolean;
  side: Side; // who controls it now
  owner: Side; // whose deck it goes back to
  lane: number;
  rank: Rank;
  power: number;
  hold: number;
  maxHold: number;
  kw: Kw[];
  marked: boolean;
  drowned: number; // turns it can't strike
  risen: boolean; // a Restless unit that already came back
  token: boolean;
  bornTurn: number;
}

export interface Lane {
  name: string;
  /** units[side][rank] */
  units: [[Unit | null, Unit | null], [Unit | null, Unit | null]];
  corpses: number;
}

export interface Reader {
  name: string;
  nerve: number;
  maxNerve: number;
  breath: number;
  debt: number; // Breath owed next turn
  turns: number; // how many turns this reader has started
  hand: Inst[];
  deck: Inst[];
  discard: Inst[];
}

/** The opponent's next turn, decided a turn ahead: these are the tells. */
export interface PlanStep {
  iid: number;
  def: string;
  lane?: number;
  rank?: Rank;
  rite?: boolean;
}

export interface Fight {
  seed: number;
  rc: number; // random draws used
  turn: number; // whole turns elapsed (both sides)
  side: Side; // whose turn
  lanes: Lane[];
  r: [Reader, Reader];
  cash: number; // your money for the night
  killed: Inst[]; // enemy cards that died (for raising)
  plan: PlanStep[];
  revealed: number; // turn number until which their hand is shown
  over: null | 'won' | 'lost';
  uid: number;
  iid: number;
  foe: string; // encounter id
  keepsakes: string[];
  hero: string; // whose deck: 'kaz', ...
  riteCount: number; // rites played this fight
  shorts?: { uid: number; pay: number }[]; // Short Sale bets on enemy units
  quiet: boolean; // lookahead: no events, no animation
  /** Ja'Monte: he always sees their next turn. */
  sight?: boolean;
  /** Ja'Monte's reading for this fight: past, present, future (tarot ids). */
  spread?: string[];
  /** Ja'Monte's phone: who's ringing, who's on the line. */
  call?: CallState;
  /** Lorraine: the case she's building this fight (0 to 6), and the turn she last interrogated. */
  evidence?: number;
  asked?: number;
  /** Birdie: the meter (0 to 8), and how many more times she can drive this turn. */
  meter?: number;
  drives?: number;
  /** Teo: the boiler (it blows at 10), and how many more times he can sweep this turn. */
  heat?: number;
  sweeps?: number;
}

export interface CallState {
  pool: string[]; // callers still to ring this fight, in order
  ringing: string | null;
  on: string | null;
  ticks: number; // turns the current caller has been on the line
  last: string | null;
  paid: number; // what the line has paid you this fight
}

/** A light copy of the table for the screen to draw while it plays events back. */
export interface UnitView {
  uid: number;
  def: string;
  up: boolean;
  raised: boolean;
  side: Side;
  power: number;
  hold: number;
  maxHold: number;
  marked: boolean;
  drowned: boolean;
  kw: Kw[];
}

export interface View {
  lanes: { corpses: number; units: [[UnitView | null, UnitView | null], [UnitView | null, UnitView | null]] }[];
  nerve: [number, number];
  maxNerve: [number, number];
  breath: number;
  debt: number;
  cash: number;
  evidence?: number;
  meter?: number;
  drives?: number;
  heat?: number;
  sweeps?: number;
  hand: Inst[];
  foeHand: number;
  deck: [number, number];
  discard: [number, number];
}

export type FightEvent = (
  | { t: 'turn'; side: Side }
  | { t: 'draw'; side: Side; n: number }
  | { t: 'play'; side: Side; def: string; iid: number; lane?: number; rank?: Rank; uid?: number }
  | { t: 'strike'; uid: number; to: number | null; side: Side; dmg: number; lane: number }
  | { t: 'damage'; uid: number; n: number }
  | { t: 'heal'; uid: number; n: number }
  | { t: 'buff'; uid: number; power: number; hold: number }
  | { t: 'nerve'; side: Side; n: number }
  | { t: 'death'; uid: number; lane: number; side: Side; def: string }
  | { t: 'rise'; uid: number }
  | { t: 'leave'; uid: number }
  | { t: 'corpse'; lane: number; n: number }
  | { t: 'step'; uid: number }
  | { t: 'cash'; n: number }
  | { t: 'breath'; side: Side; n: number }
  | { t: 'control'; uid: number; side: Side }
  | { t: 'mark'; uid: number }
  | { t: 'drown'; uid: number }
  | { t: 'reveal' }
  | { t: 'say'; text: string; side?: Side }
  | { t: 'call'; what: 'ring' | 'up' | 'down' | 'tick' | 'missed'; caller: string; nerve?: number; cash?: number }
  | { t: 'spread'; pos: 0 | 1 | 2; id: string; text: string }
  | { t: 'evidence'; n: number }
  | { t: 'interrogate'; uid: number }
  | { t: 'meter'; n: number }
  | { t: 'drive'; uid: number; from: number; lane: number; swap?: number }
  | { t: 'heat'; n: number }
  | { t: 'sweep'; lane: number; n: number }
  | { t: 'blow' }
  | { t: 'scald' }
  | { t: 'end'; result: 'won' | 'lost' }
) & { view?: View };

/** What a card's behaviour can do. */
export interface Ctx {
  f: Fight;
  side: Side; // whose card
  self: Unit | null;
  up: boolean;
  target: Unit | null;
  lane: number; // chosen lane, or the unit's own lane
  rank?: Rank; // chosen space (rites that put something on the table)
  rnd(): number;
  other(): Side;
  damage(u: Unit, n: number): void;
  hitReader(side: Side, n: number): void;
  healNerve(side: Side, n: number): void;
  heal(u: Unit, n: number): void;
  buff(u: Unit, power: number, hold: number): void;
  destroy(u: Unit): void;
  summon(def: string, side: Side, lane: number, rank?: Rank, up?: boolean): Unit | null;
  draw(side: Side, n: number): void;
  gainBreath(side: Side, n: number): void;
  owe(side: Side, n: number): void;
  addCorpses(lane: number, n: number): void;
  takeCorpses(lane: number, n: number): number;
  gainCash(n: number): void;
  mark(u: Unit): void;
  drown(u: Unit, turns?: number): void;
  control(u: Unit, side: Side): boolean;
  bounce(u: Unit): void;
  recall(side: Side, pred: (d: CardDef) => boolean): boolean;
  reveal(): void;
  say(text: string): void;
  /** Lose Nerve as a price (never below 1). */
  payNerve(n: number): void;
  /** Ja'Monte's phone: ring now if the line is free; the caller on the line gives their gift n more times. */
  ring(): void;
  callAgain(n: number): void;
  /** Lorraine's case: add (or, for the other side, take away) Evidence; how much there is. */
  gainEvidence(n: number): void;
  evidence(): number;
  /** Birdie's meter: add (or, for the other side, take away) clicks; how many there are. */
  gainMeter(n: number): void;
  meter(): number;
  /** Birdie: she can drive n more times this turn. */
  moreDrives(n: number): void;
  /** Drag a front unit to the back of its lane, if the space behind it is empty. */
  drag(u: Unit): boolean;
  /** Teo's boiler: add (or, for the other side, take away) heat; how hot it is; sweep a lane into it (how many corpses went in). */
  gainHeat(n: number): void;
  heat(): number;
  moreSweeps(n: number): void;
  sweep(lane: number): number;
  units(side?: Side): Unit[];
  at(side: Side, lane: number, rank: Rank): Unit | null;
  power(u: Unit): number;
}
