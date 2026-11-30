// How a reader decides. Greedy with a short lookahead: try every card in every legal space or
// target on a copy of the table, end the turn there (strikes and all), and keep the play that
// leaves the table best. The opponent makes its plan a turn early, so you can see its tells;
// the same code plays your side in the balance simulator.
import { card } from '../content/cards';
import { foe as foeDef } from '../content/foes';
import { BOILER_BLOWS, BOILER_HOT, HEAT_PER_CORPSE, canDrive, canPlay, canSweep, choices, costOf, drive, driveTargets, endTurnOnly, findUnit, other, play, power, startTurn, strikeTarget, sweep, takeEvents, turnBreath, units, type Choice } from './fight';
import type { Fight, FightEvent, PlanStep, Rank, Side } from './types';

export function clone(f: Fight): Fight {
  const c = JSON.parse(JSON.stringify(f)) as Fight;
  c.quiet = true;
  return c;
}

const KW: Record<string, number> = { guard: 1.2, reach: 1.4, pierce: 1.6, restless: 1.6, drown: 1.2, marker: 1.2 };

/** How good the table looks for `side`. */
export function evaluate(f: Fight, side: Side): number {
  const o = other(side);
  if (f.over) {
    const winner = f.over === 'won' ? 0 : 1;
    return winner === side ? 1e5 : -1e5;
  }
  let s = f.r[side].nerve * 1.0 - f.r[o].nerve * 1.25;
  for (const l of f.lanes)
    for (const sd of [0, 1] as Side[])
      for (const u of l.units[sd]) {
        if (!u) continue;
        let v = power(f, u) * 1.6 + Math.max(0, u.hold) * 1.0;
        for (const k of u.kw) v += k === 'restless' && u.risen ? 0 : (KW[k] ?? 0);
        if (u.marked) v -= 1.5;
        if (u.drowned) v -= 1;
        s += sd === side ? v : -v;
      }
  // what each front line is about to do to the other reader
  for (const l of f.lanes) {
    for (const sd of [0, 1] as Side[]) {
      const u = l.units[sd][0];
      if (!u || u.drowned) continue;
      if (!strikeTarget(f, u)) s += (sd === side ? 1 : -1) * power(f, u) * 0.9;
    }
  }
  s += f.r[side].hand.length * 0.6;
  s -= f.r[side].debt * 1.5;
  if (side === 0) s += f.cash * 0.12;
  // Birdie's meter: every click pays $2 at the end, or buys a Fare card now
  if (f.meter !== undefined) s += (side === 0 ? 1 : -1) * f.meter * 0.3;
  // Teo's boiler: heat buys cards, and from HOT up it scalds their front row every turn; near the red line it's a risk
  if (f.heat !== undefined) {
    const h = f.heat;
    const v = h * 0.2 + (h >= BOILER_HOT ? 1.2 : 0) - (h >= BOILER_BLOWS - 2 ? 0.6 : 0);
    s += side === 0 ? v : -v;
  }
  return s;
}

/** Play the rest of the turn out on a copy: her end of turn, then theirs. How the table looks for her after. */
function throughTheirTurn(g: Fight): number {
  endTurnOnly(g, 0);
  if (!g.over) {
    g.turn++;
    startTurn(g, 1);
    executePlan(g);
    if (!g.over) endTurnOnly(g, 1);
  }
  return evaluate(g, 0);
}

/** Teo's best sweep right now, if one is worth it: each lane tried on a copy, through his end of turn and their next one. */
export function bestSweep(f: Fight, threshold = 0.3): { lane: number; gain: number } | null {
  if (!canSweep(f)) return null;
  const base = throughTheirTurn(clone(f));
  let best: { lane: number; gain: number } | null = null;
  for (let lane = 0; lane < f.lanes.length; lane++) {
    if (f.lanes[lane].corpses <= 0) continue;
    const g = clone(f);
    sweep(g, lane);
    const gain = throughTheirTurn(g) - base;
    if (gain > threshold && (!best || gain > best.gain)) best = { lane, gain };
  }
  return best;
}

