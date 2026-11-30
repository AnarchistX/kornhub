// The rules of a fight. Every change goes through here and is written to an event log (with a
// snapshot of the table after it) that the screen plays back as animation. With `quiet` set,
// nothing is logged: that's how the opponent looks ahead.
import { card } from '../content/cards';
import { foe as foeDef } from '../content/foes';
import { keepsake } from '../content/keepsakes';
import { tarot } from '../content/tarot';
import { caller } from '../content/callers';
import { executePlan, makePlan } from './ai';
import { mix, rng, shuffle } from './rng';
import type { CardDef, Ctx, Fight, FightEvent, Inst, Lane, Rank, Reader, Side, Unit, View } from './types';

export const HAND_LIMIT = 8;
export const MAX_BREATH = 5;

let out: FightEvent[] = [];

// ---------------------------------------------------------------- setup

export interface FightSetup {
  seed: number;
  hero: string;
  deck: Inst[];
  nerve: number;
  maxNerve: number;
  cash: number;
  keepsakes: string[];
  foe: string;
  /** Decks stay in the order given, top card last (Grandma's lesson is dealt, not shuffled). */
  ordered?: boolean;
  /** Ja'Monte: always see their next turn. */
  sight?: boolean;
  /** Ja'Monte: the reading for this fight, past, present, future (tarot ids). */
  spread?: string[];
  /** Ja'Monte: who might call during this fight. */
  callers?: string[];
  /** Lorraine: she builds a case (Evidence) and can interrogate. */
  evidence?: boolean;
  /** Birdie: the meter runs, and she can drive. */
  meter?: boolean;
  /** Teo: the boiler is lit, and he can sweep. */
  boiler?: boolean;
}

export function newFight(s: FightSetup): { f: Fight; events: FightEvent[] } {
  out = [];
  const fd = foeDef(s.foe);
  let iid = 1;
  const mine: Inst[] = s.deck.map((c) => ({ ...c }));
  for (const c of mine) iid = Math.max(iid, c.iid + 1);
  const theirs: Inst[] = fd.deck.map((d) => ({ iid: iid++, def: d.replace(/\+$/, ''), up: d.endsWith('+') }));
  const lanes: Lane[] = (fd.lanes ?? ['the curb', 'the street', 'the alley']).map((name) => ({
    name,
    units: [
      [null, null],
      [null, null],
    ],
    corpses: 0,
  }));
  const reader = (name: string, nerve: number, maxNerve: number, deck: Inst[]): Reader => ({ name, nerve, maxNerve, breath: 0, debt: 0, turns: 0, hand: [], deck, discard: [] });
  const f: Fight = {
    seed: s.seed,
    rc: 0,
    turn: 0,
    side: 0,
    lanes,
    r: [reader('You', s.nerve, s.maxNerve, mine), reader(fd.name, fd.nerve, fd.nerve, theirs)],
    cash: s.cash,
    killed: [],
    plan: [],
    revealed: -1,
    over: null,
    uid: 1,
    iid,
    foe: s.foe,
    keepsakes: s.keepsakes.slice(),
    hero: s.hero,
    riteCount: 0,
    quiet: false,
  };
  if (s.sight) f.sight = true;
  if (s.evidence) {
    f.evidence = 0;
    f.asked = -1;
  }
  if (s.meter) {
    f.meter = 0;
    f.drives = 0;
  }
  if (s.boiler) {
    f.heat = BOILER_START;
    f.sweeps = 0;
  }
  if (s.spread?.length) f.spread = s.spread.slice(0, 3);
  if (!s.ordered) {
    shuffle(rand(f), f.r[0].deck);
    shuffle(rand(f), f.r[1].deck);
  }
  if (s.callers?.length) {
    const pool = s.callers.slice();
    shuffle(rand(f), pool);
    f.call = { pool, ringing: null, on: null, ticks: 0, last: null, paid: 0 };
  }
  // the foe's deck may put its signature cards on top
  if (fd.opening) for (const d of fd.opening.slice().reverse()) moveToTop(f.r[1], d);
  drawCards(f, 0, 5);
  drawCards(f, 1, 5);
  const c = ctx(f, 0, null);
  for (const k of f.keepsakes) keepsake(k)?.start?.(c);
  fd.start?.(ctx(f, 1, null));
  startTurn(f, 0);
  f.plan = makePlan(f);
  return { f, events: take() };
}

function moveToTop(r: Reader, def: string) {
  const i = r.deck.findIndex((c) => c.def === def);
  if (i < 0) return;
  const [c] = r.deck.splice(i, 1);
  r.deck.push(c);
}

// ---------------------------------------------------------------- randomness

export function rand(f: Fight): () => number {
  return () => rng(mix(f.seed, f.rc++))();
}

// ---------------------------------------------------------------- views and events

