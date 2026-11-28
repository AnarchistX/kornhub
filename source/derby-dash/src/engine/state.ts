// The player's season: the save, the race day, betting, official results, loans, records and the
// turn of the season. Everything the screens need goes through here.
import { HORSE_NAMES } from '../content/names';
import { CALENDAR, venueOf } from '../content/venues';
import { buildCard } from './cards';
import { writeCall, type CallLine } from './commentary';
import { buildHistory } from './history';
import { boardAt, estimate, makeTote, payouts, runRace, ticketReturn, type Chances, type Tote } from './odds';
import { mix, pick, rng } from './rng';
import { restDay, settle } from './settle';
import type { BetType, RaceResult, RaceSpec, Ticket } from './types';
import type { RaceRun } from './race';
import { newWorld, rating, type World } from './world';

export const SAVE_KEY = 'kxrnage.derby.save.v1';
export const DAYS = 12;
export const START_BANKROLL = 1000;
export const LOAN = 500;
export const MAX_LOANS = 3;
export const MIN_BET = 2;
export const TABLE_MAX = [200, 200, 300, 300, 500, 500, 600, 800, 1000, 1200, 1500, 2000];

export interface Records {
  biggestPayout: { amount: number; type: BetType; horse: string; race: string; season: number } | null;
  longestWinner: { odds: number; horse: string; race: string; season: number } | null;
  bestDay: { profit: number; season: number; day: number; venue: string } | null;
  winners: number;
  exactas: number;
  trifectas: number;
  tickets: number;
  wagered: number;
  returned: number;
}

export interface SeasonSummary {
  season: number;
  start: number;
  netWorth: number;
  derbyWinner: string;
  horseOfYear: string;
  bestHit: number;
}

export interface DayLedger {
  day: number;
  venue: string;
  wagered: number;
  returned: number;
}

export interface Save {
  v: 1;
  seed: number;
  world: World;
  season: number;
  day: number;
  absDay: number;
  card: RaceSpec[];
  chances: Record<string, Chances>;
  totes: Record<string, Tote>;
  results: Record<string, RaceResult>;
  tickets: Ticket[];
  bankroll: number;
  debt: number;
  loans: number;
  ledger: DayLedger[];
  records: Records;
  hall: SeasonSummary[];
  seasonStartWorth: number;
  bestHitSeason: number;
}

const emptyRecords = (): Records => ({ biggestPayout: null, longestWinner: null, bestDay: null, winners: 0, exactas: 0, trifectas: 0, tickets: 0, wagered: 0, returned: 0 });

export function newSave(seed = Math.floor(Math.random() * 1e9)): Save {
  const world = newWorld(seed);
  buildHistory(world);
  const card = buildCard(world, 1, 0, 0);
  return {
    v: 1,
    seed,
    world,
    season: 1,
    day: 0,
    absDay: 0,
    card,
    chances: {},
    totes: {},
    results: {},
    tickets: [],
    bankroll: START_BANKROLL,
    debt: 0,
    loans: 0,
    ledger: [],
    records: emptyRecords(),
    hall: [],
    seasonStartWorth: START_BANKROLL,
    bestHitSeason: 0,
  };
}

export const netWorth = (s: Save) => s.bankroll - s.debt;
export const tableMax = (s: Save) => TABLE_MAX[Math.min(TABLE_MAX.length - 1, s.day)];
export const venueToday = (s: Save) => venueOf(CALENDAR[s.day % CALENDAR.length]);
export const raceById = (s: Save, id: string) => s.card.find((r) => r.id === id);
export const isOfficial = (s: Save, id: string) => !!s.results[id];
export const nextRace = (s: Save) => s.card.find((r) => !s.results[r.id] && r.entries.length >= 2);
export const dayDone = (s: Save) => s.card.every((r) => !!s.results[r.id] || r.entries.length < 2);
export const ticketsFor = (s: Save, raceId: string) => s.tickets.filter((t) => t.race === raceId);

/** Odds for a race: run the model (or take chances from a worker), open the tote, print the morning line. */
export function openRace(s: Save, raceId: string, ch?: Chances): Tote {
  const spec = raceById(s, raceId)!;
  if (s.totes[raceId]) return s.totes[raceId];
  const chances = ch ?? estimate(s.world, spec);
  const tote = makeTote(s.world, spec, chances);
  spec.entries.forEach((e, i) => (e.ml = tote.ml[i]));
  s.chances[raceId] = chances;
  s.totes[raceId] = tote;
  return tote;
}

/** Live odds on the board, with the player's own win money included. */
export function liveOdds(s: Save, raceId: string, tau: number): number[] {
  const spec = raceById(s, raceId)!;
  const tote = s.totes[raceId];
  if (!tote) return spec.entries.map((e) => e.ml);
  const extra = spec.entries.map((e) => ticketsFor(s, raceId).filter((t) => t.type === 'win' && t.picks[0].includes(e.post)).reduce((a, t) => a + t.base, 0));
  return boardAt(tote, tau, extra).odds;
}