/** Birdie's best drive right now, if one is worth it: each is tried on a copy, through her end of turn and their next one. */
export function bestDrive(f: Fight, threshold = 0.5): { uid: number; lane: number; gain: number } | null {
  if (!canDrive(f)) return null;
  const base = throughTheirTurn(clone(f));
  let best: { uid: number; lane: number; gain: number } | null = null;
  for (const u of units(f, 0))
    for (const t of driveTargets(f, u.uid)) {
      if (t.swap !== undefined && t.swap < u.uid) continue; // trading places is the same drive from either end
      const g = clone(f);
      drive(g, u.uid, t.lane);
      const gain = throughTheirTurn(g) - base;
      if (gain > threshold && (!best || gain > best.gain)) best = { uid: u.uid, lane: t.lane, gain };
    }
  return best;
}

/** The best single play for `side` right now, if any is worth making. */
export function bestPlay(f: Fight, side: Side, threshold = 0.25): { iid: number; ch: Choice; gain: number } | null {
  const base = clone(f);
  endTurnOnly(base, side);
  const baseScore = evaluate(base, side);
  let best: { iid: number; ch: Choice; gain: number } | null = null;
  const seen = new Set<string>();
  for (const c of f.r[side].hand) {
    const key = c.def + (c.up ? '+' : '');
    if (seen.has(key)) continue;
    seen.add(key);
    const k = costOf(f, side, c);
    if (k.breath > f.r[side].breath || (side === 0 && k.cash > f.cash)) continue;
    const d = card(c.def);
    if (d.kind === 'curse') continue;
    for (const ch of choices(f, side, c.iid)) {
      const g = clone(f);
      play(g, side, c.iid, ch);
      const bonus = d.aiBonus ? d.aiBonus(g, side) : 0;
      endTurnOnly(g, side);
      const gain = evaluate(g, side) - baseScore + bonus;
      if (gain > threshold && (!best || gain > best.gain)) best = { iid: c.iid, ch, gain };
    }
  }
  return best;
}

/** Play out a whole turn's cards for `side` (the bot, and the plan). */
export function greedyTurn(f: Fight, side: Side, record?: PlanStep[]) {
  for (let guard = 0; guard < 12 && !f.over; guard++) {
    const b = bestPlay(f, side);
    if (!b) return;
    const c = f.r[side].hand.find((h) => h.iid === b.iid)!;
    const d = card(c.def);
    record?.push({ iid: c.iid, def: c.def, lane: b.ch.lane, rank: b.ch.rank, rite: d.kind === 'rite' });
    play(f, side, b.iid, b.ch);
  }
}

/** At the start of your turn, the opponent decides its next one: these are its tells. */
export function makePlan(f: Fight): PlanStep[] {
  if (f.over) return [];
  // a scripted opponent (the lesson) plays what it was told to, while the script lasts
  const script = foeDef(f.foe).script?.[f.r[1].turns];
  if (script) {
    const used = new Set<number>();
    const steps: PlanStep[] = [];
    for (const s of script) {
      const c = f.r[1].hand.find((h) => h.def === s.def && !used.has(h.iid));
      if (!c) continue;
      used.add(c.iid);
      steps.push({ iid: c.iid, def: c.def, lane: s.lane, rank: s.rank, rite: card(c.def).kind === 'rite' });
    }
    return steps;
  }
  const g = clone(f);
  g.side = 1;
  const r = g.r[1];
  r.breath = turnBreath(g, 1, r.turns + 1);
  r.debt = 0;
  const steps: PlanStep[] = [];
  greedyTurn(g, 1, steps);
  return steps;
}