export function view(f: Fight): View {
  const uv = (u: Unit | null) =>
    u && { uid: u.uid, def: u.def, up: u.up, raised: u.raised, side: u.side, power: power(f, u), hold: u.hold, maxHold: u.maxHold, marked: u.marked, drowned: u.drowned > 0, kw: u.kw.slice() };
  return {
    lanes: f.lanes.map((l) => ({
      corpses: l.corpses,
      units: [
        [uv(l.units[0][0]), uv(l.units[0][1])],
        [uv(l.units[1][0]), uv(l.units[1][1])],
      ],
    })),
    nerve: [f.r[0].nerve, f.r[1].nerve],
    maxNerve: [f.r[0].maxNerve, f.r[1].maxNerve],
    breath: f.r[0].breath,
    debt: f.r[0].debt,
    cash: f.cash,
    evidence: f.evidence,
    meter: f.meter,
    drives: f.drives,
    heat: f.heat,
    sweeps: f.sweeps,
    hand: f.r[0].hand.map((c) => ({ ...c })),
    foeHand: f.r[1].hand.length,
    deck: [f.r[0].deck.length, f.r[1].deck.length],
    discard: [f.r[0].discard.length, f.r[1].discard.length],
  };
}

function emit(f: Fight, e: FightEvent) {
  if (f.quiet) return;
  e.view = view(f);
  out.push(e);
}

function take(): FightEvent[] {
  const e = out;
  out = [];
  return e;
}

// An engine call made inside another one (the opponent's plays, during its turn) leaves its events
// in the buffer, so the outer call hands back the whole turn in order: your strikes, their cards
// arriving, their strikes. Only the outermost call takes them.
let depth = 0;
function leave(): FightEvent[] {
  depth--;
  return depth === 0 ? take() : [];
}

/** For the preview: what a loud copy of the table just did. */
export const takeEvents = take;

// ---------------------------------------------------------------- the table

export const other = (s: Side): Side => (s === 0 ? 1 : 0);

export function units(f: Fight, side?: Side): Unit[] {
  const r: Unit[] = [];
  for (const l of f.lanes)
    for (const s of [0, 1] as Side[])
      if (side === undefined || side === s) for (const u of l.units[s]) if (u) r.push(u);
  return r;
}

export function findUnit(f: Fight, uid: number): Unit | null {
  for (const u of units(f)) if (u.uid === uid) return u;
  return null;
}

export function power(f: Fight, u: Unit): number {
  let p = u.power;
  if (u.side === 0) for (const k of f.keepsakes) p += keepsake(k)?.power?.(card(u.def), u) ?? 0;
  return Math.max(0, p);
}

function place(f: Fight, u: Unit, side: Side, lane: number, rank: Rank) {
  u.side = side;
  u.lane = lane;
  u.rank = rank;
  f.lanes[lane].units[side][rank] = u;
}

function unplace(f: Fight, u: Unit) {
  const l = f.lanes[u.lane];
  if (l.units[u.side][u.rank] === u) l.units[u.side][u.rank] = null;
}

// ---------------------------------------------------------------- cards in hand

/** What playing a card would cost right now. */
export function costOf(f: Fight, side: Side, c: Inst): { breath: number; cash: number; feed: number; evidence: number; fare: number; heat: number } {
  const d = card(c.def);
  const breath = c.up && d.up?.cost !== undefined ? d.up.cost : d.cost;
  let cash = c.up && d.up?.cash !== undefined ? d.up.cash : (d.cash ?? 0);
  if (side === 0) for (const k of f.keepsakes) cash = keepsake(k)?.cash?.(cash) ?? cash;
  const fare = c.up && d.up?.fare !== undefined ? d.up.fare : (d.fare ?? 0);
  const heat = c.up && d.up?.heat !== undefined ? d.up.heat : (d.heat ?? 0);
  return { breath, cash: side === 0 ? cash : 0, feed: d.feed ?? 0, evidence: side === 0 ? (d.evidence ?? 0) : 0, fare: side === 0 ? fare : 0, heat: side === 0 ? heat : 0 };
}

export function corpsesTotal(f: Fight) {
  return f.lanes.reduce((a, l) => a + l.corpses, 0);
}

/** Can this card be played at all (cost, corpses, a legal target or space)? */
export function canPlay(f: Fight, side: Side, iid: number): boolean {
  if (f.over || f.side !== side) return false;
  const c = f.r[side].hand.find((h) => h.iid === iid);
  if (!c) return false;
  const d = card(c.def);
  if (d.kind === 'curse') return false;
  const k = costOf(f, side, c);
  if (k.breath > f.r[side].breath) return false;
  if (k.cash > f.cash) return false;
  if (k.evidence > (f.evidence ?? 0)) return false;
  if (k.fare > (f.meter ?? 0)) return false;
  if (k.heat > (f.heat ?? 0)) return false;
  return choices(f, side, iid).length > 0;
}

export interface Choice {
  lane?: number;
  rank?: Rank;
  uid?: number;
}

