// A night: the map, where you are, what you carry, and every stop's business (fights and their
// rewards, the botánica, the diner, payphones and séances, dawn or death). Plain data, saved after
// every step so a night can be picked up anywhere.
import { ARCANA, card, SHOP_POOL, STARTER } from '../content/cards';
import { event as eventDef, type EventApi } from '../content/events';
import { foe as foeDef } from '../content/foes';
import { allKeepsakes, keepsake } from '../content/keepsakes';
import type { NightDef, NodeKind, Place } from '../content/night1';
import { NIGHTS } from '../content/nights';
import { allTarot } from '../content/tarot';
import { METER_PAY, newFight } from './fight';
import { mix, rng } from './rng';
import type { Fight, Inst } from './types';

export interface MapNode {
  id: string;
  row: number;
  col: number;
  kind: NodeKind;
  place: Place;
  foe?: string;
  event?: string;
  next: string[];
}

export type Phase = 'map' | 'reading' | 'fight' | 'reward' | 'shop' | 'diner' | 'event' | 'pick' | 'dawn' | 'dead';

export interface ShopItem {
  kind: 'card' | 'keepsake' | 'tarot';
  id: string;
  price: number;
  sold?: boolean;
}

export interface Reward {
  cash: number;
  notes: string[];
  raise: Inst[]; // who you can raise
  raised?: string; // what you took
  keepsakes: string[]; // offered by a rival
  tookKeepsake?: string;
}

export interface Run {
  v: 1;
  seed: number;
  night: string;
  hero: string;
  nerve: number;
  maxNerve: number;
  cash: number;
  deck: Inst[];
  iid: number;
  keepsakes: string[];
  nodes: MapNode[];
  at: string | null;
  path: string[];
  phase: Phase;
  fight: Fight | null;
  fightBonus: number;
  reward: Reward | null;
  shop: { items: ShopItem[]; burn: number; burned: boolean } | null;
  event: { id: string; outcome?: string; then?: 'fight' | 'pick' | null; foe?: string; bonus?: number; pickKind?: 'remove' | 'upgrade' } | null;
  pick: { kind: 'remove' | 'upgrade'; from: 'event' | 'diner' | 'shop' } | null;
  seen: string[];
  rc: number;
  notes: string[]; // things that just happened (keepsakes and such), shown on the map
  stats: { fights: number; won: number; raised: number; spent: number; killed: number; startedAt: number };
  /** Ja'Monte's Major Arcana: three are laid out before every fight. */
  tarot?: string[];
  /** The three cards drawn for the coming fight, waiting to be arranged. */
  reading?: { foe: string; bonus: number; cards: string[] } | null;
  /** A scene waiting to be played before the stop (the 3 a.m. call). */
  story?: string | null;
}

const BY_ID: Record<string, NightDef> = Object.fromEntries(NIGHTS.map((n) => [n.id, n]));
export const nightDef = (id: string) => BY_ID[id];

