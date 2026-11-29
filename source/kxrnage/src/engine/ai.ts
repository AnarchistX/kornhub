// How a reader decides. Greedy with a short lookahead: try every card in every legal space or
// target on a copy of the table, end the turn there (strikes and all), and keep the play that
// leaves the table best. The opponent makes its plan a turn early, so you can see its tells;
// the same code plays your side in the balance simulator.
import { card } from '../content/cards';
import { choices, costOf, endTurnOnly, other, play, power, startTurn, strikeTarget, turnBreath, type Choice } from './fight';
import type { Fight, PlanStep, Side } from './types';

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
  return s;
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
export function executePlan(f: Fight) {
  const plan = f.plan;
  f.plan = [];
  for (const step of plan) {
    if (f.over) return;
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
    if (ch) play(f, 1, c.iid, ch);
  }
}

/**
 * What ending your turn right now would do. Their next turn is already decided and on show as
 * tells, so this is arithmetic, not a peek: your strikes land, they play what they showed, their
 * strikes land.
 */
export function forecast(f: Fight): { me: number; them: number; lethal: boolean; win: boolean } {
  const g = clone(f);
  const me = g.r[0].nerve;
  const them = g.r[1].nerve;
  endTurnOnly(g, 0);
  const themAfter = Math.max(0, g.r[1].nerve);
  const win = g.over === 'won';
  if (!g.over) {
    g.turn++;
    startTurn(g, 1);
    executePlan(g);
    if (!g.over) endTurnOnly(g, 1);
  }
  return { me: Math.max(0, me - Math.max(0, g.r[0].nerve)), them: Math.max(0, them - themAfter), lethal: g.over === 'lost', win };
}