/** Every legal way to play a card: spaces for the dead, targets for rites. */
export function choices(f: Fight, side: Side, iid: number): Choice[] {
  const c = f.r[side].hand.find((h) => h.iid === iid);
  if (!c) return [];
  const d = card(c.def);
  const feed = d.feed ?? 0;
  const res: Choice[] = [];
  if (d.kind === 'dead') {
    for (let lane = 0; lane < f.lanes.length; lane++) {
      if (f.lanes[lane].corpses < feed) continue;
      for (const rank of [0, 1] as Rank[]) if (!f.lanes[lane].units[side][rank]) res.push({ lane, rank });
    }
    return res;
  }
  if (d.kind !== 'rite') return res;
  if (corpsesTotal(f) < feed) return res;
  const probe = (target: Unit | null, lane: number) => !d.can || d.can(ctx(f, side, null, c.up ?? false, target, lane));
  switch (d.target ?? 'none') {
    case 'none':
      if (probe(null, 0)) res.push({});
      break;
    case 'lane':
      for (let lane = 0; lane < f.lanes.length; lane++) if (probe(null, lane)) res.push({ lane });
      break;
    case 'ownSpace':
      for (let lane = 0; lane < f.lanes.length; lane++)
        for (const rank of [0, 1] as Rank[]) if (!f.lanes[lane].units[side][rank] && probe(null, lane)) res.push({ lane, rank });
      break;
    default:
      for (const u of units(f)) {
        if (d.target === 'enemyUnit' && u.side === side) continue;
        if (d.target === 'ownUnit' && u.side !== side) continue;
        if (probe(u, u.lane)) res.push({ uid: u.uid, lane: u.lane });
      }
  }
  return res;
}

/** Play a card. Returns the events (empty if it couldn't be played). */
export function play(f: Fight, side: Side, iid: number, ch: Choice): FightEvent[] {
  if (!canPlay(f, side, iid)) return [];
  // the choice must be one of the legal ones
  if (!choices(f, side, iid).some((x) => x.lane === ch.lane && x.rank === ch.rank && x.uid === ch.uid)) return [];
  depth++;
  const r = f.r[side];
  const hi = r.hand.findIndex((h) => h.iid === iid);
  const c = r.hand[hi];
  const d = card(c.def);
  const k = costOf(f, side, c);
  r.hand.splice(hi, 1);
  r.breath -= k.breath;
  if (k.cash) {
    f.cash -= k.cash;
    emit(f, { t: 'cash', n: -k.cash });
  }
  if (k.evidence) gainEvidence(f, -k.evidence);
  if (k.fare) gainMeter(f, -k.fare);
  if (k.heat) gainHeat(f, -k.heat);
  if (d.kind === 'dead') {
    const lane = ch.lane!;
    if (k.feed) {
      f.lanes[lane].corpses -= k.feed;
      emit(f, { t: 'corpse', lane, n: -k.feed });
    }
    const u = makeUnit(f, d, c, side, lane, ch.rank!);
    place(f, u, side, lane, ch.rank!);
    emit(f, { t: 'play', side, def: d.id, iid: c.iid, lane, rank: ch.rank, uid: u.uid });
    d.play?.(ctx(f, side, u, u.up, null, lane));
    if (side === 0) for (const kk of f.keepsakes) keepsake(kk)?.enter?.(ctx(f, side, u, u.up, null, lane), u);
  } else {
    if (k.feed) eatAnywhere(f, k.feed);
    const target = ch.uid !== undefined ? findUnit(f, ch.uid) : null;
    emit(f, { t: 'play', side, def: d.id, iid: c.iid, lane: ch.lane, rank: ch.rank, uid: ch.uid });
    f.riteCount++;
    d.play?.(ctx(f, side, null, c.up ?? false, target, ch.lane ?? target?.lane ?? 0, ch.rank));
    r.discard.push(c);
    for (const u of units(f)) card(u.def).onRite?.(ctx(f, u.side, u, u.up, null, u.lane));
  }
  checkEnd(f);
  return leave();
}

function eatAnywhere(f: Fight, n: number) {
  while (n > 0) {
    let best = -1;
    for (let i = 0; i < f.lanes.length; i++) if (f.lanes[i].corpses > 0 && (best < 0 || f.lanes[i].corpses > f.lanes[best].corpses)) best = i;
    if (best < 0) return;
    f.lanes[best].corpses--;
    emit(f, { t: 'corpse', lane: best, n: -1 });
    n--;
  }
}

function makeUnit(f: Fight, d: CardDef, c: Inst | null, side: Side, lane: number, rank: Rank, up = c?.up ?? false): Unit {
  const hold = (d.hold ?? 1) + (up ? (d.up?.hold ?? 0) : 0);
  return {
    uid: f.uid++,
    def: d.id,
    iid: c ? c.iid : -1,
    up,
    raised: !!c?.raised,
    side,
    owner: side,
    lane,
    rank,
    power: (d.power ?? 0) + (up ? (d.up?.power ?? 0) : 0),
    hold,
    maxHold: hold,
    kw: [...(d.kw ?? []), ...(up ? (d.up?.kw ?? []) : [])],
    marked: false,
    drowned: 0,
    risen: false,
    token: !c || !!d.token,
    bornTurn: f.turn,
  };
}

// ---------------------------------------------------------------- drawing and breath

function drawCards(f: Fight, side: Side, n: number) {
  const r = f.r[side];
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (!r.deck.length) {
      if (!r.discard.length) break;
      r.deck = shuffle(rand(f), r.discard);
      r.discard = [];
    }
    const c = r.deck.pop()!;
    if (r.hand.length >= HAND_LIMIT) {
      r.discard.push(c);
      if (side === 0) emit(f, { t: 'say', text: 'Your hand is full. A card slips to the floor.' });
      continue;
    }
    r.hand.push(c);
    drawn++;
  }
  if (drawn) emit(f, { t: 'draw', side, n: drawn });
}