export function placeTicket(s: Save, t: Ticket): string | null {
  if (isOfficial(s, t.race)) return 'This race is official.';
  if (t.combos < 1) return 'Pick your horses first.';
  if (t.base < MIN_BET && t.type !== 'trifecta' && t.type !== 'exacta') return `Minimum bet is $${MIN_BET}.`;
  if (t.cost > tableMax(s)) return `Table limit today is $${tableMax(s)} per ticket.`;
  if (t.cost > s.bankroll) return 'Not enough in your bankroll.';
  s.bankroll = Math.round((s.bankroll - t.cost) * 100) / 100;
  s.tickets.push(t);
  return null;
}

export function cancelTicket(s: Save, id: string): void {
  const t = s.tickets.find((x) => x.id === id);
  if (!t || isOfficial(s, t.race)) return;
  s.bankroll = Math.round((s.bankroll + t.cost) * 100) / 100;
  s.tickets = s.tickets.filter((x) => x.id !== id);
}

export const canBorrow = (s: Save) => s.loans < MAX_LOANS && s.bankroll < MIN_BET && !s.tickets.some((t) => !isOfficial(s, t.race));

export function takeLoan(s: Save): void {
  if (s.loans >= MAX_LOANS) return;
  s.loans++;
  s.debt += LOAN;
  s.bankroll += LOAN;
}

export interface Official {
  run: RaceRun;
  result: RaceResult;
  call: CallLine[];
  returns: { ticket: Ticket; amount: number }[];
}

/** Run the race for real: the result is official the moment it is run (no do-overs). */
export function runOfficial(s: Save, raceId: string): Official {
  const spec = raceById(s, raceId)!;
  const tote = openRace(s, raceId);
  const run = runRace(s.world, spec, spec.seed, { record: true });
  const order = run.runs.map((o) => o.post);
  const mine = ticketsFor(s, raceId);
  const pays = payouts(tote, spec, order, mine);
  const finalOdds = liveOdds(s, raceId, 1);
  const oddsByPost: Record<number, number> = {};
  spec.entries.forEach((e, i) => (oddsByPost[e.post] = finalOdds[i]));
  const names: Record<number, string> = {};
  for (const e of spec.entries) names[e.post] = s.world.horses[e.horse].name;
  const call = writeCall(run, names, spec.seed);
  const finishes = settle(s.world, spec, run, oddsByPost, s.absDay);
  const result: RaceResult = { race: raceId, order: finishes, photo: run.photo, fractions: run.fractions, odds: oddsByPost, payouts: pays };
  s.results[raceId] = result;

  // money
  const returns = mine.map((t) => ({ ticket: t, amount: ticketReturn(t, pays) }));
  let back = 0;
  for (const r of returns) {
    r.ticket.payout = r.amount;
    back += r.amount;
    s.records.tickets++;
    s.records.wagered += r.ticket.cost;
    s.records.returned += r.amount;
    if (r.amount > 0) {
      s.records.winners++;
      if (r.ticket.type === 'exacta') s.records.exactas++;
      if (r.ticket.type === 'trifecta') s.records.trifectas++;
      const winner = names[order[0]];
      if (!s.records.biggestPayout || r.amount > s.records.biggestPayout.amount) s.records.biggestPayout = { amount: r.amount, type: r.ticket.type, horse: winner, race: spec.name, season: s.season };
      if (r.amount > s.bestHitSeason) s.bestHitSeason = r.amount;
      if (r.ticket.type === 'win' && (!s.records.longestWinner || oddsByPost[order[0]] > s.records.longestWinner.odds)) s.records.longestWinner = { odds: oddsByPost[order[0]], horse: winner, race: spec.name, season: s.season };
    }
  }
  // the bailout desk takes a quarter of winnings until the loans are repaid
  if (back > 0 && s.debt > 0) {
    const repay = Math.min(s.debt, Math.round(back * 0.25 * 100) / 100);
    s.debt = Math.round((s.debt - repay) * 100) / 100;
    back -= repay;
  }
  s.bankroll = Math.round((s.bankroll + back) * 100) / 100;
  const led = s.ledger.find((l) => l.day === s.day) ?? (s.ledger.push({ day: s.day, venue: spec.venue, wagered: 0, returned: 0 }), s.ledger[s.ledger.length - 1]);
  led.wagered += mine.reduce((a, t) => a + t.cost, 0);
  led.returned += returns.reduce((a, r) => a + r.amount, 0);
  return { run, result, call, returns };
}