function r01(run: Run): number {
  return rng(mix(run.seed, 'run', run.rc++))();
}
const randInt = (run: Run, a: number, b: number) => a + Math.floor(r01(run) * (b - a + 1));
function shuffled<T>(run: Run, xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r01(run) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------------------------------------------------------------- a new night

export function newRun(seed: number, nightId = 'night1'): Run {
  const n = nightDef(nightId);
  const deck = STARTER[n.hero].map((def, i) => ({ iid: i + 1, def }));
  const run: Run = {
    v: 1,
    seed,
    night: nightId,
    hero: n.hero,
    nerve: n.nerve,
    maxNerve: n.nerve,
    cash: n.cash,
    deck,
    iid: deck.length + 1,
    keepsakes: [],
    nodes: [],
    at: null,
    path: [],
    phase: 'map',
    fight: null,
    fightBonus: 0,
    reward: null,
    shop: null,
    event: null,
    pick: null,
    seen: [],
    rc: 0,
    notes: [],
    stats: { fights: 0, won: 0, raised: 0, spent: 0, killed: 0, startedAt: Date.now() },
    tarot: n.tarot ? n.tarot.slice() : [],
    reading: null,
    story: null,
  };
  run.nodes = makeMap(run, n);
  return run;
}

function makeMap(run: Run, n: NightDef): MapNode[] {
  const nodes: MapNode[] = [];
  const rows: MapNode[][] = [];
  const phones = shuffled(run, n.phones);
  const seances = shuffled(run, n.seances);
  n.rows.forEach((row, r) => {
    const kinds = row.kinds.length > 1 ? shuffled(run, row.kinds) : row.kinds;
    const places = row.places.length > 1 ? shuffled(run, row.places) : row.places;
    const list: MapNode[] = kinds.map((kind, c) => {
      const place = places[c % places.length];
      const node: MapNode = { id: `r${r}c${c}`, row: r, col: c, kind, place, next: [] };
      if (kind === 'fight') node.foe = place.foe ?? n.rows[0].places[0].foe;
      if (kind === 'elite') node.foe = n.elite;
      if (kind === 'boss') node.foe = n.boss;
      if (kind === 'phone') node.event = phones.shift() ?? n.phones[0];
      if (kind === 'seance') node.event = seances.shift() ?? n.seances[0];
      return node;
    });
    rows.push(list);
    nodes.push(...list);
  });
  // join each row to the next: every stop to its nearest neighbours below, nobody left unreachable
  for (let r = 0; r + 1 < rows.length; r++) {
    const a = rows[r];
    const b = rows[r + 1];
    const x = (i: number, len: number) => (i + 0.5) / len;
    for (const node of a) {
      const scored = b.map((m) => ({ m, d: Math.abs(x(m.col, b.length) - x(node.col, a.length)) })).sort((p, q) => p.d - q.d);
      node.next.push(scored[0].m.id);
      if (scored[1] && scored[1].d < 0.45 && r01(run) < 0.6) node.next.push(scored[1].m.id);
    }
    for (const m of b) {
      if (a.some((node) => node.next.includes(m.id))) continue;
      const nearest = a.slice().sort((p, q) => Math.abs(x(p.col, a.length) - x(m.col, b.length)) - Math.abs(x(q.col, a.length) - x(m.col, b.length)))[0];
      nearest.next.push(m.id);
    }
  }
  return nodes;
}

export const nodeById = (run: Run, id: string) => run.nodes.find((n) => n.id === id)!;

/** Where you can go from here. */
export function reachable(run: Run): string[] {
  if (run.phase !== 'map') return [];
  if (!run.at) return run.nodes.filter((n) => n.row === 0).map((n) => n.id);
  return nodeById(run, run.at).next;
}

/** The time at a row of the map, as the clock on the wall would say it. */
export function clockAt(run: Run, row: number): string {
  const n = nightDef(run.night);
  let m = (((n.start + row * n.step) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  m = m % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, '0')} ${h24 < 12 ? 'a.m.' : 'p.m.'}`;
}

// ---------------------------------------------------------------- moving

export function travel(run: Run, id: string) {
  if (!reachable(run).includes(id)) return;
  const node = nodeById(run, id);
  run.at = id;
  run.path.push(id);
  run.notes = [];
  for (const k of run.keepsakes) {
    const note = keepsake(k)?.arrive?.(run);
    if (note) run.notes.push(note);
  }
  const n = nightDef(run.night);
  if (n.interlude && node.row === n.interlude.row) run.story = n.interlude.story;
  switch (node.kind) {
    case 'fight':
    case 'elite':
    case 'boss':
      beginFight(run, node.foe!, 0);
      break;
    case 'shop':
      openShop(run);
      break;
    case 'diner':
      run.phase = 'diner';
      break;
    case 'phone':
    case 'seance':
      run.event = { id: node.event! };
      run.seen.push(node.event!);
      run.phase = 'event';
      break;
  }
}

// ---------------------------------------------------------------- fights

/** A fight is coming: Ja'Monte reads for it first; everyone else goes straight in. */
export function beginFight(run: Run, foe: string, bonus: number) {
  const tarot = run.tarot ?? [];
  if (!tarot.length) return startFight(run, foe, bonus);
  run.reading = { foe, bonus, cards: shuffled(run, tarot).slice(0, 3) };
  run.phase = 'reading';
}

/** The reading is laid out (in this order: past, present, future): the fight starts. */
export function readCards(run: Run, order: string[]) {
  const rd = run.reading;
  if (!rd || run.phase !== 'reading') return;
  const same = order.length === rd.cards.length && rd.cards.every((c) => order.includes(c));
  run.reading = null;
  startFight(run, rd.foe, rd.bonus, same ? order : rd.cards);
}

export function startFight(run: Run, foe: string, bonus: number, spread: string[] = []) {
  const n = nightDef(run.night);
  const { f } = newFight({
    seed: mix(run.seed, 'fight', run.path.length, run.rc++),
    hero: run.hero,
    deck: run.deck,
    nerve: run.nerve,
    maxNerve: run.maxNerve,
    cash: run.cash,
    keepsakes: run.keepsakes,
    foe,
    sight: n.sight,
    spread,
    callers: n.callers,
    evidence: n.evidence,
    meter: n.meter,
    boiler: n.boiler,
  });
  run.fight = f;
  run.fightBonus = bonus;
  run.phase = 'fight';
  run.stats.fights++;
}

/** The fight is over: count the cost, then rewards or the end. */
export function finishFight(run: Run) {
  const f = run.fight;
  if (!f || !f.over) return;
  const fd = foeDef(f.foe);
  run.nerve = Math.max(0, f.r[0].nerve);
  run.cash = Math.max(0, f.cash);
  run.stats.killed += f.killed.length;
  if (f.over === 'lost') {
    run.phase = 'dead';
    return;
  }
  run.stats.won++;
  const notes: string[] = [];
  let cash = fd.cash[1] > 0 ? randInt(run, fd.cash[0], fd.cash[1]) : 0;
  cash += run.fightBonus;
  for (const k of run.keepsakes) {
    const note = keepsake(k)?.afterFight?.(run);
    if (note) notes.push(note);
  }
  // Birdie: what's left on the meter is paid, in whatever the dead had on them
  if (f.meter) {
    cash += f.meter * METER_PAY;
    notes.push(`The meter: $${f.meter * METER_PAY}, in old coins`);
  }
  run.cash += cash;
  // the dead you can raise: one of each kind, at most four to choose from
  const seen = new Set<string>();
  const raise: Inst[] = [];
  for (const k of f.killed) {
    const key = k.def + (k.up ? '+' : '');
    if (seen.has(key)) continue;
    seen.add(key);
    raise.push({ ...k });
  }
  const offered = shuffled(run, raise).slice(0, 4);
  const keepsakes = fd.tier === 'elite' ? shuffled(run, allKeepsakes().filter((k) => !run.keepsakes.includes(k.id)).map((k) => k.id)).slice(0, 2) : [];
  run.reward = { cash, notes, raise: offered, keepsakes };
  run.fight = null;
  run.phase = fd.tier === 'boss' ? 'dawn' : 'reward';
}

export function raiseCard(run: Run, iid: number | null) {
  const rw = run.reward;
  if (!rw || rw.raised !== undefined) return;
  if (iid === null) {
    rw.raised = '';
    return;
  }
  const c = rw.raise.find((x) => x.iid === iid);
  if (!c) return;
  run.deck.push({ iid: run.iid++, def: c.def, up: c.up, raised: true });
  rw.raised = c.def;
  run.stats.raised++;
}

export function takeKeepsake(run: Run, id: string | null) {
  const rw = run.reward;
  if (!rw || rw.tookKeepsake !== undefined) return;
  if (id && rw.keepsakes.includes(id)) {
    run.keepsakes.push(id);
    rw.tookKeepsake = id;
  } else rw.tookKeepsake = '';
}

export function leaveReward(run: Run) {
  run.reward = null;
  run.phase = 'map';
}

// ---------------------------------------------------------------- the botánica

const PRICE: Record<string, [number, number]> = { common: [32, 40], uncommon: [50, 60], rare: [75, 85], arcana: [110, 125] };

/** What a reader's botánica stocks: their own cards, and the shared ones that suit them. */
export function shopPool(hero: string) {
  return SHOP_POOL.filter((d) => (d.who ? d.who === hero : d.suit !== 'pentacles' || hero === 'kaz'));
}

function openShop(run: Run) {
  const items: ShopItem[] = [];
  const pool = (r: string) => shopPool(run.hero).filter((d) => d.rarity === r);
  const pickFrom = (r: string, n: number) => shuffled(run, pool(r)).slice(0, n);
  for (const d of [...pickFrom('common', 3), ...pickFrom('uncommon', 1), ...pickFrom('rare', 1)]) {
    const [a, b] = PRICE[d.rarity];
    items.push({ kind: 'card', id: d.id, price: randInt(run, a, b) });
  }
  const tarot = run.tarot ?? [];
  if (run.hero === 'kaz') {
    if (r01(run) < 0.6) {
      const d = shuffled(run, ARCANA)[0];
      items.push({ kind: 'card', id: d.id, price: randInt(run, ...PRICE.arcana) });
    }
  } else if (tarot.length) {
    // the reader who carries the Major Arcana buys them for his spread, not his deck
    const t = shuffled(
      run,
      allTarot().filter((x) => !tarot.includes(x.id)),
    )[0];
    if (t) items.push({ kind: 'tarot', id: t.id, price: randInt(run, 70, 85) });
  }
  for (const k of shuffled(
    run,
    allKeepsakes().filter((k) => !run.keepsakes.includes(k.id)),
  ).slice(0, 2))
    items.push({ kind: 'keepsake', id: k.id, price: k.price + randInt(run, -5, 10) });
  run.shop = { items, burn: 45, burned: false };
  run.phase = 'shop';
}

export function buy(run: Run, index: number) {
  const it = run.shop?.items[index];
  if (!it || it.sold || run.cash < it.price) return;
  run.cash -= it.price;
  run.stats.spent += it.price;
  it.sold = true;
  if (it.kind === 'card') run.deck.push({ iid: run.iid++, def: it.id });
  else if (it.kind === 'tarot') (run.tarot ??= []).push(it.id);
  else run.keepsakes.push(it.id);
}

/** Pay to burn a card out of your deck (opens the deck to choose). */
export function startBurn(run: Run) {
  const s = run.shop;
  if (!s || s.burned || run.cash < s.burn) return;
  run.pick = { kind: 'remove', from: 'shop' };
  run.phase = 'pick';
}

export function leaveShop(run: Run) {
  run.shop = null;
  run.phase = 'map';
}

// ---------------------------------------------------------------- the diner

export function rest(run: Run) {
  if (run.phase !== 'diner') return;
  const h = Math.max(10, Math.round(run.maxNerve * 0.3));
  run.nerve = Math.min(run.maxNerve, run.nerve + h);
  run.phase = 'map';
}

export function sitWithCard(run: Run) {
  if (run.phase !== 'diner') return;
  run.pick = { kind: 'upgrade', from: 'diner' };
  run.phase = 'pick';
}

// ---------------------------------------------------------------- choosing a card from your deck

export const canUpgrade = (c: Inst) => !c.up && card(c.def).kind !== 'curse' && !!(card(c.def).upText || card(c.def).up);

export function pickCard(run: Run, iid: number | null) {
  const p = run.pick;
  if (!p) return;
  if (iid !== null) {
    const i = run.deck.findIndex((c) => c.iid === iid);
    if (i >= 0) {
      if (p.kind === 'remove') {
        run.deck.splice(i, 1);
        if (p.from === 'shop' && run.shop) {
          run.cash -= run.shop.burn;
          run.stats.spent += run.shop.burn;
          run.shop.burned = true;
        }
      } else if (canUpgrade(run.deck[i])) run.deck[i] = { ...run.deck[i], up: true };
    }
  } else if (p.from === 'diner') {
    // changed your mind: back to the counter
    run.pick = null;
    run.phase = 'diner';
    return;
  }
  run.pick = null;
  run.phase = p.from === 'shop' && run.shop ? 'shop' : 'map';
}

// ---------------------------------------------------------------- payphones and séances

export function choose(run: Run, index: number) {
  const ev = run.event;
  if (!ev || ev.outcome !== undefined) return;
  const def = eventDef(ev.id);
  const ch = def.choices[index];
  if (!ch) return;
  const api: EventApi = {
    rnd: () => r01(run),
    hurt: (n) => (run.nerve = Math.max(1, run.nerve - n)),
    heal: (n) => (run.nerve = Math.min(run.maxNerve, run.nerve + n)),
    cash: (n) => (run.cash = Math.max(0, run.cash + n)),
    money: () => run.cash,
    addCard: (d, up) => run.deck.push({ iid: run.iid++, def: d, up }),
    hasCard: (d) => run.deck.some((c) => c.def === d),
    upgradeCard: (d) => {
      const c = run.deck.find((x) => x.def === d && !x.up);
      if (c) c.up = true;
      return !!c;
    },
    upgradeRandom: () => {
      const options = run.deck.filter(canUpgrade);
      if (!options.length) return null;
      const c = options[Math.floor(r01(run) * options.length)];
      c.up = true;
      return card(c.def).name;
    },
    pick: (kind) => {
      ev.then = 'pick';
      ev.pickKind = kind;
    },
    fight: (foe, bonus = 0) => {
      ev.then = 'fight';
      ev.foe = foe;
      ev.bonus = bonus;
    },
    keepsake: (id) => {
      if (run.keepsakes.includes(id)) return false;
      run.keepsakes.push(id);
      return true;
    },
    hasKeepsake: (id) => run.keepsakes.includes(id),
    tarot: (id) => {
      const t = (run.tarot ??= []);
      if (t.includes(id)) return false;
      t.push(id);
      return true;
    },
    hasTarot: (id) => (run.tarot ?? []).includes(id),
  };
  if (ch.can && !ch.can(api)) return;
  ev.outcome = ch.do(api);
}

/** After reading what happened: on to a fight, a choice from your deck, or back to the map. */
export function leaveEvent(run: Run) {
  const ev = run.event;
  if (!ev || ev.outcome === undefined) return;
  run.event = null;
  if (ev.then === 'fight' && ev.foe) beginFight(run, ev.foe, ev.bonus ?? 0);
  else if (ev.then === 'pick' && ev.pickKind) {
    run.pick = { kind: ev.pickKind, from: 'event' };
    run.phase = 'pick';
  } else run.phase = 'map';
}

export function eventChoiceAvailable(run: Run, index: number): boolean {
  const ev = run.event;
  if (!ev) return false;
  const ch = eventDef(ev.id).choices[index];
  if (!ch?.can) return true;
  return ch.can({ money: () => run.cash, hasCard: (d: string) => run.deck.some((c) => c.def === d) } as EventApi);
}