/** Breath for a reader's nth turn: 2, 3, 4, then 5 (rivals and bosses breathe a little deeper). */
export function turnBreath(f: Fight, side: Side, turn: number): number {
  const bonus = side === 1 ? (foeDef(f.foe).breath ?? 0) : 0;
  return Math.max(0, Math.min(MAX_BREATH, 1 + turn) + bonus - f.r[side].debt);
}

export function startTurn(f: Fight, side: Side) {
  f.side = side;
  const r = f.r[side];
  r.turns++;
  r.breath = turnBreath(f, side, r.turns);
  r.debt = 0;
  if (side === 0 && r.turns === 1) for (const k of f.keepsakes) r.breath += keepsake(k)?.firstBreath ?? 0;
  emit(f, { t: 'turn', side });
  if (r.turns > 1) drawCards(f, side, 2);
  else if (side === 0) {
    let extra = 0;
    for (const k of f.keepsakes) extra += keepsake(k)?.firstDraw ?? 0;
    if (extra) drawCards(f, side, extra);
  }
  emit(f, { t: 'breath', side, n: r.breath });
  if (side === 0) readerTurnStart(f);
}

// ---------------------------------------------------------------- Ja'Monte: the spread and the phone

/** His reading fires (past on the first turn, present every turn, future on the fourth), then the line. */
function readerTurnStart(f: Fight) {
  const turn = f.r[0].turns;
  if (f.meter !== undefined) {
    f.drives = 1;
    gainMeter(f, 1);
  }
  if (f.heat !== undefined) f.sweeps = 1;
  if (f.spread) {
    const pos: [0 | 1 | 2, 'past' | 'present' | 'future'][] = [
      [0, 'past'],
      [1, 'present'],
      [2, 'future'],
    ];
    for (const [i, key] of pos) {
      const id = f.spread[i];
      if (!id) continue;
      if ((i === 0 && turn !== 1) || (i === 2 && turn !== 4)) continue;
      const t = tarot(id);
      const reading = t[key];
      if (i === 1 && (id === 'priestess' || reading.text === '')) continue; // a standing rule, not an act
      emit(f, { t: 'spread', pos: i, id, text: `${t.name}, ${['behind you', 'with you', 'come to pass'][i]}: ${reading.text}` });
      reading.run(ctx(f, 0, null));
      if (f.over) return;
    }
  }
  const call = f.call;
  if (!call) return;
  if (call.on) lineTick(f);
  if (f.over) return;
  const priestessFirst = turn === 1 && f.spread?.[0] === 'priestess';
  if (!call.on && !call.ringing && (turn % 2 === 0 || priestessFirst)) ring(f);
}

function ring(f: Fight) {
  const call = f.call!;
  if (!call.pool.length) return;
  let i = call.pool.findIndex((id) => id !== call.last);
  if (i < 0) i = 0;
  const [id] = call.pool.splice(i, 1);
  call.pool.push(id); // back of the queue: they call again later
  call.ringing = id;
  emit(f, { t: 'call', what: 'ring', caller: id });
}

// ---------------------------------------------------------------- Lorraine: the case

export const EVIDENCE_MAX = 6;

function gainEvidence(f: Fight, n: number) {
  if (f.evidence === undefined || n === 0) return;
  const next = Math.max(0, Math.min(EVIDENCE_MAX, f.evidence + n));
  const d = next - f.evidence;
  if (!d) return;
  f.evidence = next;
  emit(f, { t: 'evidence', n: d });
}

/** Once a turn she can lean on one of theirs. It takes a Breath. */
export const INTERROGATE_COST = 1;
export function canInterrogate(f: Fight): boolean {
  return f.evidence !== undefined && !f.over && f.side === 0 && f.asked !== f.r[0].turns && f.r[0].breath >= INTERROGATE_COST && units(f, 1).length > 0;
}

/** Interrogate one of theirs: it's marked, their hand is shown this turn, and the case grows. */
export function interrogate(f: Fight, uid: number): FightEvent[] {
  const u = findUnit(f, uid);
  if (!canInterrogate(f) || !u || u.side !== 1) return [];
  depth++;
  f.asked = f.r[0].turns;
  f.r[0].breath -= INTERROGATE_COST;
  emit(f, { t: 'breath', side: 0, n: f.r[0].breath });
  emit(f, { t: 'interrogate', uid });
  if (!u.marked) {
    u.marked = true;
    emit(f, { t: 'mark', uid });
  }
  gainEvidence(f, 1);
  f.revealed = f.turn;
  emit(f, { t: 'reveal' });
  return leave();
}

// ---------------------------------------------------------------- Birdie: the meter and the drive

export const METER_MAX = 8;
/** What every click left on the meter pays when a fight is won. */
export const METER_PAY = 2;

function gainMeter(f: Fight, n: number) {
  if (f.meter === undefined || n === 0) return;
  const next = Math.max(0, Math.min(METER_MAX, f.meter + n));
  const d = next - f.meter;
  if (!d) return;
  f.meter = next;
  emit(f, { t: 'meter', n: d });
}

