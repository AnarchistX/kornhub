// The table. You play from your hand onto the near side; the opponent's tells glow on the far
// side; everything the rules do comes back as a log of events that plays here as animation.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { card } from '../content/cards';
import { foe as foeDef } from '../content/foes';
import { keepsake } from '../content/keepsakes';
import { BOILER_BLOWS, BOILER_HOT, HEAT_PER_CORPSE, canDrive, canInterrogate, canPlay, canSweep, choices, costOf, drive, driveTargets, endTurn, EVIDENCE_MAX, findUnit, hangUp, interrogate, INTERROGATE_COST, isRevealed, linePrice, METER_MAX, METER_PAY, pickUp, play, sweep, units, view, type Choice } from '../engine/fight';
import { caller } from '../content/callers';
import { POSITIONS, tarot } from '../content/tarot';
import { TarotArt } from './TarotFace';
import { createPortal } from 'react-dom';
import type { Fight as FightState, FightEvent, Inst, Side, UnitView, View } from '../engine/types';
import { finishFight, nodeById, type Run } from '../engine/run';
import { themeFor, type Theme } from '../art/city';
import { advise, bestDrive, bestPlay, bestSweep, preview, type Advice } from '../engine/ai';
import { TIPS, type Tip } from '../content/tips';
import type { LessonStep } from '../content/lesson';
import { CardFace, Engraving, KW_TEXT } from './CardFace';
import { CardRead } from './CardRead';
import { CallerFace } from './CallerFace';
import { City } from './City';
import { ALL_TIPS, Coach, elderOf, verbed, type Note } from './Coach';
import { sfx } from '../audio/sfx';
import { clockAt } from '../engine/run';

const DUR: Partial<Record<FightEvent['t'], number>> = {
  heat: 260,
  sweep: 420,
  blow: 1300,
  scald: 560,
  meter: 300,
  drive: 400,
  interrogate: 520,
  evidence: 420,
  call: 600,
  spread: 1100,
  turn: 650,
  draw: 140,
  play: 420,
  strike: 330,
  damage: 170,
  heal: 160,
  buff: 180,
  nerve: 260,
  death: 430,
  rise: 420,
  corpse: 90,
  step: 200,
  cash: 120,
  control: 420,
  mark: 220,
  drown: 220,
  reveal: 260,
  say: 1100,
  end: 700,
  leave: 300,
};

/** A card under the mouse on a desktop, shown big beside where it is. */
interface Hover {
  def: string;
  up?: boolean;
  raised?: boolean;
  power?: number;
  hold?: number;
  maxHold?: number;
  drowned?: boolean;
  marked?: boolean;
  from: 'hand' | 'table';
  x: number; // the card's centre and top, on screen
  y: number;
  w: number;
}

const canHover = () => typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches;

interface Anim {
  striking?: number;
  hit?: number | 'r0' | 'r1';
  dying?: number;
  entering?: number;
  rising?: number;
  stepping?: number;
  float?: { key: number; at: number | 'r0' | 'r1'; text: string; kind: 'dmg' | 'heal' | 'cash' | 'buff' };
  banner?: string;
  say?: string;
  shown?: string; // the card the opponent just played, held up for a moment
  evid?: number; // Evidence just gained or lost, for the counter to flash
  meter?: number; // clicks just gained or spent
  drove?: { uid: number; dir: -1 | 1; swap?: number }; // a unit sliding in from the lane beside
  heat?: number; // heat just gained or lost
  blow?: boolean; // the boiler blowing: the whole table shakes
  swept?: number; // the lane just swept
}

