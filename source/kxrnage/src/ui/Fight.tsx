// The table. You play from your hand onto the near side; the opponent's tells glow on the far
// side; everything the rules do comes back as a log of events that plays here as animation.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { card } from '../content/cards';
import { foe as foeDef } from '../content/foes';
import { keepsake } from '../content/keepsakes';
import { canPlay, choices, costOf, endTurn, isRevealed, play, view, type Choice } from '../engine/fight';
import type { FightEvent, Inst, Side, UnitView, View } from '../engine/types';
import { finishFight, nodeById, type Run } from '../engine/run';
import { themeFor } from '../art/city';
import { bestPlay, forecast } from '../engine/ai';
import { TIPS, type Tip } from '../content/tips';
import { CardFace, Engraving, KW_TEXT } from './CardFace';
import { City } from './City';
import { ALL_TIPS, Coach } from './Coach';
import { sfx } from '../audio/sfx';
import { clockAt } from '../engine/run';

const DUR: Partial<Record<FightEvent['t'], number>> = {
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
}

export function Fight({ run, onChange, fast, seen, onSeen }: { run: Run; onChange: () => void; fast: boolean; seen: string[]; onSeen: (id: string) => void }) {
  const f = run.fight!;
  const fd = foeDef(f.foe);
  const node = run.at ? nodeById(run, run.at) : null;
  const [shown, setShown] = useState<View>(() => view(f));
  // a fresh fight opens on a title card for whatever's waiting; a resumed one doesn't
  const [splash, setSplash] = useState(() => f.turn === 0 && !f.lanes.some((l) => l.units.some((s) => s.some(Boolean))));
  const [hover, setHover] = useState<Hover | null>(null);
  const [voice, setVoice] = useState<{ key: number; text: string } | null>(null);
  const voiceUp = !!voice;
  const [anim, setAnim] = useState<Anim>({});
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [zoom, setZoom] = useState<{ def: string; up?: boolean; raised?: boolean; power?: number; hold?: number; maxHold?: number } | null>(null);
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

  // ------------------------------------------------------------ Grandma's notes (the tutorial)
  const startCash = useRef(f.cash);
  const [done, setDone] = useState<string[]>([]);
  const has = (id: string) => seen.includes(id) || done.includes(id);
  const noteTurn = useRef(-1); // the turn her last "as it comes up" note was read
  const markSeen = (id: string) => {
    setDone((d) => [...d, id]);
    onSeen(id);
    if (!['intro', 'table', 'place', 'end', 'tells'].includes(id)) noteTurn.current = f.r[0].turns;
  };
  // what ending the turn now would cost (their plan is public, so this is just arithmetic)
  const fc = useMemo(() => (!busy && !f.over && f.side === 0 ? forecast(f) : null), [busy, f, shown]); // eslint-disable-line react-hooks/exhaustive-deps
  const canPlaceDead = f.r[0].hand.some((h) => card(h.def).kind === 'dead' && canPlay(f, 0, h.iid) && choices(f, 0, h.iid).some((o) => o.rank === 0 && o.uid === undefined));
  const pendingTip: Tip | null = (() => {
    if (busy || splash || ended || f.over || f.side !== 0) return null;
    if (!has('intro')) return TIPS.intro;
    if (!has('table')) return TIPS.table;
    if (!has('place') && canPlaceDead) return TIPS.place;
    if (!has('end') && (has('place') || !canPlaceDead)) return TIPS.end;
    if (!has('tells') && f.r[0].turns >= 2 && f.plan.some((p) => !p.rite)) return TIPS.tells;
    if (f.r[0].turns <= noteTurn.current) return null;
    if (!has('threat') && has('end') && fc && fc.me > 0) return TIPS.threat;
    if (!has('rite') && f.r[0].hand.some((h) => card(h.def).kind === 'rite' && canPlay(f, 0, h.iid))) return TIPS.rite;
    if (!has('corpse') && f.lanes.some((l) => l.corpses > 0)) return TIPS.corpse;
    if (!has('raise') && f.killed.length > 0) return TIPS.raise;
    if (!has('cash') && f.cash !== startCash.current) return TIPS.cash;
    if (!has('restless') && f.lanes.some((l) => l.units.some((s) => s.some((u) => u?.risen)))) return TIPS.restless;
    if (!has('nerve') && f.r[0].nerve < f.r[0].maxNerve * 0.5) return TIPS.nerve;
    return null;
  })();
  // while one of the dead is talking, her note waits; while a note waits to be read, the table
  // waits too; the two "do" notes only allow what they ask
  const activeTip = voiceUp ? null : pendingTip;
  const blocked = !!pendingTip && (pendingTip.mode === 'read' || voiceUp);
  const onlyDead = activeTip?.id === 'place';
  const onlyEnd = activeTip?.id === 'end';
  const skipNotes = () => {
    setDone(ALL_TIPS);
    for (const id of ALL_TIPS) if (!seen.includes(id)) onSeen(id);
  };

  const tryPlay = (ch: Choice) => {
    if (sel === null) return;
    const playedDead = card(f.r[0].hand.find((h) => h.iid === sel)?.def ?? 'runner').kind === 'dead';
    const events = play(f, 0, sel, ch);
    if (!events.length) return;
    setSel(null);
    if (onlyDead && playedDead) markSeen('place');
    push(events);
  };

  const [selShift, setSelShift] = useState(0);
  const onHand = (c: Inst, el?: HTMLElement) => {
    if (busy || f.over || blocked || onlyEnd) return;
    if (onlyDead && card(c.def).kind !== 'dead') return;
    sfx('tap');
    if (sel === c.iid) {
      // a rite with nothing to aim at plays on a second tap
      const opts = choices(f, 0, c.iid);
      if (opts.length === 1 && opts[0].uid === undefined && opts[0].lane === undefined) tryPlay(opts[0]);
      else setSel(null);
      return;
    }
    // keep the lifted card on screen: nudge it in from the edges
    if (el) {
      const r = el.getBoundingClientRect();
      const cardW = el.querySelector('.kcard')?.getBoundingClientRect().width ?? r.width;
      const half = (cardW * 1.16) / 2;
      const cx = r.left + r.width / 2;
      setSelShift(Math.max(8 + half - cx, Math.min(0, innerWidth - 8 - half - cx)));
    }
    setSel(c.iid);
  };

  const onSpace = (lane: number, _side: Side, rank: 0 | 1, u: UnitView | null) => {
    if (busy || blocked) return;
    if (onlyDead && sel !== null && rank !== 0) return;
    if (sel !== null) {
      const ch = options.find((o) => (u ? o.uid === u.uid : o.lane === lane && o.rank === rank && o.uid === undefined));
      if (ch) return tryPlay(ch);
      const laneCh = options.find((o) => o.lane === lane && o.uid === undefined && o.rank === undefined);
      if (laneCh) return tryPlay(laneCh);
      if (!u) return setSel(null);
    }
    if (u) setZoom({ def: u.def, up: u.up, raised: u.raised, power: u.power, hold: u.hold, maxHold: u.maxHold });
  };

  const end = () => {
    if (busy || f.over || blocked || onlyDead || splash) return;
    setSel(null);
    sfx('end');
    if (onlyEnd) markSeen('end');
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
  const dread = !ended && (lowNerve || !!fc?.lethal);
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
  const lethal = !ended && !!fc?.lethal;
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
      if (activeTip?.mode === 'read') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          markSeen(activeTip.id);
        }
        return;
      }
      if (e.key === 'Escape') setSel(null);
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
    if (activeTip?.mode === 'read') return markSeen(activeTip.id);
    if (activeTip?.id === 'place' || activeTip?.id === 'end') markSeen(activeTip.id);
    const id = setTimeout(() => {
      const b = bestPlay(f, 0);
      if (b) push(play(f, 0, b.iid, b.ch));
      else push(endTurn(f));
    }, 60);
    return () => clearTimeout(id);
  });

  const revealed = isRevealed(f);
  const tells = !busy && !f.over ? f.plan : [];
  const riteTells = tells.filter((p) => p.rite);
  const canEnd = !busy && !f.over;
  const anyPlayable = !busy && !f.over && f.r[0].hand.some((h) => canPlay(f, 0, h.iid));

  const space = (lane: number, side: Side, rank: 0 | 1) => {
    const u = shown.lanes[lane].units[side][rank];
    const isTarget = sel !== null && !(onlyDead && rank !== 0) && options.some((o) => (u ? o.uid === u.uid : o.lane === lane && o.rank === rank && o.uid === undefined && side === 0));
    const laneTarget = sel !== null && options.some((o) => o.lane === lane && o.uid === undefined && o.rank === undefined);
    const tell = side === 1 && !u ? tells.find((p) => !p.rite && p.lane === lane && p.rank === rank) : undefined;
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
      tell ? 'tell' : '',
    ]
      .filter(Boolean)
      .join(' ');
    return (
      <div
        key={`${lane}-${side}-${rank}`}
        className={cls}
        onClick={() => onSpace(lane, side, rank, u)}
        onMouseEnter={u ? (e) => hoverOn({ def: u.def, up: u.up, raised: u.raised, power: u.power, hold: u.hold, maxHold: u.maxHold, from: 'table' }, e.currentTarget) : undefined}
        onMouseLeave={u ? hoverOff : undefined}
      >
        {u && <CardFace def={u.def} up={u.up} raised={u.raised} compact power={u.power} hold={u.hold} maxHold={u.maxHold} />}
        {u && u.marked && <span className="badge mark" title="Marked: takes double damage" />}
        {u && u.drowned && <span className="badge drown" title="Drowned: can’t strike next turn" />}
        {tell && (revealed ? <div className="ghost"><CardFace def={tell.def} compact /></div> : <span className="q">?</span>)}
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
  useEffect(() => setHover(null), [busy, activeTip?.id]);

  const nerveBar = (side: Side) => {
    const n = Math.max(0, shown.nerve[side]);
    const m = shown.maxNerve[side];
    const loss = Math.min(n, fc && !splash ? (side === 0 ? fc.me : fc.them) : 0);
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
    <div className={`fight${sel !== null ? ' selecting' : ''}${dread ? ' dread' : ''}${lethal ? ' lethal' : ''}`}>
      <div className="dread-edge" aria-hidden />
      <City theme={themeFor(node?.place.name ?? '')} seed={run.path.length + 3} className="fight-city" />
      <div className="fight-shade" />

      <header className="foe-bar">
        <div className="foe-portrait">
          <Engraving d={{ ...card('runner'), art: { motif: fd.portrait, bg: 'rays', red: fd.tier === 'boss' ? 'eyes' : undefined } }} />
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
          <Engraving d={{ ...card('runner'), art: { motif: fd.portrait, bg: 'rays', red: fd.tier === 'boss' ? 'eyes' : undefined } }} />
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
        {fc && !splash && (
          <div className={`side-forecast${fc.lethal ? ' lethal' : fc.win ? ' win' : ''}`}>
            <span className="lbl">If you end your turn now</span>
            <span>{fc.lethal ? 'They kill you.' : fc.win ? 'They go down.' : `You lose ${fc.me}. They lose ${fc.them}.`}</span>
          </div>
        )}
        <div className="side-row big cash-row">
          <span className="lbl">Cash</span>
          <span className="amber">${shown.cash}</span>
        </div>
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
                className={`lane-mid${sel !== null && options.some((o) => o.lane === lane && o.uid === undefined && o.rank === undefined) ? ' target' : ''}`}
                onClick={() => {
                  const ch = options.find((o) => o.lane === lane && o.uid === undefined && o.rank === undefined);
                  if (ch) tryPlay(ch);
                }}
              >
                <span className="lane-name">{f.lanes[lane].name}</span>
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
        <div className="me-stats">
          {nerveBar(0)}
          <div className="breath" title="Breath">
            {Array.from({ length: Math.max(5, shown.breath) }, (_, i) => (
              <i key={i} className={i < shown.breath ? 'on' : ''} />
            ))}
            {shown.debt > 0 && <span className="debt">−{shown.debt} next turn</span>}
          </div>
          <div className="cash">${shown.cash}</div>
          <div className="piles">
            <span title="Deck">{shown.deck[0]}</span>
            <span title="Discard">{shown.discard[0]}</span>
          </div>
          <div className="end-wrap">
            {fc && !splash && (fc.lethal || fc.win) && <span className={`end-warn${fc.lethal ? ' lethal' : ' win'}`}>{fc.lethal ? 'This kills you' : 'This finishes them'}</span>}
            <button className={`end${anyPlayable || onlyDead ? '' : ' ready'}`} disabled={!canEnd || blocked || onlyDead} onClick={end}>
              End turn
            </button>
          </div>
        </div>
        <div className={`hand n${shown.hand.length}`}>
          {shown.hand.map((c, i) => {
            const k = costOf(f, 0, c);
            const ok = !busy && !f.over && canPlay(f, 0, c.iid) && !onlyEnd && !(onlyDead && card(c.def).kind !== 'dead');
            const mid = (shown.hand.length - 1) / 2;
            return (
              <button
                key={c.iid}
                className={`hand-card${sel === c.iid ? ' sel' : ''}${ok ? ' ok' : ''}`}
                style={{ ['--i' as string]: String(i - mid), ['--n' as string]: String(shown.hand.length), ['--shift' as string]: sel === c.iid ? `${selShift}px` : '0px' }}
                onClick={(e) => onHand(c, e.currentTarget)}
                onMouseEnter={(e) => hoverOn({ def: c.def, up: c.up, raised: c.raised, from: 'hand' }, e.currentTarget)}
                onMouseLeave={hoverOff}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setZoom({ def: c.def, up: c.up, raised: c.raised });
                }}
              >
                <CardFace def={c.def} up={c.up} raised={c.raised} cost={k.breath} cash={k.cash || undefined} />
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
        <div className="zoom" onClick={() => setZoom(null)}>
          <div className="zoom-card">
            <CardFace {...zoom} />
          </div>
          <div className="zoom-notes">
            {(card(zoom.def).kw ?? []).map((k) => (
              <p key={k}>
                <b>{KW_TEXT[k][0]}</b> {KW_TEXT[k][1]}
              </p>
            ))}
            {(card(zoom.def).feed ?? 0) > 0 && (
              <p>
                <b>Feed {card(zoom.def).feed}</b> Eats that many corpses from the lane it’s played into.
              </p>
            )}
            <p className="close">Tap to close</p>
          </div>
        </div>
      )}

      {hover && !zoom && activeTip?.mode !== 'read' && !splash && !(hover.from === 'hand' && sel !== null) && <HoverCard h={hover} />}

      {voice && (
        <div className="voice" key={voice.key}>
          <span className="who">{fd.name}</span>
          <p>“{voice.text}”</p>
        </div>
      )}

      <Coach tip={activeTip} hidden={!!zoom || (activeTip?.mode === 'do' && sel !== null)} onGot={markSeen} onSkip={skipNotes} />

      {splash && (
        <div className={`splash t-${fd.tier}`} onClick={faceThem}>
          <div className="splash-inner">
            <div className="splash-kicker">
              {fd.tier === 'boss' ? 'At the end of the line' : fd.tier === 'elite' ? 'A rival reader' : node?.place.name}
              {node ? ` · ${clockAt(run, node.row)}` : ''}
            </div>
            <div className="splash-portrait">
              <Engraving d={{ ...card('runner'), art: { motif: fd.portrait, bg: 'rays', red: fd.tier === 'boss' ? 'eyes' : undefined } }} />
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
          <button
            className="btn primary"
            onClick={() => {
              finishFight(run);
              onChange();
            }}
          >
            {ended === 'won' ? 'Continue' : 'It’s over'}
          </button>
        </div>
      )}
    </div>
  );
}

/** The card under the mouse, big enough to read, with its keywords spelled out. */
function HoverCard({ h }: { h: Hover }) {
  const d = card(h.def);
  const W = 260;
  const notes = [...(d.kw ?? []).map((k) => [KW_TEXT[k][0], KW_TEXT[k][1]] as const), ...((d.feed ?? 0) > 0 ? [[`Feed ${d.feed}`, 'Eats that many corpses from the lane it’s played into.'] as const] : [])];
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