/** Where one of hers could drive to: the space beside it in the next lane over, either way (empty, or one of hers to trade places with). */
export function driveTargets(f: Fight, uid: number): { lane: number; swap?: number }[] {
  const u = findUnit(f, uid);
  if (!u || u.side !== 0) return [];
  const res: { lane: number; swap?: number }[] = [];
  for (const dl of [-1, 1]) {
    const lane = u.lane + dl;
    if (lane < 0 || lane >= f.lanes.length) continue;
    const there = f.lanes[lane].units[0][u.rank];
    res.push({ lane, swap: there ? there.uid : undefined });
  }
  return res;
}

export function canDrive(f: Fight): boolean {
  return f.meter !== undefined && !f.over && f.side === 0 && (f.drives ?? 0) > 0 && units(f, 0).length > 0;
}

/** Drive one of hers into the lane beside it. If one of hers is standing there, they trade places. */
export function drive(f: Fight, uid: number, lane: number): FightEvent[] {
  const u = findUnit(f, uid);
  if (!canDrive(f) || !u || u.side !== 0) return [];
  const t = driveTargets(f, uid).find((x) => x.lane === lane);
  if (!t) return [];
  depth++;
  f.drives = (f.drives ?? 1) - 1;
  const from = u.lane;
  const rank = u.rank;
  const mate = t.swap !== undefined ? findUnit(f, t.swap) : null;
  unplace(f, u);
  if (mate) {
    unplace(f, mate);
    place(f, mate, 0, from, rank);
  }
  place(f, u, 0, lane, rank);
  emit(f, { t: 'drive', uid, from, lane, swap: mate?.uid });
  card(u.def).drove?.(ctx(f, 0, u, u.up, null, lane));
  if (mate && onTable(f, mate)) card(mate.def).drove?.(ctx(f, 0, mate, mate.up, null, from));
  checkEnd(f);
  return leave();
}

// ---------------------------------------------------------------- Teo: the boiler and the broom

/** The boiler starts each fight banked low; from HOT up it scalds their front row at the end of his turn; at BLOWS it blows. */
export const BOILER_START = 3;
export const BOILER_HOT = 5;
export const BOILER_BLOWS = 10;
/** What a blowout does: to every unit on the table, and to him. */
export const BLOW_DAMAGE = 3;
export const BLOW_HURT = 2;
/** What a corpse is worth in the boiler. */
export const HEAT_PER_CORPSE = 2;

function gainHeat(f: Fight, n: number) {
  if (f.heat === undefined || n === 0) return;
  const next = Math.max(0, f.heat + n);
  const d = next - f.heat;
  if (!d) return;
  f.heat = next;
  emit(f, { t: 'heat', n: d });
  if (f.heat >= BOILER_BLOWS) blow(f);
}

/** The boiler blows: the fire's out, everything on the table takes 3 (his too), and so does he, a little. */
function blow(f: Fight) {
  const was = f.heat ?? 0;
  f.heat = 0;
  emit(f, { t: 'blow' });
  emit(f, { t: 'heat', n: -was });
  for (const u of units(f)) damageUnit(f, u, BLOW_DAMAGE);
  hitReader(f, 0, BLOW_HURT);
}

/** From HOT up, at the end of his turn, the pipes scald every one of theirs standing in front. */
function scald(f: Fight) {
  const fronts = f.lanes.map((l) => l.units[1][0]).filter((u): u is Unit => !!u);
  if (!fronts.length) return;
  emit(f, { t: 'scald' });
  for (const u of fronts) damageUnit(f, u, 1);
}

/** A lane's corpses go in the boiler: a click of heat each. */
function sweepLane(f: Fight, lane: number): number {
  const l = f.lanes[lane];
  if (!l || l.corpses <= 0 || f.heat === undefined) return 0;
  const n = l.corpses;
  l.corpses = 0;
  emit(f, { t: 'sweep', lane, n });
  gainHeat(f, n * HEAT_PER_CORPSE);
  return n;
}

export function canSweep(f: Fight): boolean {
  return f.heat !== undefined && !f.over && f.side === 0 && (f.sweeps ?? 0) > 0 && f.lanes.some((l) => l.corpses > 0);
}

/** Once a turn (more with some cards) he sweeps up a lane: its corpses go in the boiler. */
export function sweep(f: Fight, lane: number): FightEvent[] {
  if (!canSweep(f) || !((f.lanes[lane]?.corpses ?? 0) > 0)) return [];
  depth++;
  f.sweeps = (f.sweeps ?? 1) - 1;
  sweepLane(f, lane);
  checkEnd(f);
  return leave();
}

/** What the current caller costs a turn: Orion on the table takes the edge off, so does the Priestess. */
export function linePrice(f: Fight, id: string): number {
  let price = caller(id).price;
  if (f.spread?.[1] === 'priestess') price -= 1;
  if (units(f, 0).some((u) => u.def === 'orion')) price = 0;
  return Math.max(0, price);
}