export function Fight({
  run,
  onChange,
  fast,
  seen,
  onSeen,
  lesson,
  onLessonDone,
  onSkipLesson,
  theme,
}: {
  run: Run;
  onChange: () => void;
  fast: boolean;
  seen: string[];
  onSeen: (id: string) => void;
  /** Grandma's lesson: her steps instead of her notes, and somewhere to go when it's over. */
  lesson?: LessonStep[];
  onLessonDone?: (won: boolean) => void;
  onSkipLesson?: () => void;
  theme?: Theme;
}) {
  const f = run.fight!;
  const fd = foeDef(f.foe);
  const node = run.at ? nodeById(run, run.at) : null;
  const [shown, setShown] = useState<View>(() => view(f));
  // a fresh fight opens on a title card for whatever's waiting; a resumed one doesn't
  const [splash, setSplash] = useState(() => f.turn === 0 && f.riteCount === 0 && units(f, 0).length === 0);
  const [hover, setHover] = useState<Hover | null>(null);
  const [voice, setVoice] = useState<{ key: number; text: string } | null>(null);
  const voiceUp = !!voice;
  const [anim, setAnim] = useState<Anim>({});
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [zoom, setZoom] = useState<{ def: string; up?: boolean; raised?: boolean; power?: number; hold?: number; maxHold?: number; uid?: number; side?: Side } | null>(null);
  const closeZoom = useCallback(() => setZoom(null), []);
  const queue = useRef<FightEvent[]>([]);
  const running = useRef(false);
  const floatKey = useRef(1);
  const [ended, setEnded] = useState<'won' | 'lost' | null>(f.over);
  const [log, setLog] = useState<{ key: number; text: string }[]>([]);
  const logKey = useRef(1);

  const speed = fast ? 0.5 : 1;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms * speed));

  /** A line for the log (wide screens), in plain words. */
  const describe = (e: FightEvent, before: View): string | null => {
    const nameOf = (uid: number) => {
      for (const v of [before, e.view])
        for (const l of v?.lanes ?? [])
          for (const s of l.units)
            for (const u of s) if (u && u.uid === uid) return card(u.def).name;
      return 'Something';
    };
    switch (e.t) {
      case 'turn':
        return e.side === 0 ? '— Your turn —' : `— ${fd.name} —`;
      case 'play':
        return e.iid < 0 ? `${card(e.def).name} gets up.` : e.side === 0 ? `You play ${card(e.def).name}.` : `They play ${card(e.def).name}.`;
      case 'death':
        return `${card(e.def).name} goes down${e.side === 0 ? ' (yours)' : ''}.`;
      case 'nerve':
        return e.n < 0 ? (e.side === 0 ? `You take ${-e.n}.` : `They take ${-e.n}.`) : `${e.side === 0 ? 'You' : 'They'} steady: +${e.n}.`;
      case 'control':
        return `${nameOf(e.uid)} changes sides.`;
      case 'rise':
        return `${nameOf(e.uid)} gets back up.`;
      case 'say':
        return e.text;
      case 'spread':
        return e.text;
      case 'evidence':
        return `${e.n > 0 ? '+' : '−'}${Math.abs(e.n)} Evidence.`;
      case 'interrogate':
        return `You lean on ${nameOf(e.uid)}.`;
      case 'meter':
        return e.n > 0 ? null : `−${-e.n} off the meter.`;
      case 'sweep':
        return `You sweep up ${e.n === 1 ? 'a corpse' : `${e.n} corpses`} from ${f.lanes[e.lane].name}: into the boiler.`;
      case 'blow':
        return 'The boiler blows.';
      case 'scald':
        return 'The pipes scald their front row.';
      case 'drive':
        return `You drive ${nameOf(e.uid)} over to ${f.lanes[e.lane].name}${e.swap !== undefined ? `, and ${nameOf(e.swap)} the other way` : ''}.`;
      case 'call': {
        const k = caller(e.caller);
        if (e.what === 'ring') return `The phone rings: ${k.name}.`;
        if (e.what === 'up') return `You pick up. ${k.name}: “${k.says}”`;
        if (e.what === 'tick') return `${k.name}, on the line: ${k.gift}${e.nerve ? ` −${e.nerve} Nerve.` : ''}${e.cash ? ` +$${e.cash}.` : ''}`;
        if (e.what === 'down') return `You hang up on ${k.name}.`;
        return `Missed call: ${k.name}.`;
      }
      case 'cash':
        return Math.abs(e.n) >= 3 ? `${e.n > 0 ? '+' : '−'}$${Math.abs(e.n)}.` : null;
      case 'end':
        return e.result === 'won' ? 'They stay down.' : 'You don’t get up.';
      default:
        return null;
    }
  };

  const pump = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    let last = view(f);
    while (queue.current.length) {
      const e = queue.current.shift()!;
      const d = DUR[e.t] ?? 0;
      const line = describe(e, last);
      if (line) setLog((l) => [...l.slice(-7), { key: logKey.current++, text: line }]);
      if (e.view) last = e.view;
      switch (e.t) {
        case 'strike':
          sfx('strike');
          setAnim({ striking: e.uid, hit: e.to ?? (e.side === 0 ? 'r1' : 'r0') });
          await wait(d);
          setShown(e.view!);
          setAnim({});
          break;
        case 'death':
          sfx('death');
          setAnim({ dying: e.uid });
          await wait(d);
          setShown(e.view!);
          setAnim({});
          break;
        case 'leave':
          setAnim({ dying: e.uid });
          await wait(d);
          setShown(e.view!);
          setAnim({});
          break;
        case 'damage':
          setShown(e.view!);
          if (e.n > 0) setAnim({ hit: e.uid, float: { key: floatKey.current++, at: e.uid, text: `−${e.n}`, kind: 'dmg' } });
          await wait(d);
          break;
        case 'heal':
          setShown(e.view!);
          setAnim({ float: { key: floatKey.current++, at: e.uid, text: `+${e.n}`, kind: 'heal' } });
          await wait(d);
          break;
        case 'buff':
          setShown(e.view!);
          setAnim({ float: { key: floatKey.current++, at: e.uid, text: `${e.power ? `+${e.power}` : ''}${e.power && e.hold ? '/' : ''}${e.hold ? `+${e.hold}` : ''}`, kind: 'buff' } });
          await wait(d);
          break;
        case 'nerve':
          setShown(e.view!);
          if (e.n < 0) sfx(e.side === 0 ? 'hurt' : 'hit');
          setAnim({ hit: e.side === 0 ? 'r0' : 'r1', float: { key: floatKey.current++, at: e.side === 0 ? 'r0' : 'r1', text: e.n < 0 ? `−${-e.n}` : `+${e.n}`, kind: e.n < 0 ? 'dmg' : 'heal' } });
          await wait(d);
          break;
        case 'play': {
          setShown(e.view!);
          sfx(card(e.def).kind === 'rite' ? 'rite' : 'place');
          if (e.side === 1 && card(e.def).kind === 'rite') {
            setAnim({ shown: e.def });
            await wait(1100);
          } else setAnim({ entering: e.uid });
          await wait(d);
          break;
        }
        case 'rise':
          setShown(e.view!);
          setAnim({ rising: e.uid });
          await wait(d);
          break;
        case 'step':
          setShown(e.view!);
          setAnim({ stepping: e.uid });
          await wait(d);
          break;
        case 'turn':
          setShown(e.view!);
          setAnim({ banner: e.side === 0 ? 'Your turn' : `${fd.name}` });
          sfx('turn');
          await wait(d);
          break;
        case 'cash':
          setShown(e.view!);
          if (e.n !== 0) sfx('cash');
          await wait(d);
          break;
        case 'say':
          setShown(e.view!);
          setAnim({ say: e.text });
          await wait(d);
          break;
        case 'spread':
          setShown(e.view!);
          sfx('rite');
          setAnim({ say: e.text });
          await wait(d);
          break;
        case 'interrogate':
          setShown(e.view!);
          sfx('whisper');
          setAnim({ hit: e.uid });
          await wait(d);
          break;
        case 'evidence':
          setShown(e.view!);
          sfx(e.n > 0 ? 'note' : 'hit');
          setAnim({ evid: e.n });
          await wait(d);
          break;
        case 'meter':
          setShown(e.view!);
          sfx(e.n > 0 ? 'meter' : 'cash');
          setAnim({ meter: e.n });
          await wait(d);
          break;
        case 'heat':
          setShown(e.view!);
          if (e.n > 0) sfx('stoke');
          setAnim({ heat: e.n });
          await wait(d);
          break;
        case 'sweep':
          setShown(e.view!);
          sfx('sweep');
          setAnim({ swept: e.lane });
          await wait(d);
          break;
        case 'blow':
          setShown(e.view!);
          sfx('blow');
          setAnim({ blow: true, banner: 'The boiler blows' });
          await wait(d);
          break;
        case 'scald':
          setShown(e.view!);
          sfx('scald');
          setAnim({ say: 'The pipes scald their front row.' });
          await wait(d);
          break;
        case 'drive':
          setShown(e.view!);
          sfx('drive');
          setAnim({ drove: { uid: e.uid, dir: e.lane > e.from ? 1 : -1, swap: e.swap } });
          await wait(d);
          break;
        case 'call': {
          setShown(e.view!);
          const k = caller(e.caller);
          if (e.what === 'ring') {
            sfx('ring');
            setAnim({ say: `The phone is ringing: ${k.name}.` });
            await wait(d + 300);
          } else if (e.what === 'up') {
            sfx('tap');
            setAnim({ say: `${k.name}: “${k.says}”` });
            await wait(d + 700);
          } else if (e.what === 'down') {
            sfx('hangup');
            await wait(150);
          } else if (e.what === 'tick') await wait(150);
          break;
        }
        case 'end':
          setShown(e.view!);
          sfx(e.result === 'won' ? 'win' : 'lose');
          await wait(d);
          break;
        default:
          setShown(e.view!);
          if (d) await wait(d);
      }
    }
    setAnim({});
    setShown(view(f));
    running.current = false;
    setBusy(false);
    if (f.over) setEnded(f.over);
  }, [f, fd.name, speed]); // eslint-disable-line react-hooks/exhaustive-deps

  const push = (events: FightEvent[]) => {
    queue.current.push(...events);
    onChange();
    void pump();
  };

  // what the selected card can be played on
  const options: Choice[] = useMemo(() => (sel !== null && !busy && !f.over ? choices(f, 0, sel) : []), [sel, busy, f, shown]); // eslint-disable-line react-hooks/exhaustive-deps
  const selDef = sel !== null ? f.r[0].hand.find((h) => h.iid === sel) : undefined;

  // ------------------------------------------------------------ Grandma: her lesson, her notes, her advice
  const startCash = useRef(f.cash);
  const [done, setDone] = useState<string[]>([]);
  const has = (id: string) => seen.includes(id) || done.includes(id);
  const noteTurn = useRef(-1); // the turn her last "as it comes up" note was read
  const markSeen = (id: string) => {
    setDone((d) => [...d, id]);
    onSeen(id);
    if (!['intro', 'table', 'place', 'end', 'tells'].includes(id)) noteTurn.current = f.r[0].turns;
  };
  const [lessonAt, setLessonAt] = useState(0);
  const inLesson = !!lesson && lessonAt < lesson.length;
  const step = lesson && inLesson && lesson[lessonAt].turn <= f.r[0].turns ? lesson[lessonAt] : null;

  // everything ending the turn now would do, blow by blow (their plan is public, so this is arithmetic)
  const pv = useMemo(() => (!busy && !f.over && f.side === 0 ? preview(f) : null), [busy, f, shown]); // eslint-disable-line react-hooks/exhaustive-deps
  const canPlaceDead = f.r[0].hand.some((h) => card(h.def).kind === 'dead' && canPlay(f, 0, h.iid) && choices(f, 0, h.iid).some((o) => o.rank === 0 && o.uid === undefined));
  const pending: Note | null = (() => {
    if (busy || splash || ended || f.over || f.side !== 0) return null;
    if (lesson) {
      if (!step) return null;
      const d = step.do;
      const doText = !d ? undefined : 'end' in d ? 'Press End turn.' : 'ask' in d ? 'Press Ask Grandma.' : d.on ? `Tap ${card(d.play).name}, then tap their ${card(d.on).name}.` : `Tap ${card(d.play).name}, then tap the lit space.`;
      return { id: step.id, text: step.text, mode: d ? 'do' : 'read', focus: step.focus, anatomy: step.anatomy, doText };
    }
    const t = ((): Tip | null => {
      if (f.hero === 'teo') {
        if (!has('boiler')) return TIPS.boiler;
        if (!has('sweep') && canSweep(f)) return TIPS.sweep;
        if (!has('harvest') && f.foe === 'ceres') return TIPS.harvest;
        if (!has('heat') && has('sweep') && f.r[0].hand.some((h) => (card(h.def).heat ?? 0) > 0)) return TIPS.heat;
        if (!has('redline') && (f.heat ?? 0) >= BOILER_BLOWS - 2) return TIPS.redline;
        if (!has('rite') && f.r[0].hand.some((h) => card(h.def).kind === 'rite' && canPlay(f, 0, h.iid))) return TIPS.rite;
        return null;
      }
      if (f.hero === 'birdie') {
        if (!has('meter')) return TIPS.meter;
        if (!has('drive') && canDrive(f)) return TIPS.drive;
        if (!has('flood') && f.foe === 'south-water') return TIPS.flood;
        if (!has('fare') && has('drive') && f.r[0].hand.some((h) => (card(h.def).fare ?? 0) > 0)) return TIPS.fare;
        if (!has('rite') && f.r[0].hand.some((h) => card(h.def).kind === 'rite' && canPlay(f, 0, h.iid))) return TIPS.rite;
        if (!has('corpse') && f.lanes.some((l) => l.corpses > 0)) return TIPS.corpse;
        return null;
      }
      if (f.hero === 'lorraine') {
        if (!has('evidence')) return TIPS.evidence;
        if (!has('interrogate') && canInterrogate(f)) return TIPS.interrogate;
        if (!has('collection') && f.foe === 'collector') return TIPS.collection;
        if (!has('warrant') && has('interrogate') && f.r[0].hand.some((h) => (card(h.def).evidence ?? 0) > 0)) return TIPS.warrant;
        if (!has('rite') && f.r[0].hand.some((h) => card(h.def).kind === 'rite' && canPlay(f, 0, h.iid))) return TIPS.rite;
        if (!has('corpse') && f.lanes.some((l) => l.corpses > 0)) return TIPS.corpse;
        return null;
      }
      if (f.hero === 'jamonte') {
        if (!has('sight') && f.plan.some((p) => !p.rite)) return TIPS.sight;
        if (!has('call') && f.call?.ringing) return TIPS.call;
        if (!has('chute') && f.foe === 'castle') return TIPS.chute;
        if (!has('rite') && f.r[0].hand.some((h) => card(h.def).kind === 'rite' && canPlay(f, 0, h.iid))) return TIPS.rite;
        if (!has('corpse') && f.lanes.some((l) => l.corpses > 0)) return TIPS.corpse;
        return null;
      }
      if (!has('intro')) return TIPS.intro;
      if (!has('table')) return TIPS.table;
      if (!has('place') && canPlaceDead) return TIPS.place;
      if (!has('end') && (has('place') || !canPlaceDead)) return TIPS.end;
      if (!has('tells') && f.r[0].turns >= 2 && f.plan.some((p) => !p.rite)) return TIPS.tells;
      if (f.r[0].turns <= noteTurn.current) return null;
      if (!has('threat') && has('end') && pv && pv.me > 0) return TIPS.threat;
      if (!has('rite') && f.r[0].hand.some((h) => card(h.def).kind === 'rite' && canPlay(f, 0, h.iid))) return TIPS.rite;
      if (!has('corpse') && f.lanes.some((l) => l.corpses > 0)) return TIPS.corpse;
      if (!has('raise') && f.killed.length > 0) return TIPS.raise;
      if (!has('cash') && f.cash !== startCash.current) return TIPS.cash;
      if (!has('restless') && f.lanes.some((l) => l.units.some((s) => s.some((u) => u?.risen)))) return TIPS.restless;
      if (!has('nerve') && f.r[0].nerve < f.r[0].maxNerve * 0.5) return TIPS.nerve;
      return null;
    })();
    if (!t) return null;
    const doText = t.id === 'place' ? 'Tap one of your dead, then tap a lit front space.' : t.id === 'end' ? 'Press End turn.' : undefined;
    return { id: t.id, text: t.text, mode: t.mode, focus: t.focus ? ([] as string[]).concat(t.focus) : undefined, doText };
  })();
  // while one of the dead is talking, her note waits (and so does the table)
  const note = voiceUp ? null : pending;
  // what the note allows: nothing until it's read, one particular play, the end of the turn, or asking her
  type Gate = { read: true } | { play: { def?: string; kind?: string; lane?: number; rank?: number; on?: string } } | { end: true } | { ask: true } | null;
  const gate: Gate = (() => {
    if (!pending) return null;
    if (voiceUp || pending.mode === 'read') return { read: true };
    if (lesson && step?.do) {
      const d = step.do;
      if ('play' in d) return { play: { def: d.play, lane: d.lane, rank: d.rank, on: d.on } };
      return d;
    }
    if (pending.id === 'place') return { play: { kind: 'dead', rank: 0 } };
    if (pending.id === 'end') return { end: true };
    return null;
  })();
  const blocked = !!gate && 'read' in gate;
  const gp = gate && 'play' in gate ? gate.play : null;
  const cardOk = (c: Inst) => !gate || (!!gp && (!gp.def || c.def === gp.def) && (!gp.kind || card(c.def).kind === gp.kind));
  const choiceOk = (ch: Choice) => !gp || ((gp.lane === undefined || ch.lane === gp.lane) && (gp.rank === undefined || ch.rank === gp.rank) && (!gp.on || (ch.uid !== undefined && findUnit(f, ch.uid)?.def === gp.on)));
  const endOk = !gate || 'end' in gate;
  const askOk = !gate || 'ask' in gate;
  const advance = () => {
    if (!pending) return;
    if (lesson) setLessonAt((i) => i + 1);
    else markSeen(pending.id);
  };
  const skipNotes = () => {
    setDone(ALL_TIPS);
    for (const id of ALL_TIPS) if (!seen.includes(id)) onSeen(id);
  };

  // ------------------------------------------------------------ playing, taking it back, asking
  const history = useRef<string[]>([]); // the table before each play this turn
  const [hint, setHint] = useState<Advice | null>(null);
  useEffect(() => setHint(null), [shown, busy]);

  const playIt = (iid: number, ch: Choice) => {
    if (!choiceOk(ch)) return;
    const before = JSON.stringify(f);
    const events = play(f, 0, iid, ch);
    if (!events.length) return;
    history.current.push(before);
    setSel(null);
    setHint(null);
    if (gp) advance();
    push(events);
  };
  const tryPlay = (ch: Choice) => {
    if (sel !== null) playIt(sel, ch);
  };

  const canUndo = !busy && !f.over && !inLesson && !gate && history.current.length > 0;
  const undo = () => {
    if (!canUndo) return;
    const prev = JSON.parse(history.current.pop()!) as FightState;
    run.fight = prev;
    setSel(null);
    setHint(null);
    setShown(view(prev));
    sfx('page');
    onChange();
  };

  // Ja'Monte's phone: pick up a ringing line, hang up on whoever's on it
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [readingOpen, setReadingOpen] = useState(false);
  const elder = elderOf(f.hero);
  // Lorraine: once a turn, for a Breath, lean on one of theirs
  const [asking, setAsking] = useState(false);
  const canQuestion = !busy && !splash && !blocked && f.evidence !== undefined && canInterrogate(f);
  const question = (uid: number) => {
    if (!canQuestion) return;
    const before = JSON.stringify(f);
    const events = interrogate(f, uid);
    setAsking(false);
    setZoom(null);
    if (!events.length) return;
    history.current.push(before);
    setSel(null);
    setHint(null);
    push(events);
  };
  useEffect(() => {
    if (!canQuestion) setAsking(false);
  }, [canQuestion]);
  // Teo: once a turn (more with some cards), a lane's corpses go in the boiler
  const [sweeping, setSweeping] = useState(false);
  const canSweepNow = !busy && !splash && !blocked && f.heat !== undefined && canSweep(f);
  const doSweep = (lane: number) => {
    if (!canSweepNow) return;
    const before = JSON.stringify(f);
    const events = sweep(f, lane);
    setSweeping(false);
    if (!events.length) return;
    history.current.push(before);
    setSel(null);
    setHint(null);
    push(events);
  };
  useEffect(() => {
    if (!canSweepNow) setSweeping(false);
  }, [canSweepNow]);
  // Birdie: once a turn (more with some cards), one of hers into the lane beside it
  const [driving, setDriving] = useState(false);
  const [driver, setDriver] = useState<number | null>(null);
  const canDriveNow = !busy && !splash && !blocked && f.meter !== undefined && canDrive(f);
  const driverUnit = driver !== null ? findUnit(f, driver) : null;
  const driveTo = driver !== null ? driveTargets(f, driver) : [];
  const doDrive = (uid: number, lane: number) => {
    if (!canDriveNow) return;
    const before = JSON.stringify(f);
    const events = drive(f, uid, lane);
    setDriving(false);
    setDriver(null);
    setZoom(null);
    if (!events.length) return;
    history.current.push(before);
    setSel(null);
    setHint(null);
    push(events);
  };
  const toggleDrive = () => {
    setSel(null);
    setHint(null);
    setDriver(null);
    setSweeping(false);
    setDriving((d) => !d);
  };
  const toggleSweep = () => {
    setSel(null);
    setHint(null);
    setDriving(false);
    setSweeping((s) => !s);
  };
  useEffect(() => {
    if (!canDriveNow) {
      setDriving(false);
      setDriver(null);
    }
  }, [canDriveNow]);
  const canPhone = !busy && !f.over && !splash && !blocked && f.side === 0 && !!(f.call?.ringing || f.call?.on);
  const lineAct = (fn: typeof pickUp) => {
    const before = JSON.stringify(f);
    const events = fn(f);
    setPhoneOpen(false);
    if (!events.length) return;
    history.current.push(before);
    setSel(null);
    setHint(null);
    push(events);
  };
  useEffect(() => {
    if (!canPhone) setPhoneOpen(false);
  }, [canPhone]);

  const canAsk = !busy && !f.over && !splash && askOk;
  const ask = () => {
    if (!canAsk) return;
    if (gate && 'ask' in gate) advance();
    setSel(null);
    sfx('note');
    setHint(advise(f));
  };

  const onHand = (c: Inst) => {
    if (busy || f.over || blocked || !cardOk(c)) return;
    sfx('tap');
    setDriving(false);
    setDriver(null);
    setSweeping(false);
    if (sel === c.iid) {
      // a rite with nothing to aim at plays on a second tap
      const opts = choices(f, 0, c.iid);
      if (opts.length === 1 && opts[0].uid === undefined && opts[0].lane === undefined) tryPlay(opts[0]);
      else setSel(null);
      return;
    }
    setHint(null);
    setSel(c.iid);
  };

  // The card you pick up rises out of the hand. On a phone or tablet it also grows, as far as the
  // room above the hand allows (most of your back row stays in sight), so its words can be read
  // while you choose where it goes. A desktop has the hover card for that. Either way it's nudged
  // in from the edges of the screen.
  const [lift, setLift] = useState<{ iid: number; shift: number; zoom: number; dy: number } | null>(null);
  useLayoutEffect(() => {
    if (sel === null) return setLift(null);
    const place = () => {
      const el = document.querySelector<HTMLElement>(`.hand-card[data-iid="${sel}"]`);
      const face = el?.querySelector<HTMLElement>('.kcard');
      const hand = el?.parentElement;
      if (!el || !face || !hand) return;
      // where the card sits with no transform on it (the hand's own tilt is still easing off)
      const hr = hand.getBoundingClientRect();
      const left = hr.left + el.offsetLeft - (el.offsetParent === hand ? 0 : hand.offsetLeft);
      const cx = left + el.offsetWidth / 2;
      const bottom = hr.bottom - (parseFloat(getComputedStyle(hand).paddingBottom) || 0);
      const w = face.offsetWidth;
      const h = face.offsetHeight;
      let zoom = 1.16;
      if (!canHover()) {
        const backs = [...document.querySelectorAll('.space.s0.back')].map((s) => s.getBoundingClientRect()).filter((b) => b.height > 0);
        const ceiling = backs.length ? Math.max(...backs.map((b) => b.top + b.height * 0.6)) : bottom - h * 1.16;
        const enough = Math.min(2, 200 / w); // about 200px across reads comfortably
        zoom = Math.max(1.16, Math.min(enough, (bottom - 4 - ceiling) / h, (innerWidth - 16) / w));
      }
      const dy = -Math.max(0.16 * h, 4 + (h * (zoom - 1)) / 2);
      const half = (w * zoom) / 2;
      const shift = Math.max(8 + half - cx, Math.min(0, innerWidth - 8 - half - cx));
      setLift({ iid: sel, shift, zoom, dy });
    };
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [sel]);

  const onSpace = (lane: number, _side: Side, rank: 0 | 1, u: UnitView | null) => {
    if (busy || blocked) return;
    if (asking) {
      if (u && u.side === 1) return question(u.uid);
      return setAsking(false);
    }
    if (sweeping) return setSweeping(false);
    if (driving) {
      if (driver !== null && _side === 0 && driverUnit && rank === driverUnit.rank && driveTo.some((t) => t.lane === lane)) return doDrive(driver, lane);
      if (u && _side === 0 && u.uid !== driver && driveTargets(f, u.uid).length) {
        sfx('tap');
        return setDriver(u.uid);
      }
      if (u && u.uid === driver) return setDriver(null);
      setDriver(null);
      return setDriving(false);
    }
    if (sel !== null) {
      const ch = options.find((o) => (u ? o.uid === u.uid : o.lane === lane && o.rank === rank && o.uid === undefined));
      if (ch) return tryPlay(ch);
      const laneCh = options.find((o) => o.lane === lane && o.uid === undefined && o.rank === undefined);
      if (laneCh) return tryPlay(laneCh);
      if (!u) return setSel(null);
    }
    if (u) setZoom({ def: u.def, up: u.up, raised: u.raised, power: u.power, hold: u.hold, maxHold: u.maxHold, uid: u.uid, side: u.side });
  };

  const end = () => {
    if (busy || f.over || splash || !endOk) return;
    setSel(null);
    setHint(null);
    sfx('end');
    if (gate && 'end' in gate) advance();
    history.current = [];
    push(endTurn(f));
  };

  // ------------------------------------------------------------ dread: the title card, their voices, your heartbeat
  const lowNerve = shown.nerve[0] <= shown.maxNerve[0] * 0.35 && !ended;
  const said = useRef<{ hurt?: boolean; low?: boolean }>({});
  const speak = (text: string) => {
    const key = Date.now();
    sfx('whisper');
    setVoice({ key, text });
    setTimeout(() => setVoice((v) => (v && v.key === key ? null : v)), Math.min(5200, 1800 + text.length * 45) * speed);
  };
  const faceThem = () => {
    if (!splash) return;
    setSplash(false);
    sfx('tap');
    setTimeout(() => speak(fd.lines.start), 250);
  };
  useEffect(() => {
    if (splash) sfx('title');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const dread = !ended && (lowNerve || !!pv?.lethal);
  useEffect(() => {
    if (busy || ended || splash) return;
    if (!said.current.hurt && shown.nerve[1] <= shown.maxNerve[1] * 0.5 && shown.nerve[1] > 0) {
      said.current.hurt = true;
      speak(fd.lines.hurt);
    } else if (!said.current.low && lowNerve) {
      said.current.low = true;
      speak(fd.lines.low);
    }
  }, [busy, ended, splash, shown, lowNerve, fd.lines]); // eslint-disable-line react-hooks/exhaustive-deps
  const lethal = !ended && !!pv?.lethal;
  useEffect(() => {
    if (!dread) return;
    sfx('heart');
    const id = setInterval(() => sfx('heart'), lethal ? 900 : 1350);
    return () => clearInterval(id);
  }, [dread, lethal]);

  // keys on a desktop: space or E ends the turn, Esc lets go of a card
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (splash) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          faceThem();
        }
        return;
      }
      if (note?.mode === 'read') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advance();
        }
        return;
      }
      if (e.key === 'Escape') {
        setSel(null);
        setHint(null);
        setAsking(false);
        setDriving(false);
        setDriver(null);
        setSweeping(false);
      }
      if ((e.key === 'd' || e.key === 'D') && f.meter !== undefined && (canDriveNow || driving)) toggleDrive();
      if ((e.key === 's' || e.key === 'S') && f.heat !== undefined && (canSweepNow || sweeping)) toggleSweep();
      if ((e.key === 'i' || e.key === 'I') && f.evidence !== undefined && (canQuestion || asking)) {
        setSel(null);
        setAsking((a) => !a);
      }
      if ((e.key === 'z' || e.key === 'Z') && !e.altKey) {
        e.preventDefault();
        undo();
      }
      if (e.key === 'h' || e.key === 'H' || e.key === '?') ask();
      if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
        e.preventDefault();
        end();
      }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });

  // testing only (the dev server): ?autoplay plays your turns with the simulator's bot
  useEffect(() => {
    if (!import.meta.env.DEV || !new URLSearchParams(location.search).has('autoplay')) return;
    if (busy || f.over || f.side !== 0) return;
    if (splash) return faceThem();
    if (voiceUp) return;
    if (note?.mode === 'read') return advance();
    const id = setTimeout(() => {
      if (gate && 'end' in gate) return end();
      if (gate && 'ask' in gate) return ask();
      if (gp) {
        // do exactly what she asked
        const c = f.r[0].hand.find((h) => cardOk(h));
        const ch = c && choices(f, 0, c.iid).find(choiceOk);
        if (c && ch) return playIt(c.iid, ch);
      }
      const sw = f.heat !== undefined && canSweepNow ? bestSweep(f) : null;
      if (sw) return doSweep(sw.lane);
      const b = bestPlay(f, 0);
      if (b) return playIt(b.iid, b.ch);
      const dr = f.meter !== undefined && canDriveNow ? bestDrive(f) : null;
      if (dr) doDrive(dr.uid, dr.lane);
      else end();
    }, 60);
    return () => clearTimeout(id);
  });

  const revealed = isRevealed(f);
  const hazard = !busy && !f.over && f.side === 0 ? (fd.hazard?.(f) ?? null) : null;
  const tells = !busy && !f.over ? f.plan : [];
  const riteTells = tells.filter((p) => p.rite);
  const canEnd = !busy && !f.over && endOk;
  const anyPlayable = !busy && !f.over && f.r[0].hand.some((h) => canPlay(f, 0, h.iid));

  // the preview, drawn on the table: hidden behind the title card and while a card is in the air
  const pvOn = pv && !splash && !anim.shown ? pv : null;
  const swingOf = (uid: number) => pvOn?.swings.find((w) => w.uid === uid);

  const space = (lane: number, side: Side, rank: 0 | 1) => {
    const u = shown.lanes[lane].units[side][rank];
    const driveDest = driving && driver !== null && side === 0 && !!driverUnit && rank === driverUnit.rank && driveTo.some((t) => t.lane === lane);
    const driveHere = driveDest || (driving && driver === null && side === 0 && !!u && driveTargets(f, u.uid).length > 0);
    const isTarget = driveHere || (asking && !!u && side === 1) || (sel !== null && options.some((o) => choiceOk(o) && (u ? o.uid === u.uid : o.lane === lane && o.rank === rank && o.uid === undefined && side === 0)));
    const laneTarget = sel !== null && options.some((o) => choiceOk(o) && o.lane === lane && o.uid === undefined && o.rank === undefined);
    const tell = side === 1 && !u ? tells.find((p) => !p.rite && p.lane === lane && p.rank === rank) : undefined;
    const arrival = side === 1 && !u && pvOn ? pvOn.arrivals.find((a) => a.lane === lane && a.rank === rank) : undefined;
    const sw = u ? swingOf(u.uid) : arrival ? swingOf(arrival.uid) : undefined;
    const hurt = u && pvOn ? pvOn.hurt[u.uid] : undefined;
    const goes = u && pvOn && pvOn.dies[u.uid] !== undefined ? pvOn.dies[u.uid] : undefined;
    const cls = [
      'space',
      `s${side}`,
      rank ? 'back' : 'front',
      u ? 'full' : 'empty',
      isTarget ? 'target' : '',
      laneTarget ? 'lane-target' : '',
      u && anim.striking === u.uid ? (side === 0 ? 'strike-up' : 'strike-down') : '',
      u && anim.hit === u.uid ? 'hit' : '',
      u && anim.dying === u.uid ? 'dying' : '',
      u && anim.entering === u.uid ? 'entering' : '',
      u && anim.rising === u.uid ? 'rising' : '',
      u && anim.stepping === u.uid ? 'stepping' : '',
      u && anim.drove?.uid === u.uid ? (anim.drove.dir > 0 ? 'drive-from-left' : 'drive-from-right') : '',
      u && anim.drove?.swap === u.uid ? (anim.drove.dir > 0 ? 'drive-from-right' : 'drive-from-left') : '',
      u && driver === u.uid ? 'driver' : '',
      driveDest ? 'drive-to' : '',
      tell ? 'tell' : '',
      goes !== undefined ? 'doomed' : '',
    ]
      .filter(Boolean)
      .join(' ');
    return (
      <div
        key={`${lane}-${side}-${rank}`}
        className={cls}
        data-at={`${lane}-${side}-${rank}`}
        data-def={u?.def}
        data-uid={u?.uid}
        onClick={() => onSpace(lane, side, rank, u)}
        onMouseEnter={u ? (e) => hoverOn({ def: u.def, up: u.up, raised: u.raised, power: u.power, hold: u.hold, maxHold: u.maxHold, drowned: u.drowned, marked: u.marked, from: 'table' }, e.currentTarget) : undefined}
        onMouseLeave={u ? hoverOff : undefined}
      >
        {u && <CardFace def={u.def} up={u.up} raised={u.raised} compact power={u.power} hold={u.hold} maxHold={u.maxHold} />}
        {u && u.marked && (
          <span className="badge mark" title="Marked: takes double damage">
            Marked
          </span>
        )}
        {u && u.drowned && (
          <span className="badge drown" title="Under water: can’t strike this turn">
            Drowned
          </span>
        )}
        {driveDest && (
          <span className="drive-arrow" aria-hidden>
            {u ? '⇄' : lane > (driverUnit?.lane ?? 0) ? '→' : '←'}
          </span>
        )}
        {tell && (revealed ?<div className="ghost"><CardFace def={tell.def} compact /></div> : <span className="q">?</span>)}
        {sw && (
          <span className={`intent atk s${side}${sw.to === null ? ' reader' : ''}`} title={sw.to === null ? `Hits ${side === 0 ? 'them' : 'you'} for ${sw.dmg}` : `Hits for ${sw.dmg}`}>
            <svg viewBox="0 0 10 8" aria-hidden>
              <path d={side === 0 ? 'M5 0 L10 8 L0 8 Z' : 'M0 0 L10 0 L5 8 Z'} />
            </svg>
            {sw.dmg}
            {sw.to === null && <small>{side === 0 ? 'them' : 'you'}</small>}
          </span>
        )}
        {(hurt || goes !== undefined) && (
          <span className={`intent hurt by${goes ?? hurt!.side}${goes !== undefined ? ' dies' : ''}`} title={goes !== undefined ? 'Goes down' : `Takes ${hurt!.n}`}>
            {goes !== undefined && (
              <svg viewBox="0 0 12 12" aria-hidden>
                <path d="M2 6 Q2 1.5 6 1.5 Q10 1.5 10 6 Q10 7.5 8.5 8 V10 H3.5 V8 Q2 7.5 2 6 Z" fill="currentColor" />
                <circle cx="4.6" cy="5.6" r="1" fill="#17120f" />
                <circle cx="7.4" cy="5.6" r="1" fill="#17120f" />
              </svg>
            )}
            {hurt ? `−${hurt.n}` : ''}
          </span>
        )}
        {anim.float && anim.float.at === u?.uid && (
          <span key={anim.float.key} className={`float ${anim.float.kind}`}>
            {anim.float.text}
          </span>
        )}
      </div>
    );
  };

  const hoverOn = (h: Omit<Hover, 'x' | 'y' | 'w'>, el: HTMLElement) => {
    if (!canHover()) return;
    const r = (el.querySelector('.kcard') ?? el).getBoundingClientRect();
    setHover({ ...h, x: r.left + r.width / 2, y: r.top, w: r.width });
  };
  const hoverOff = () => setHover(null);
  useEffect(() => setHover(null), [busy, note?.id]);

  const nerveBar = (side: Side) => {
    const n = Math.max(0, shown.nerve[side]);
    const m = shown.maxNerve[side];
    const loss = Math.min(n, pv && !splash ? (side === 0 ? pv.me : pv.them) : 0);
    return (
      <div className={`nerve${anim.hit === (side ? 'r1' : 'r0') ? ' hit' : ''}${loss > 0 ? ' losing' : ''}`}>
        <span className="n">{n}</span>
        <span className="bar">
          <i style={{ width: `${(n / m) * 100}%` }} />
          {loss > 0 && <b className="loss" style={{ left: `${((n - loss) / m) * 100}%`, width: `${(loss / m) * 100}%` }} />}
        </span>
        {loss > 0 && <span className="loss-n" title="What ending your turn now would do">−{loss}</span>}
        {anim.float && anim.float.at === (side ? 'r1' : 'r0') && (
          <span key={anim.float.key} className={`float ${anim.float.kind}`}>
            {anim.float.text}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className={`fight${sel !== null ? ' selecting' : ''}${driving ? ' driving' : ''}${sweeping ? ' sweeping' : ''}${anim.blow ? ' blowing' : ''}${dread ? ' dread' : ''}${lethal ? ' lethal' : ''}`}>
      <div className="dread-edge" aria-hidden />
      <City theme={theme ?? themeFor(node?.place.name ?? '')} seed={run.path.length + 3} className="fight-city" />
      <div className="fight-shade" />

      <header className="foe-bar">
        <div className="foe-portrait">
          <Engraving d={{ ...card('runner'), art: { motif: fd.portrait, bg: 'rays', red: fd.red ?? (fd.tier === 'boss' ? 'eyes' : undefined) } }} />
        </div>
        <div className="foe-info">
          <div className="foe-kicker">{fd.tier === 'boss' ? 'At the end of the line' : fd.tier === 'elite' ? 'A rival reader' : node?.place.name}</div>
          <div className="foe-name">{fd.name}</div>
          {nerveBar(1)}
        </div>
        <div className="foe-hand" title="Cards in their hand">
          {Array.from({ length: Math.min(8, shown.foeHand) }, (_, i) => (
            <span key={i} className={`back${revealed ? ' open' : ''}`} />
          ))}
          {hazard && hazard.lane === undefined && <span className={`hazard-pill${hazard.soon ? ' soon' : ''}`}>{hazard.tag}</span>}
          {riteTells.length > 0 && (
            <span className="rite-tell" title={revealed ? riteTells.map((p) => card(p.def).name).join(', ') : 'A rite is coming'}>
              {revealed ? riteTells.map((p) => card(p.def).name).join(' · ') : 'A rite is coming'}
            </span>
          )}
        </div>
      </header>

      {/* wide screens: who you're up against on the left, your own state and a log on the right */}
      <aside className="side-foe">
        <div className="side-portrait">
          <Engraving d={{ ...card('runner'), art: { motif: fd.portrait, bg: 'rays', red: fd.red ?? (fd.tier === 'boss' ? 'eyes' : undefined) } }} />
        </div>
        <div className="foe-kicker">{fd.tier === 'boss' ? 'At the end of the line' : fd.tier === 'elite' ? 'A rival reader' : node?.place.name}</div>
        <div className="side-name">{fd.name}</div>
        <p className="side-intro">{fd.intro}</p>
        {nerveBar(1)}
        <div className="side-tells">
          <span className="lbl">Next turn</span>
          {tells.length === 0 ? (
            <span>{busy ? '…' : 'Nothing they’re showing.'}</span>
          ) : revealed ? (
            <span>{tells.map((p) => card(p.def).name + (p.rite ? '' : ` → ${f.lanes[p.lane!].name}`)).join(' · ')}</span>
          ) : (
            <span>
              {tells.filter((p) => !p.rite).length > 0 && `${tells.filter((p) => !p.rite).length} of their dead (${[...new Set(tells.filter((p) => !p.rite).map((p) => f.lanes[p.lane!].name))].join(', ')})`}
              {tells.filter((p) => !p.rite).length > 0 && riteTells.length > 0 && ', and '}
              {riteTells.length > 0 && `${riteTells.length === 1 ? 'a rite' : `${riteTells.length} rites`}`}.
            </span>
          )}
        </div>
        <div className="side-row">
          <span className="lbl">In their hand</span>
          <span>{shown.foeHand}</span>
        </div>
      </aside>
      <aside className="side-me">
        <div className="side-row big nerve-row">
          <span className="lbl">Nerve</span>
          <span>
            {Math.max(0, shown.nerve[0])}
            <small>/{shown.maxNerve[0]}</small>
          </span>
        </div>
        {pv && !splash && (
          <div className={`side-forecast${pv.lethal ? ' lethal' : pv.win ? ' win' : ''}`}>
            <span className="lbl">If you end your turn now</span>
            <span>{pv.lethal ? 'They kill you.' : pv.win ? 'They go down.' : `You lose ${pv.me}. They lose ${pv.them}.`}</span>
          </div>
        )}
        <div className="side-row big cash-row">
          <span className="lbl">Cash</span>
          <span className="amber">${shown.cash}</span>
        </div>
        {f.call && (
          <div className={`side-row line-row${f.call.ringing ? ' ringing' : ''}`}>
            <span className="lbl">The line</span>
            <span>
              {f.call.on
                ? `${caller(f.call.on).name} · −${linePrice(f, f.call.on)} Nerve, +$${caller(f.call.on).wage} a turn`
                : f.call.ringing
                  ? `Ringing: ${caller(f.call.ringing).name}`
                  : 'Free'}
            </span>
          </div>
        )}
        {f.spread && <SpreadList f={f} compact />}
        {f.heat !== undefined && (
          <div className={`side-row big boiler-row${(shown.heat ?? 0) >= BOILER_HOT ? ' hot' : ''}`}>
            <span className="lbl">The boiler</span>
            <span>
              {shown.heat ?? 0}
              <small>
                /{BOILER_BLOWS} · {(shown.heat ?? 0) >= BOILER_BLOWS - 2 ? 'near the red line' : (shown.heat ?? 0) >= BOILER_HOT ? 'hot: scalds their front row' : 'banked'}
              </small>
            </span>
          </div>
        )}
        {f.meter !== undefined && (
          <div className="side-row big meter-row">
            <span className="lbl">The meter</span>
            <span>
              {shown.meter ?? 0}
              <small>
                /{METER_MAX} · pays ${(shown.meter ?? 0) * METER_PAY}
              </small>
            </span>
          </div>
        )}
        {hazard && (
          <div className={`side-row hazard-row${hazard.lane !== undefined ? ' flood-row' : ''}${hazard.soon ? '' : ' now'}`}>
            <span className="lbl">{hazard.label}</span>
            <span>{hazard.text}</span>
          </div>
        )}
        {f.evidence !== undefined && (
          <div className="side-row big evid-row">
            <span className="lbl">Evidence</span>
            <span>
              {shown.evidence ?? 0}
              <small>/{EVIDENCE_MAX}</small>
            </span>
          </div>
        )}
        <div className="side-row">
          <span className="lbl">Deck · discard</span>
          <span>
            {shown.deck[0]} · {shown.discard[0]}
          </span>
        </div>
        {run.keepsakes.length > 0 && (
          <div className="side-keeps">
            {run.keepsakes.map((k) => (
              <div key={k} className="side-keep">
                <b>{keepsake(k)?.name}</b>
                <span>{keepsake(k)?.text}</span>
              </div>
            ))}
          </div>
        )}
        <div className="side-log">
          {log.map((l, i) => (
            <p key={l.key} className={i === log.length - 1 ? 'now' : ''}>
              {l.text}
            </p>
          ))}
        </div>
      </aside>

      <div className="table-wrap">
        <div className="table">
          {[0, 1, 2].map((lane) => (
            <div key={lane} className="lane">
              {space(lane, 1, 1)}
              {space(lane, 1, 0)}
              <div
                className={`lane-mid${sel !== null && options.some((o) => choiceOk(o) && o.lane === lane && o.uid === undefined && o.rank === undefined) ? ' target' : ''}${sweeping && shown.lanes[lane].corpses > 0 ? ' sweep-target' : ''}${anim.swept === lane ? ' swept' : ''}${hazard?.lane === lane ? (hazard.soon ? ' flood-soon' : ' flood') : ''}`}
                data-lane={lane}
                onClick={() => {
                  if (sweeping) {
                    if (shown.lanes[lane].corpses > 0) doSweep(lane);
                    else setSweeping(false);
                    return;
                  }
                  const ch = options.find((o) => o.lane === lane && o.uid === undefined && o.rank === undefined);
                  if (ch) tryPlay(ch);
                }}
              >
                <span className="lane-name">{f.lanes[lane].name}</span>
                {hazard?.lane === lane && <span className="flood-tag">{hazard.tag}</span>}
                {sweeping && shown.lanes[lane].corpses > 0 && (
                  <span className={`sweep-tag${(shown.heat ?? 0) + shown.lanes[lane].corpses * HEAT_PER_CORPSE >= BOILER_BLOWS ? ' blows' : ''}`}>
                    {(shown.heat ?? 0) + shown.lanes[lane].corpses * HEAT_PER_CORPSE >= BOILER_BLOWS ? 'She blows' : `+${shown.lanes[lane].corpses * HEAT_PER_CORPSE} heat`}
                  </span>
                )}
                <span className="corpses" title={`${shown.lanes[lane].corpses} corpses`}>
                  {shown.lanes[lane].corpses > 0 && (
                    <>
                      <svg viewBox="0 0 12 12" aria-hidden>
                        <path d="M2 6 Q2 1.5 6 1.5 Q10 1.5 10 6 Q10 7.5 8.5 8 V10 H3.5 V8 Q2 7.5 2 6 Z" fill="#ebe0c6" />
                        <circle cx="4.6" cy="5.6" r="1" fill="#17120f" />
                        <circle cx="7.4" cy="5.6" r="1" fill="#17120f" />
                      </svg>
                      {shown.lanes[lane].corpses}
                    </>
                  )}
                </span>
              </div>
              {space(lane, 0, 0)}
              {space(lane, 0, 1)}
            </div>
          ))}
        </div>
      </div>

      <footer className="me-bar">
        <div className={`me-stats${shown.evidence !== undefined ? ' has-evid' : ''}${shown.meter !== undefined ? ' has-meter' : ''}${shown.heat !== undefined ? ' has-boiler' : ''}`}>
          {nerveBar(0)}
          <div className="breath" title="Breath">
            {Array.from({ length: Math.max(5, shown.breath) }, (_, i) => (
              <i key={i} className={i < shown.breath ? 'on' : ''} />
            ))}
            {shown.debt > 0 && <span className="debt">−{shown.debt} next turn</span>}
          </div>
          <div className="cash">${shown.cash}</div>
          {shown.evidence !== undefined && (
            <div className={`evid${anim.evid ? (anim.evid > 0 ? ' up' : ' down') : ''}`} title={`Evidence: ${shown.evidence} of ${EVIDENCE_MAX}`}>
              <svg viewBox="0 0 12 12" aria-hidden>
                <path d="M1.5 3 H5 L6 4.2 H10.5 V10 H1.5 Z" fill="currentColor" />
              </svg>
              {shown.evidence}
              <small>/{EVIDENCE_MAX}</small>
            </div>
          )}
          {shown.heat !== undefined && (
            <div
              className={`boiler${shown.heat >= BOILER_HOT ? ' hot' : ''}${shown.heat >= BOILER_BLOWS - 2 ? ' red' : ''}${anim.heat ? (anim.heat > 0 ? ' up' : ' down') : ''}`}
              title={`The boiler: ${shown.heat}. From ${BOILER_HOT} up it scalds their front row at the end of your turn; at ${BOILER_BLOWS} it blows.`}
            >
              <Gauge heat={shown.heat} />
              <b>{shown.heat}</b>
            </div>
          )}
          {shown.meter !== undefined && (
            <div className={`meter${anim.meter ? (anim.meter > 0 ? ' up' : ' down') : ''}`} title={`The meter: ${shown.meter} of ${METER_MAX}. Fare cards are paid in clicks; what's left pays $${METER_PAY} a click when they go down.`}>
              <span className="m-lbl">Meter</span>
              <b>{shown.meter}</b>
            </div>
          )}
          <div className="piles">
            <span title="Deck">{shown.deck[0]}</span>
            <span title="Discard">{shown.discard[0]}</span>
          </div>
          <div className="tools">
            <button className="undo-btn" disabled={!canUndo} onClick={undo} title="Take back your last play this turn (Z)">
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M6 3 L2 7 L6 11 M2.5 7 H10 Q14 7 14 11 Q14 14 10 14 H8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Undo</span>
            </button>
            <button className={`ask-btn${gate && 'ask' in gate ? ' pulse' : ''}`} disabled={!canAsk} onClick={ask} title="Ask Grandma what she’d play (H)">
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M5.5 6 Q5.5 3 8 3 Q10.5 3 10.5 5.5 Q10.5 7 9 7.8 Q8 8.4 8 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="8" cy="12.8" r="1.1" fill="currentColor" />
              </svg>
              <span>Ask {elder}</span>
            </button>
            {f.call && (
              <button
                className={`phone-btn${f.call.ringing ? ' ringing' : f.call.on ? ' on' : ''}`}
                disabled={!canPhone}
                onClick={() => {
                  sfx('tap');
                  setPhoneOpen(true);
                }}
                title={f.call.ringing ? `${caller(f.call.ringing).name} is calling` : f.call.on ? `On the line: ${caller(f.call.on).name}` : 'The line is free'}
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M4.5 2.5 L6.5 2.5 L7.5 5.5 L6 6.5 Q7 9 9.5 10 L10.5 8.5 L13.5 9.5 L13.5 11.5 Q13.5 13.5 11.5 13.5 Q3 13 2.5 4.5 Q2.5 2.5 4.5 2.5 Z" fill="currentColor" />
                </svg>
                <span>{f.call.ringing ? 'Ringing' : f.call.on ? 'On the line' : 'Line free'}</span>
              </button>
            )}
            {f.evidence !== undefined && (
              <button
                className={`interrogate-btn${asking ? ' on' : ''}`}
                disabled={!canQuestion && !asking}
                onClick={() => {
                  sfx('tap');
                  setSel(null);
                  setHint(null);
                  setAsking((a) => !a);
                }}
                title={`Interrogate one of theirs: mark it, see their hand, +1 Evidence (${INTERROGATE_COST} Breath, once a turn) (I)`}
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M8 1.5 V4 M4 4 H12 L10.5 9 H5.5 Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M6 10.5 Q8 13.5 10 10.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M3 14.5 L5 12 M13 14.5 L11 12 M8 15 V12.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
                </svg>
                <span>{f.asked === f.r[0].turns ? 'Asked' : asking ? 'Pick one' : 'Interrogate'}</span>
              </button>
            )}
            {f.heat !== undefined && (
              <button
                className={`sweep-btn${sweeping ? ' on' : ''}`}
                disabled={!canSweepNow && !sweeping}
                onClick={() => {
                  sfx('tap');
                  toggleSweep();
                }}
                title="Sweep a lane: its corpses go in the boiler, two heat each (S)"
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M11.5 1.5 L7 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M5.2 8.2 L9.4 10.6 L7.6 14.5 L2 11.6 Z" fill="currentColor" />
                  <path d="M3.4 12.4 L2.6 14 M5.2 13.3 L4.6 15 M7 14.2 L6.6 15.6" stroke="currentColor" strokeWidth="0.9" />
                </svg>
                <span>{sweeping ? 'Pick a lane' : (f.sweeps ?? 0) > 1 ? `Sweep ×${f.sweeps}` : (f.sweeps ?? 0) === 0 && f.side === 0 ? 'Swept' : 'Sweep'}</span>
              </button>
            )}
            {f.meter !== undefined && (
              <button
                className={`drive-btn${driving ? ' on' : ''}`}
                disabled={!canDriveNow && !driving}
                onClick={() => {
                  sfx('tap');
                  toggleDrive();
                }}
                title="Drive one of yours into the lane beside it; if one of yours is there, they trade places (D)"
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="8" cy="8" r="1.6" fill="currentColor" />
                  <path d="M2.2 7 Q8 5 13.8 7 M8 9.6 V14" fill="none" stroke="currentColor" strokeWidth="1.4" />
                </svg>
                <span>{driving ? (driver === null ? 'Pick one' : 'Where to?') : (f.drives ?? 0) > 1 ? `Drive ×${f.drives}` : (f.drives ?? 0) === 0 && f.side === 0 ? 'Parked' : 'Drive'}</span>
              </button>
            )}
            {f.spread && (
              <button
                className="reading-btn"
                onClick={() => {
                  sfx('tap');
                  setReadingOpen(true);
                }}
                title="Your reading for this fight"
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <rect x="1.5" y="4" width="4" height="8" rx="0.8" fill="none" stroke="currentColor" strokeWidth="1.3" />
                  <rect x="6" y="3" width="4" height="10" rx="0.8" fill="currentColor" />
                  <rect x="10.5" y="4" width="4" height="8" rx="0.8" fill="none" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                <span>Reading</span>
              </button>
            )}
          </div>
          <div className="end-wrap">
            {pv && !splash && (pv.lethal || pv.win) && <span className={`end-warn${pv.lethal ? ' lethal' : ' win'}`}>{pv.lethal ? 'This kills you' : 'This finishes them'}</span>}
            <button className={`end${anyPlayable && !(gate && 'end' in gate) ? '' : ' ready'}`} disabled={!canEnd} onClick={end}>
              End turn
            </button>
          </div>
        </div>
        <div className={`hand n${shown.hand.length}`}>
          {shown.hand.map((c, i) => {
            const k = costOf(f, 0, c);
            const ok = !busy && !f.over && canPlay(f, 0, c.iid) && cardOk(c) && !blocked;
            const mid = (shown.hand.length - 1) / 2;
            const up = sel === c.iid && lift?.iid === c.iid ? lift : null;
            return (
              <button
                key={c.iid}
                className={`hand-card${sel === c.iid ? ' sel' : ''}${up && up.zoom >= 1.35 ? ' zoomed' : ''}${ok ? ' ok' : ''}`}
                data-def={c.def}
                data-iid={c.iid}
                style={{
                  ['--i' as string]: String(i - mid),
                  ['--n' as string]: String(shown.hand.length),
                  ['--shift' as string]: up ? `${up.shift}px` : '0px',
                  ...(up ? { ['--zoom' as string]: up.zoom.toFixed(3), ['--dy' as string]: `${up.dy.toFixed(1)}px` } : {}),
                }}
                onClick={() => onHand(c)}
                onMouseEnter={(e) => hoverOn({ def: c.def, up: c.up, raised: c.raised, from: 'hand' }, e.currentTarget)}
                onMouseLeave={hoverOff}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setZoom({ def: c.def, up: c.up, raised: c.raised });
                }}
              >
                <CardFace def={c.def} up={c.up} raised={c.raised} cost={k.breath} cash={k.cash || undefined} evidence={k.evidence || undefined} fare={k.fare || undefined} heat={k.heat || undefined} />
              </button>
            );
          })}
        </div>
        {selDef && (
          <div className="hint">
            <div className="hint-card">
              <b>
                {card(selDef.def).name}
                {selDef.up ? '+' : ''}
              </b>
              {[...(card(selDef.def).kw ?? []).map((k) => KW_TEXT[k][0] + '.'), (card(selDef.def).feed ?? 0) > 0 ? `Feed ${card(selDef.def).feed}.` : '', (selDef.up && card(selDef.def).upText) || card(selDef.def).text]
                .filter(Boolean)
                .join(' ')}
            </div>
            <div className="hint-do">
              <span>
                {card(selDef.def).kind === 'dead'
                  ? 'Choose one of your empty spaces.'
                  : options.length === 1 && options[0].uid === undefined && options[0].lane === undefined
                    ? 'Tap the card again to play it.'
                    : card(selDef.def).target === 'lane'
                      ? 'Choose a lane.'
                      : 'Choose a target.'}
              </span>
              <button onClick={() => setZoom({ def: selDef.def, up: selDef.up, raised: selDef.raised })}>Read</button>
            </div>
          </div>
        )}
      </footer>

      {anim.banner && <div className="banner" key={anim.banner + shown.breath}>{anim.banner}</div>}
      {anim.say && <div className="say">{anim.say}</div>}
      {anim.shown && (
        <div className="foe-plays">
          <div className="lbl">{fd.name} plays</div>
          <CardFace def={anim.shown} />
        </div>
      )}

      {zoom && (
        <CardRead
          card={zoom}
          onClose={closeZoom}
          actions={
            canQuestion && zoom.side === 1 && zoom.uid !== undefined
              ? [{ label: `Interrogate · ${INTERROGATE_COST} Breath`, primary: true, onClick: () => question(zoom.uid!) }]
              : canDriveNow && zoom.side === 0 && zoom.uid !== undefined && driveTargets(f, zoom.uid).length
                ? driveTargets(f, zoom.uid).map((t, i) => ({ label: `Drive to ${f.lanes[t.lane].name}${t.swap !== undefined ? ' (trade places)' : ''}`, primary: i === 0, onClick: () => doDrive(zoom.uid!, t.lane) }))
                : undefined
          }
          notes={
            canQuestion && zoom.side === 1 ? (
              <p>
                <b>Interrogate</b> Once a turn: it’s marked (double damage from strikes), you see their hand, and you gain 1 Evidence.
              </p>
            ) : undefined
          }
        />
      )}
      {sweeping && (
        <div className="hint sweeping">
          <div className="hint-card">
            <b>Sweep</b>
            {verbed('Tap a lane with corpses in it. They go in the boiler, two heat each.')}
          </div>
          <div className="hint-do">
            <span>{(f.sweeps ?? 0) > 1 ? `${f.sweeps} sweeps left this turn` : 'Once a turn'} · boiler {f.heat ?? 0}</span>
            <button onClick={() => setSweeping(false)}>Cancel</button>
          </div>
        </div>
      )}
      {driving && (
        <div className="hint driving">
          <div className="hint-card">
            <b>Drive</b>
            {driver === null
              ? verbed('Tap one of yours to drive it into the lane beside it.')
              : verbed(`Tap a lit space to drive ${card(driverUnit?.def ?? 'runner').name} there. If one of yours is in it, they trade places.`)}
          </div>
          <div className="hint-do">
            <span>{(f.drives ?? 0) > 1 ? `${f.drives} drives left this turn` : 'Once a turn'}</span>
            <button
              onClick={() => {
                setDriving(false);
                setDriver(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {asking && (
        <div className="hint asking">
          <div className="hint-card">
            <b>Interrogate</b>
            {verbed('Tap one of theirs. It’s marked (double damage from strikes), you see their hand, and you gain 1 Evidence.')}
          </div>
          <div className="hint-do">
            <span>{INTERROGATE_COST} Breath · once a turn</span>
            <button onClick={() => setAsking(false)}>Cancel</button>
          </div>
        </div>
      )}
      {phoneOpen && f.call && (f.call.ringing || f.call.on) && (
        <CardRead
          card={{ def: 'runner' }}
          face={<CallerFace id={(f.call.ringing ?? f.call.on)!} />}
          notes={
            <p>
              <b>Every turn on the line</b> {caller((f.call.ringing ?? f.call.on)!).gift} You lose {linePrice(f, (f.call.ringing ?? f.call.on)!)} Nerve
              {(f.call.ringing ?? f.call.on) === 'breather' ? '' : ' (never your last)'}, and the line pays you ${caller((f.call.ringing ?? f.call.on)!).wage}.
              {f.call.ringing && f.call.on ? ` Picking up hangs up on ${caller(f.call.on).name}.` : ''}
            </p>
          }
          backLabel={f.call.ringing ? 'Let it ring' : 'Stay on the line'}
          onClose={() => setPhoneOpen(false)}
          actions={f.call.ringing ? [{ label: 'Pick up', primary: true, onClick: () => lineAct(pickUp) }] : [{ label: 'Hang up', onClick: () => lineAct(hangUp) }]}
        />
      )}
      {readingOpen && f.spread && <SpreadOverlay f={f} onClose={() => setReadingOpen(false)} />}

      {hover && !zoom && note?.mode !== 'read' && !splash && !(hover.from === 'hand' && sel !== null) && <HoverCard h={hover} />}

      {voice && (
        <div className="voice" key={voice.key}>
          <span className="who">{fd.name}</span>
          <p>“{voice.text}”</p>
        </div>
      )}

      {hint ? (
        <Coach
          elder={elder}
          note={{
            id: 'hint',
            text: hint.text,
            mode: 'hint',
            focus: hint.sweep !== undefined
              ? [`lane:${hint.sweep}`, 'sweep']
              : hint.drive
              ? [`uid:${hint.drive.uid}`, `space:${hint.drive.lane}-0-${findUnit(f, hint.drive.uid)?.rank ?? 0}`]
              : hint.iid !== undefined
                ? [`iid:${hint.iid}`, ...(hint.ch?.uid !== undefined ? [`uid:${hint.ch.uid}`] : hint.ch?.rank !== undefined ? [`space:${hint.ch.lane}-0-${hint.ch.rank}`] : hint.ch?.lane !== undefined ? [`lane:${hint.ch.lane}`] : [])]
                : ['end'],
          }}
          hidden={!!zoom || busy}
          onGot={() => setHint(null)}
          onDo={hint.sweep !== undefined ? () => doSweep(hint.sweep!) : hint.drive ? () => doDrive(hint.drive!.uid, hint.drive!.lane) : hint.iid !== undefined && hint.ch ? () => playIt(hint.iid!, hint.ch!) : undefined}
        />
      ) : (
        <Coach
          elder={elder}
          note={note}
          hidden={!!zoom || phoneOpen || readingOpen || (note?.mode === 'do' && sel !== null)}
          onGot={advance}
          onSkip={lesson ? onSkipLesson : skipNotes}
          skipLabel={lesson ? 'Skip the lesson' : elder === 'Eddie' || elder === 'Marv' || elder === 'Gus' ? 'Skip his notes' : 'Skip her notes'}
        />
      )}

      {splash && (
        <div className={`splash t-${fd.tier}`} onClick={faceThem}>
          <div className="splash-inner">
            <div className="splash-kicker">
              {fd.tier === 'boss' ? 'At the end of the line' : fd.tier === 'elite' ? 'A rival reader' : node?.place.name}
              {node ? ` · ${clockAt(run, node.row)}` : ''}
            </div>
            <div className="splash-portrait">
              <Engraving d={{ ...card('runner'), art: { motif: fd.portrait, bg: 'rays', red: fd.red ?? (fd.tier === 'boss' ? 'eyes' : undefined) } }} />
            </div>
            <h2 className="splash-name">{fd.name}</h2>
            <p className="splash-intro">{fd.intro}</p>
            <div className="splash-stats">
              <span>
                <b>{fd.nerve}</b> Nerve
              </span>
              <span>
                <b>{fd.deck.length}</b> cards
              </span>
              <span>
                <b>{f.r[0].nerve}</b> yours
              </span>
            </div>
            <button className="btn primary" onClick={faceThem} autoFocus>
              {fd.tier === 'boss' ? 'Face it' : 'Face them'}
            </button>
          </div>
        </div>
      )}

      {ended && !busy && (
        <div className={`fight-over ${ended}`}>
          <div className="fo-title">{ended === 'won' ? (fd.tier === 'boss' ? 'Dawn' : 'They stay down') : 'You don’t get up'}</div>
          <div className="fo-sub">{ended === 'won' ? fd.name : `${fd.name} · ${node?.place.name ?? ''}`}</div>
          {run.keepsakes.length > 0 && ended === 'won' && (
            <div className="fo-keep">
              {run.keepsakes
                .map((k) => keepsake(k))
                .filter((k) => k?.afterFight)
                .map((k) => k!.name)
                .join(' · ')}
            </div>
          )}
          {lesson ? (
            <button className="btn primary" onClick={() => onLessonDone?.(ended === 'won')}>
              {ended === 'won' ? 'Continue' : 'Try it again'}
            </button>
          ) : (
            <button
              className="btn primary"
              onClick={() => {
                finishFight(run);
                onChange();
              }}
            >
              {ended === 'won' ? 'Continue' : 'It’s over'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** The card under the mouse, big enough to read, with its keywords spelled out. */
function HoverCard({ h }: { h: Hover }) {
  const d = card(h.def);
  const W = 260;
  const notes = [
    ...(h.drowned ? [['Drowned', 'It’s under water: it can’t strike this turn.'] as const] : []),
    ...(h.marked ? [['Marked', 'It takes double damage from every hit.'] as const] : []),
    ...(d.kw ?? []).map((k) => [KW_TEXT[k][0], KW_TEXT[k][1]] as const),
    ...((d.feed ?? 0) > 0 ? [[`Feed ${d.feed}`, 'Eats that many corpses from the lane it’s played into.'] as const] : []),
  ];
  // from the hand: above the card; from the table: beside it, on whichever side has room
  const style: React.CSSProperties =
    h.from === 'hand'
      ? { left: Math.max(12, Math.min(innerWidth - W - 12, h.x - W / 2)), bottom: innerHeight - h.y + h.w * 1.4 * 0.24 + 14, width: W }
      : h.x < innerWidth / 2
        ? { left: h.x + h.w / 2 + 16, top: Math.max(12, Math.min(innerHeight - W * 1.4 - 12, h.y - 40)), width: W }
        : { left: h.x - h.w / 2 - 16 - W, top: Math.max(12, Math.min(innerHeight - W * 1.4 - 12, h.y - 40)), width: W };
  return (
    <div className={`hover-card from-${h.from}`} style={style} aria-hidden>
      <CardFace def={h.def} up={h.up} raised={h.raised} power={h.power} hold={h.hold} maxHold={h.maxHold} />
      {notes.length > 0 && (
        <div className="hover-notes">
          {notes.map(([k, t]) => (
            <p key={k}>
              <b>{k}</b> {t}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/** The boiler's dial: banked, hot from BOILER_HOT, the red line at BOILER_BLOWS. */
function Gauge({ heat }: { heat: number }) {
  const at = (v: number): [number, number] => {
    const a = Math.PI - (Math.min(BOILER_BLOWS, v) / BOILER_BLOWS) * Math.PI;
    return [20 + 15 * Math.cos(a), 20 - 15 * Math.sin(a)];
  };
  const arc = (a: number, b: number) => {
    const [x0, y0] = at(a);
    const [x1, y1] = at(b);
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A 15 15 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const [nx, ny] = at(heat);
  const n = [20 + (nx - 20) * 0.85, 20 + (ny - 20) * 0.85];
  return (
    <svg viewBox="0 0 40 23" aria-hidden>
      <path d={arc(0, BOILER_HOT)} fill="none" stroke="#3b2d27" strokeWidth="4" />
      <path d={arc(BOILER_HOT, BOILER_BLOWS - 1)} fill="none" stroke="#c8661f" strokeWidth="4" />
      <path d={arc(BOILER_BLOWS - 1, BOILER_BLOWS)} fill="none" stroke="#c8161f" strokeWidth="4" />
      <line x1="20" y1="20" x2={n[0].toFixed(2)} y2={n[1].toFixed(2)} stroke="#ebe0c6" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="20" cy="20" r="2.2" fill="#ebe0c6" />
    </svg>
  );
}

/** Where each card of the reading stands: done, every turn, or how many turns until it lands. */
function spreadState(f: FightState, i: number): string {
  const t = f.r[0].turns;
  if (i === 0) return 'done';
  if (i === 1) return 'every turn';
  return t >= 4 ? 'done' : t === 3 ? 'next turn' : `in ${4 - t} turns`;
}

function SpreadList({ f, compact }: { f: FightState; compact?: boolean }) {
  return (
    <div className={`side-spread${compact ? ' compact' : ''}`}>
      <span className="lbl">The reading</span>
      {f.spread!.map((id, i) => {
        const t = tarot(id);
        const rd = [t.past, t.present, t.future][i];
        const st = spreadState(f, i);
        return (
          <div key={i} className={`ss-row${st === 'done' ? ' done' : ''}`}>
            <div className="ss-art">
              <TarotArt id={id} />
            </div>
            <div className="ss-body">
              <div className="ss-head">
                <b>{POSITIONS[i]}</b> · {t.name} <small>{st}</small>
              </div>
              <div className="ss-text">{rd.text}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SpreadOverlay({ f, onClose }: { f: FightState; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  return createPortal(
    <div className="zoom spread-overlay" onClick={onClose} role="dialog" aria-label="Your reading">
      <SpreadList f={f} />
      <p className="close">{verbed('Tap to close')}</p>
    </div>,
    document.body,
  );
}