/** The opponent's turn: carry out the plan it showed, adapting where the table changed. */
export function executePlan(f: Fight): FightEvent[] {
  const plan = f.plan;
  f.plan = [];
  // inside a turn these come back empty (the turn returns everything); on its own, they're the plays
  const evs: FightEvent[] = [];
  for (const step of plan) {
    if (f.over) return evs;
    const c = f.r[1].hand.find((h) => h.iid === step.iid);
    if (!c) continue;
    const k = costOf(f, 1, c);
    if (k.breath > f.r[1].breath) continue;
    const opts = choices(f, 1, c.iid);
    if (!opts.length) continue;
    let ch = opts.find((o) => o.lane === step.lane && o.rank === step.rank && !step.rite);
    if (!ch) {
      // the table changed: pick the best place or target for this card now
      const base = clone(f);
      endTurnOnly(base, 1);
      const baseScore = evaluate(base, 1);
      let bestGain = -Infinity;
      for (const o of opts) {
        const g = clone(f);
        play(g, 1, c.iid, o);
        endTurnOnly(g, 1);
        const gain = evaluate(g, 1) - baseScore;
        if (gain > bestGain) {
          bestGain = gain;
          ch = o;
        }
      }
      if (step.rite && bestGain < -0.5) continue;
    }
    if (ch) evs.push(...play(f, 1, c.iid, ch));
  }
  return evs;
}

/** One strike in the preview: who swings, at what (a unit, or null for the reader), and for how much. */
export interface Swing {
  uid: number;
  side: Side;
  lane: number;
  to: number | null;
  dmg: number;
}

/** Everything ending your turn now would do, blow by blow, for drawing on the table. */
export interface Preview {
  me: number; // Nerve you'd lose
  them: number; // Nerve they'd lose to your strikes
  lethal: boolean;
  win: boolean;
  swings: Swing[]; // yours first (the end of your turn), then theirs (the end of their next one)
  hurt: Record<number, { n: number; side: Side }>; // damage each unit would take, and from whom
  dies: Record<number, Side>; // units that would go down, and whose blow did it
  arrivals: { uid: number; def: string; lane: number; rank: Rank }[]; // what they'd put down
}

export function preview(f: Fight): Preview {
  const g = clone(f);
  g.quiet = false;
  takeEvents();
  const me = g.r[0].nerve;
  const them = g.r[1].nerve;
  const read = (evs: FightEvent[], by: Side, p: Preview) => {
    for (const e of evs) {
      if (e.t === 'strike') p.swings.push({ uid: e.uid, side: e.side, lane: e.lane, to: e.to, dmg: e.dmg });
      else if (e.t === 'damage') {
        const h = p.hurt[e.uid] ?? { n: 0, side: by };
        h.n += e.n;
        p.hurt[e.uid] = h;
      } else if (e.t === 'death') p.dies[e.uid] = by;
      else if (e.t === 'play' && e.side === 1 && by === 1 && e.uid !== undefined && e.lane !== undefined && e.rank !== undefined) p.arrivals.push({ uid: e.uid, def: e.def, lane: e.lane, rank: e.rank });
    }
  };
  const p: Preview = { me: 0, them: 0, lethal: false, win: false, swings: [], hurt: {}, dies: {}, arrivals: [] };
  endTurnOnly(g, 0);
  read(takeEvents(), 0, p);
  p.them = Math.max(0, them - Math.max(0, g.r[1].nerve));
  p.win = g.over === 'won';
  if (!g.over) {
    g.turn++;
    startTurn(g, 1);
    const plays = executePlan(g);
    if (!g.over) endTurnOnly(g, 1);
    read([...plays, ...takeEvents()], 1, p);
  }
  p.me = Math.max(0, me - Math.max(0, g.r[0].nerve));
  p.lethal = g.over === 'lost';
  return p;
}