function lineTick(f: Fight) {
  const call = f.call!;
  const id = call.on!;
  const k = caller(id);
  call.ticks++;
  k.tick(ctx(f, 0, null));
  if (f.over) return;
  const price = linePrice(f, id);
  const r = f.r[0];
  const paid = Math.min(price, r.nerve - 1); // the line never takes your last breath
  if (paid > 0) {
    r.nerve -= paid;
    emit(f, { t: 'nerve', side: 0, n: -paid });
  }
  if (k.wage) {
    f.cash += k.wage;
    call.paid += k.wage;
    emit(f, { t: 'cash', n: k.wage });
  }
  emit(f, { t: 'call', what: 'tick', caller: id, nerve: paid, cash: k.wage });
}

/** Pick up the ringing line: the caller's gift (and price, and wage) start now. */
export function pickUp(f: Fight): FightEvent[] {
  const call = f.call;
  if (f.over || f.side !== 0 || !call?.ringing) return [];
  depth++;
  if (call.on) {
    emit(f, { t: 'call', what: 'down', caller: call.on });
    call.last = call.on;
  }
  call.on = call.ringing;
  call.ringing = null;
  call.ticks = 0;
  emit(f, { t: 'call', what: 'up', caller: call.on });
  lineTick(f);
  checkEnd(f);
  return leave();
}

/** Hang up on whoever's on the line. */
export function hangUp(f: Fight): FightEvent[] {
  const call = f.call;
  if (f.over || f.side !== 0 || !call?.on) return [];
  depth++;
  emit(f, { t: 'call', what: 'down', caller: call.on });
  call.last = call.on;
  call.on = null;
  call.ticks = 0;
  return leave();
}

// ---------------------------------------------------------------- strikes, deaths, steps

/** Where a strike from this unit lands: a unit, or null for the reader. */
export function strikeTarget(f: Fight, u: Unit): Unit | null {
  const o = other(u.side);
  const l = f.lanes[u.lane];
  if (u.kw.includes('pierce')) {
    const b = l.units[o][1];
    if (b) return b;
  } else {
    const fr = l.units[o][0];
    if (fr) return fr;
  }
  // a guard in a neighbouring lane takes a hit meant for its reader
  let guard: Unit | null = null;
  for (const dl of [-1, 1]) {
    const g = f.lanes[u.lane + dl]?.units[o][0];
    if (g && g.kw.includes('guard') && (!guard || g.hold > guard.hold)) guard = g;
  }
  return guard;
}

function strikePhase(f: Fight, side: Side) {
  for (let lane = 0; lane < f.lanes.length; lane++) {
    for (const rank of [0, 1] as Rank[]) {
      const u = f.lanes[lane].units[side][rank];
      if (!u) continue;
      if (rank === 1 && !u.kw.includes('reach')) continue;
      if (u.drowned > 0) {
        u.drowned = 0;
        emit(f, { t: 'say', text: `${card(u.def).name} is still under water.` });
        continue;
      }
      const p = power(f, u);
      if (p <= 0) continue;
      const hit = strikeTarget(f, u);
      const dmg = hit && hit.marked ? p * 2 : p;
      emit(f, { t: 'strike', uid: u.uid, to: hit ? hit.uid : null, side, dmg, lane });
      const c = ctx(f, side, u, u.up, hit, lane);
      if (hit) {
        const wasAlive = hit.hold > 0;
        const before = hit.hold;
        damageUnit(f, hit, dmg);
        const dead = hit.hold <= 0 || !onTable(f, hit);
        // a strike that kills carries through: what's left over hits the reader behind
        if (dead && dmg > before) {
          hitReader(f, other(side), dmg - before);
          if (f.over) return;
        }
        if (!dead) {
          if (u.kw.includes('drown')) {
            hit.drowned = 1;
            emit(f, { t: 'drown', uid: hit.uid });
          }
          if (u.kw.includes('marker') && !hit.marked) {
            hit.marked = true;
            emit(f, { t: 'mark', uid: hit.uid });
          }
        }
        card(u.def).strike?.(c, hit, dmg);
        if (wasAlive && dead && onTable(f, u)) card(u.def).kill?.(c, hit);
      } else {
        hitReader(f, other(side), dmg);
        card(u.def).strike?.(c, null, dmg);
      }
      if (f.over) return;
    }
  }
}

function onTable(f: Fight, u: Unit) {
  return f.lanes[u.lane]?.units[u.side][u.rank] === u;
}

function stepUp(f: Fight) {
  for (const l of f.lanes)
    for (const s of [0, 1] as Side[]) {
      const b = l.units[s][1];
      if (!l.units[s][0] && b) {
        l.units[s][1] = null;
        l.units[s][0] = b;
        b.rank = 0;
        emit(f, { t: 'step', uid: b.uid });
      }
    }
}

function damageUnit(f: Fight, u: Unit, n: number) {
  if (n <= 0 || !onTable(f, u)) return;
  u.hold -= n;
  emit(f, { t: 'damage', uid: u.uid, n });
  if (u.hold <= 0) die(f, u);
}