export interface DayEnd {
  wagered: number;
  returned: number;
  seasonOver: boolean;
  summary?: SeasonSummary;
}

/** Close the race day and move to the next (or turn the season after Derby Day). */
export function advanceDay(s: Save): DayEnd {
  const led = s.ledger.find((l) => l.day === s.day) ?? { day: s.day, venue: s.card[0]?.venue ?? '', wagered: 0, returned: 0 };
  const profit = led.returned - led.wagered;
  if (led.wagered > 0 && (!s.records.bestDay || profit > s.records.bestDay.profit)) s.records.bestDay = { profit, season: s.season, day: s.day, venue: venueOf(led.venue).name };
  s.tickets = s.tickets.filter((t) => !isOfficial(s, t.race));
  const out: DayEnd = { wagered: led.wagered, returned: led.returned, seasonOver: false };
  if (s.day + 1 >= DAYS) {
    out.seasonOver = true;
    out.summary = endSeason(s);
  } else {
    s.day++;
    s.absDay++;
    restDay(s.world);
  }
  s.card = buildCard(s.world, s.season, s.day, s.absDay);
  s.chances = {};
  s.totes = {};
  s.results = {};
  return out;
}

const WORDS_A = ['Silver', 'Golden', 'Midnight', 'Copper', 'Velvet', 'Lucky', 'Quiet', 'Royal', 'Rapid', 'Second', 'Smoky', 'Crimson', 'Blue', 'Paper', 'Iron', 'Wild', 'Sunday', 'Northern', 'Harbor', 'Ridge'];
const WORDS_B = ['Ledger', 'Lantern', 'Rumor', 'Promise', 'Echo', 'Gambit', 'Harbor', 'Comet', 'Verse', 'Signal', 'Spark', 'Dancer', 'Ticket', 'Anthem', 'Voyage', 'Ember', 'Charm', 'Wager', 'Rally', 'Crown'];

function freshName(s: Save, r: () => number): string {
  const taken = new Set(Object.values(s.world.horses).map((h) => h.name));
  const list = HORSE_NAMES.filter((n) => !taken.has(n));
  if (list.length) return pick(r, list);
  for (let i = 0; i < 400; i++) {
    const n = `${pick(r, WORDS_A)} ${pick(r, WORDS_B)}`;
    if (!taken.has(n) && n.length <= 18) return n;
  }
  return `Runner ${Object.keys(s.world.horses).length + 1}`;
}

/** The season turns: the hall of fame, horses age, some retire, a new crop of three-year-olds. */
function endSeason(s: Save): SeasonSummary {
  const horses = Object.values(s.world.horses).filter((h) => !h.retired);
  const derby = horses.flatMap((h) => h.history.filter((p) => p.season === s.season && p.race === 'The Crown Derby' && p.finish === 1).map(() => h.name))[0] ?? '—';
  const hoty = [...horses].sort((a, b) => b.history.filter((p) => p.season === s.season).reduce((x, p) => x + (p.finish === 1 ? (p.cls === 'g1' ? 5 : p.cls === 'g2' ? 3 : 1) : 0), 0) - a.history.filter((p) => p.season === s.season).reduce((x, p) => x + (p.finish === 1 ? (p.cls === 'g1' ? 5 : p.cls === 'g2' ? 3 : 1) : 0), 0))[0]?.name ?? '—';
  const summary: SeasonSummary = { season: s.season, start: s.seasonStartWorth, netWorth: netWorth(s), derbyWinner: derby, horseOfYear: hoty, bestHit: s.bestHitSeason };
  s.hall.push(summary);

  // the new season
  const r = rng(mix(s.seed, 'season', s.season));
  const fresh = newWorld(mix(s.seed, 'crop', s.season));
  for (const h of horses) {
    h.age++;
    h.points = 0;
    if (h.age >= 8 || (h.age >= 6 && r() < 0.25)) h.retired = true;
  }
  // new three-year-olds: generated horses from a fresh world, renamed to stay unique
  const crop = Object.values(fresh.horses).filter((h) => h.age === 3 && !h.look.star);
  for (const h of crop) {
    h.name = freshName(s, r);
    h.id = h.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    h.debut = s.season + 1;
    h.history = [];
    s.world.horses[h.id] = h;
  }
  s.season++;
  s.world.season = s.season;
  s.day = 0;
  s.absDay++;
  s.ledger = [];
  s.loans = 0;
  s.seasonStartWorth = netWorth(s);
  s.bestHitSeason = 0;
  void rating;
  return summary;
}

// ---------------------------------------------------------------- persistence

export function load(): Save | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Save;
    return s && s.v === 1 && s.world ? s : null;
  } catch {
    return null;
  }
}

export function store(s: Save): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    /* storage full or private mode: the game carries on */
  }
}