/** Grandma's advice: the play she'd make, and why, in words. */
export interface Advice {
  text: string;
  iid?: number;
  ch?: Choice;
  /** Birdie: a drive, not a card. */
  drive?: { uid: number; lane: number };
  /** Teo: a lane to sweep, not a card. */
  sweep?: number;
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function advise(f: Fight): Advice {
  const before = preview(f);
  const b = bestPlay(f, 0, 0.1);
  if (!b) {
    const dr = bestDrive(f, 0.8);
    if (dr) return adviseDrive(f, dr, before);
    const sw = bestSweep(f, 0.5);
    if (sw) return adviseSweep(f, sw.lane, before);
    if (before.win) return { text: 'You don’t need anything else. End your turn and finish them.' };
    if (before.lethal) return { text: `Nothing in your hand saves you this turn, ${f.hero === 'jamonte' ? 'baby' : f.hero === 'lorraine' ? 'Lo' : f.hero === 'birdie' ? 'honey' : f.hero === 'teo' ? 'kid' : 'Teddy'}. End it, and hope I’m wrong.` };
    const cost = before.me > 0 ? ` It will cost you ${before.me}.` : '';
    if (!f.r[0].hand.some((h) => canPlay(f, 0, h.iid))) return { text: `${f.r[0].breath === 0 ? 'You’re out of Breath.' : 'Nothing in your hand fits the Breath you have left.'} End your turn.${cost}` };
    return { text: `Nothing in your hand is worth playing right now. End your turn.${cost}` };
  }
  // a drive or a sweep that does more than any card
  const dr = bestDrive(f, 0.8);
  if (dr && dr.gain > b.gain) return adviseDrive(f, dr, before);
  const sw = bestSweep(f, 0.5);
  if (sw && sw.gain > b.gain) return adviseSweep(f, sw.lane, before);
  const c = f.r[0].hand.find((h) => h.iid === b.iid)!;
  const d = card(c.def);
  const g = clone(f);
  play(g, 0, b.iid, b.ch);
  const after = preview(g);

  // where it goes, in her words
  let where = '';
  const laneName = b.ch.lane !== undefined ? f.lanes[b.ch.lane].name : '';
  if (b.ch.uid !== undefined) {
    const t = findUnit(f, b.ch.uid)!;
    where = `on ${t.side === 0 ? 'your' : 'their'} ${card(t.def).name}`;
  } else if (d.kind === 'dead' && b.ch.lane !== undefined) {
    const opp = f.lanes[b.ch.lane].units[1][0];
    const coming = f.plan.find((p) => !p.rite && p.lane === b.ch.lane && p.rank === 0);
    if (b.ch.rank === 1) where = `in the back of ${laneName}`;
    else if (opp) where = `in front of their ${card(opp.def).name}`;
    else if (coming) where = `in ${laneName}, where their next one is coming`;
    else where = `in ${laneName}`;
  } else if (b.ch.lane !== undefined) where = `on ${laneName}`;

  // why: what changes between the table now and the table with it played
  const why: string[] = [];
  const theirs = units(f, 1);
  const goneNow = theirs.filter((u) => !findUnit(g, u.uid)).map((u) => card(u.def).name);
  const takenNow = theirs.filter((u) => findUnit(g, u.uid)?.side === 0).map((u) => card(u.def).name);
  const theirsLater = Object.keys(after.dies)
    .map(Number)
    .filter((uid) => before.dies[uid] === undefined && findUnit(g, uid)?.side === 1)
    .map((uid) => card(findUnit(g, uid)!.def).name);
  const saved = before.me - after.me;
  const extra = after.them - before.them;
  if (after.win && !before.win) why.push('That finishes them.');
  else {
    if (before.lethal && !after.lethal) why.push('Without it, they kill you this turn.');
    if (goneNow.length) why.push(`It puts down their ${list(goneNow)} right now.`);
    if (takenNow.length) why.push(`Their ${list(takenNow)} works for you now.`);
    if (theirsLater.length) why.push(`Your strikes put down their ${list(theirsLater)}.`);
    if (saved > 0) why.push(`It saves you ${saved} Nerve.`);
    if (extra > 0) why.push(`It hits them for ${extra} more.`);
  }
  if (!why.length) why.push(d.text ? `${(c.up && d.upText) || d.text}` : 'It leaves the table better for you.');
  return { text: `${d.name}${where ? `, ${where}` : ''}. ${why.join(' ')}`, iid: b.iid, ch: b.ch };
}

/** What a move (not a card) changes between the table now and the table after it, in words. */
function moveReasons(f: Fight, g: Fight, before: Preview, after: Preview): string[] {
  const why: string[] = [];
  const mine = (p: Preview) => Object.keys(p.dies).map(Number).filter((uid) => findUnit(f, uid)?.side === 0);
  const spared = mine(before).filter((uid) => after.dies[uid] === undefined && findUnit(g, uid));
  const theirsLater = Object.keys(after.dies)
    .map(Number)
    .filter((uid) => before.dies[uid] === undefined && findUnit(g, uid)?.side === 1)
    .map((uid) => card(findUnit(g, uid)!.def).name);
  const goneNow = units(f, 1)
    .filter((x) => !findUnit(g, x.uid))
    .map((x) => card(x.def).name);
  if (after.win && !before.win) return ['That finishes them.'];
  if (before.lethal && !after.lethal) why.push('Without it, they kill you this turn.');
  if (goneNow.length) why.push(`It puts down their ${list(goneNow)} right now.`);
  if (spared.length) why.push(`Your ${list(spared.map((uid) => card(findUnit(f, uid)!.def).name))} doesn’t go down.`);
  if (theirsLater.length) why.push(`Their ${list(theirsLater)} goes down.`);
  const saved = before.me - after.me;
  const extra = after.them - before.them;
  if (saved > 0) why.push(`It saves you ${saved} Nerve.`);
  if (extra > 0) why.push(`It hits them for ${extra} more.`);
  return why;
}

/** Gus's advice when the move is a sweep: which lane, how much heat, what it does. */
function adviseSweep(f: Fight, lane: number, before: Preview): Advice {
  const n = f.lanes[lane].corpses;
  const h0 = f.heat ?? 0;
  const g = clone(f);
  sweep(g, lane);
  const after = preview(g);
  const why: string[] = [];
  const h1 = h0 + n * HEAT_PER_CORPSE;
  if (h1 >= BOILER_BLOWS) why.push('And she blows: three to everything on the table.');
  else if (h0 < BOILER_HOT && h1 >= BOILER_HOT) why.push('That gets her hot, and she scalds their front row at the end of your turn.');
  why.push(...moveReasons(f, g, before, after));
  if (why.length === 0) why.push(`That’s ${n * HEAT_PER_CORPSE} more heat for your cards.`);
  return { text: `Sweep up ${f.lanes[lane].name}: ${n === 1 ? 'one corpse goes' : `${n} corpses go`} in the boiler. ${why.join(' ')}`, sweep: lane };
}

/** Marv's advice when the move is a drive: which one, where to, and what it changes. */
function adviseDrive(f: Fight, dr: { uid: number; lane: number }, before: Preview): Advice {
  const u = findUnit(f, dr.uid)!;
  const mate = f.lanes[dr.lane].units[0][u.rank];
  const g = clone(f);
  drive(g, dr.uid, dr.lane);
  const after = preview(g);
  const why: string[] = [];
  const mine = (p: Preview) => Object.keys(p.dies).map(Number).filter((uid) => findUnit(f, uid)?.side === 0);
  const spared = mine(before).filter((uid) => after.dies[uid] === undefined && findUnit(g, uid));
  const theirsLater = Object.keys(after.dies)
    .map(Number)
    .filter((uid) => before.dies[uid] === undefined && findUnit(g, uid)?.side === 1)
    .map((uid) => card(findUnit(g, uid)!.def).name);
  const goneNow = units(f, 1)
    .filter((x) => !findUnit(g, x.uid))
    .map((x) => card(x.def).name);
  if (after.win && !before.win) why.push('That finishes them.');
  else {
    if (before.lethal && !after.lethal) why.push('Stay where you are and they kill you this turn.');
    if (goneNow.length) why.push(`It puts down their ${list(goneNow)} right now.`);
    if (spared.length) why.push(`Your ${list(spared.map((uid) => card(findUnit(f, uid)!.def).name))} doesn’t go down.`);
    if (theirsLater.length) why.push(`Your strikes put down their ${list(theirsLater)}.`);
    const saved = before.me - after.me;
    const extra = after.them - before.them;
    if (saved > 0) why.push(`It saves you ${saved} Nerve.`);
    if (extra > 0) why.push(`It hits them for ${extra} more.`);
  }
  if (!why.length) why.push('It leaves the table better for you.');
  const swap = mate ? `, trading places with your ${card(mate.def).name}` : '';
  return { text: `Drive your ${card(u.def).name} over to ${f.lanes[dr.lane].name}${swap}. ${why.join(' ')}`, drive: dr };
}