function die(f: Fight, u: Unit) {
  if (!onTable(f, u)) return;
  const d = card(u.def);
  if (u.kw.includes('restless') && !u.risen) {
    u.risen = true;
    u.hold = 1;
    u.marked = false;
    emit(f, { t: 'rise', uid: u.uid });
    return;
  }
  unplace(f, u);
  f.lanes[u.lane].corpses++;
  emit(f, { t: 'death', uid: u.uid, lane: u.lane, side: u.side, def: u.def });
  emit(f, { t: 'corpse', lane: u.lane, n: 1 });
  if (!u.token && u.iid >= 0) {
    const inst: Inst = { iid: u.iid, def: u.def, up: u.up, raised: u.raised };
    f.r[u.owner].discard.push(inst);
    if (u.owner === 1 && d.raise !== false && !f.killed.some((k) => k.iid === u.iid)) f.killed.push(inst);
  }
  // Lorraine's case: a marked one of theirs going down is evidence
  if (u.side === 1 && u.marked && f.evidence !== undefined) gainEvidence(f, 1);
  for (const w of units(f)) card(w.def).onDeath?.(ctx(f, w.side, w, w.up, null, w.lane), u);
  // Kaz's commission: a dollar for every enemy that goes down
  if (u.side === 1 && f.hero === 'kaz') {
    f.cash += 1;
    emit(f, { t: 'cash', n: 1 });
  }
  // a Short Sale on this one pays out
  const short = f.shorts?.find((x) => x.uid === u.uid);
  if (short) {
    f.shorts = (f.shorts ?? []).filter((x) => x !== short);
    f.cash += short.pay;
    emit(f, { t: 'cash', n: short.pay });
    emit(f, { t: 'say', text: 'The short pays out.' });
  }
  d.death?.(ctx(f, u.side, u, u.up, null, u.lane));
}

function hitReader(f: Fight, side: Side, n: number) {
  if (n <= 0) return;
  f.r[side].nerve -= n;
  emit(f, { t: 'nerve', side, n: -n });
  checkEnd(f);
}

function checkEnd(f: Fight) {
  if (f.over) return;
  if (f.r[1].nerve <= 0) f.over = 'won';
  else if (f.r[0].nerve <= 0) f.over = 'lost';
  if (f.over) emit(f, { t: 'end', result: f.over });
}

function endOfTurn(f: Fight, side: Side) {
  if (side === 0 && f.call?.ringing) {
    emit(f, { t: 'call', what: 'missed', caller: f.call.ringing });
    f.call.last = f.call.ringing;
    f.call.ringing = null;
  }
  strikePhase(f, side);
  if (f.over) return;
  if (side === 0 && f.heat !== undefined && f.heat >= BOILER_HOT) {
    scald(f);
    if (f.over) return;
  }
  stepUp(f);
  for (const c of f.r[side].hand.slice()) card(c.def).held?.(ctx(f, side, null, c.up ?? false));
  for (const u of units(f, side)) {
    card(u.def).endTurn?.(ctx(f, side, u, u.up, null, u.lane));
    if (f.over) return;
  }
  if (side === 1) foeDef(f.foe).endTurn?.(ctx(f, 1, null));
  stepUp(f);
  checkEnd(f);
}

// ---------------------------------------------------------------- turns

/** You end your turn: your strikes, their whole turn, and the start of your next one. */
export function endTurn(f: Fight): FightEvent[] {
  if (f.over || f.side !== 0) return [];
  depth++;
  endOfTurn(f, 0);
  if (!f.over) {
    f.turn++;
    startTurn(f, 1);
    executePlan(f);
    if (!f.over) endOfTurn(f, 1);
    if (!f.over) {
      f.turn++;
      startTurn(f, 0);
      f.plan = makePlan(f);
    }
  }
  return leave();
}

/** For the lookahead and the bot: run one side's end of turn without the other's reply. */
export function endTurnOnly(f: Fight, side: Side) {
  endOfTurn(f, side);
}

// ---------------------------------------------------------------- what cards can do

export function ctx(f: Fight, side: Side, self: Unit | null, up = self?.up ?? false, target: Unit | null = null, lane = self?.lane ?? 0, rank?: Rank): Ctx {
  const r = rand(f);
  const c: Ctx = {
    f,
    side,
    self,
    up,
    target,
    lane,
    rank,
    rnd: r,
    other: () => other(side),
    damage: (u, n) => damageUnit(f, u, n),
    hitReader: (s, n) => hitReader(f, s, n),
    healNerve: (s, n) => {
      const rd = f.r[s];
      const h = Math.min(n, rd.maxNerve - rd.nerve);
      if (h <= 0) return;
      rd.nerve += h;
      emit(f, { t: 'nerve', side: s, n: h });
    },
    heal: (u, n) => {
      if (!onTable(f, u)) return;
      const h = Math.min(n, u.maxHold - u.hold);
      if (h <= 0) return;
      u.hold += h;
      emit(f, { t: 'heal', uid: u.uid, n: h });
    },
    buff: (u, p, h) => {
      if (!onTable(f, u)) return;
      u.power += p;
      u.hold += h;
      u.maxHold += h;
      emit(f, { t: 'buff', uid: u.uid, power: p, hold: h });
      if (u.hold <= 0) die(f, u);
    },
    destroy: (u) => {
      if (!onTable(f, u)) return;
      u.risen = true; // destroyed means destroyed
      u.hold = 0;
      emit(f, { t: 'damage', uid: u.uid, n: 0 });
      die(f, u);
    },
    summon: (defId, s, ln, rk, upg = false) => {
      const l = f.lanes[ln];
      if (!l) return null;
      let at: Rank | null = rk ?? null;
      if (at === null) at = !l.units[s][0] ? 0 : !l.units[s][1] ? 1 : null;
      if (at === null || l.units[s][at]) return null;
      const d = card(defId);
      const u = makeUnit(f, d, null, s, ln, at, upg);
      place(f, u, s, ln, at);
      emit(f, { t: 'play', side: s, def: d.id, iid: -1, lane: ln, rank: at, uid: u.uid });
      d.play?.(ctx(f, s, u, u.up, null, ln));
      return u;
    },
    draw: (s, n) => drawCards(f, s, n),
    gainBreath: (s, n) => {
      f.r[s].breath += n;
      emit(f, { t: 'breath', side: s, n: f.r[s].breath });
    },
    owe: (s, n) => {
      f.r[s].debt += n;
    },
    addCorpses: (ln, n) => {
      if (n <= 0 || !f.lanes[ln]) return;
      f.lanes[ln].corpses += n;
      emit(f, { t: 'corpse', lane: ln, n });
    },
    takeCorpses: (ln, n) => {
      const l = f.lanes[ln];
      const k = Math.min(n, l.corpses);
      if (k <= 0) return 0;
      l.corpses -= k;
      emit(f, { t: 'corpse', lane: ln, n: -k });
      return k;
    },
    gainCash: (n) => {
      if (side !== 0 || n === 0) return;
      f.cash = Math.max(0, f.cash + n);
      emit(f, { t: 'cash', n });
    },
    mark: (u) => {
      if (!onTable(f, u) || u.marked) return;
      u.marked = true;
      emit(f, { t: 'mark', uid: u.uid });
    },
    drown: (u, turns = 1) => {
      if (!onTable(f, u)) return;
      u.drowned = Math.max(u.drowned, turns);
      emit(f, { t: 'drown', uid: u.uid });
    },
    control: (u, s) => {
      if (!onTable(f, u) || u.side === s) return false;
      const l = f.lanes[u.lane];
      const rk: Rank | null = !l.units[s][0] ? 0 : !l.units[s][1] ? 1 : null;
      if (rk === null) return false;
      unplace(f, u);
      place(f, u, s, u.lane, rk);
      emit(f, { t: 'control', uid: u.uid, side: s });
      stepUp(f);
      return true;
    },
    bounce: (u) => {
      if (!onTable(f, u)) return;
      unplace(f, u);
      emit(f, { t: 'leave', uid: u.uid });
      if (!u.token && u.iid >= 0) {
        const rd = f.r[u.owner];
        const inst: Inst = { iid: u.iid, def: u.def, up: u.up, raised: u.raised };
        if (rd.hand.length < HAND_LIMIT) rd.hand.push(inst);
        else rd.discard.push(inst);
      }
      stepUp(f);
    },
    recall: (s, pred) => {
      const rd = f.r[s];
      for (let i = rd.discard.length - 1; i >= 0; i--)
        if (pred(card(rd.discard[i].def)) && rd.hand.length < HAND_LIMIT) {
          rd.hand.push(rd.discard.splice(i, 1)[0]);
          emit(f, { t: 'draw', side: s, n: 1 });
          return true;
        }
      return false;
    },
    reveal: () => {
      f.revealed = f.turn;
      emit(f, { t: 'reveal' });
    },
    say: (text) => emit(f, { t: 'say', text, side }),
    ring: () => {
      if (side === 0 && f.call && !f.call.ringing && !f.call.on) ring(f);
    },
    callAgain: (n) => {
      const id = f.call?.on;
      if (side !== 0 || !id) return;
      for (let i = 0; i < n && !f.over; i++) caller(id).tick(ctx(f, 0, null));
    },
    gainEvidence: (n) => gainEvidence(f, n),
    evidence: () => f.evidence ?? 0,
    gainMeter: (n) => gainMeter(f, n),
    meter: () => f.meter ?? 0,
    gainHeat: (n) => gainHeat(f, n),
    heat: () => f.heat ?? 0,
    moreSweeps: (n) => {
      if (side === 0 && f.sweeps !== undefined) f.sweeps += n;
    },
    sweep: (lane) => (side === 0 ? sweepLane(f, lane) : 0),
    moreDrives: (n) => {
      if (side === 0 && f.drives !== undefined) f.drives += n;
    },
    drag: (u) => {
      if (!onTable(f, u) || u.rank !== 0) return false;
      const l = f.lanes[u.lane];
      if (l.units[u.side][1]) return false;
      l.units[u.side][0] = null;
      l.units[u.side][1] = u;
      u.rank = 1;
      emit(f, { t: 'step', uid: u.uid });
      return true;
    },
    payNerve: (n) => {
      const rd = f.r[side];
      const paid = Math.min(n, rd.nerve - 1);
      if (paid <= 0) return;
      rd.nerve -= paid;
      emit(f, { t: 'nerve', side, n: -paid });
    },
    units: (s) => units(f, s),
    at: (s, ln, rk) => f.lanes[ln]?.units[s][rk] ?? null,
    power: (u) => power(f, u),
  };
  return c;
}

export function isRevealed(f: Fight) {
  return !!f.sight || f.revealed >= f.turn;
}
