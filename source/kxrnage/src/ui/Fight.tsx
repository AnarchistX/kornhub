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
import { bestPlay } from '../engine/ai';
import { CardFace, Engraving, KW_TEXT } from './CardFace';
import { City } from './City';
import { sfx } from '../audio/sfx';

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

export function Fight({ run, onChange, fast, tip, onTip }: { run: Run; onChange: () => void; fast: boolean; tip?: boolean; onTip?: () => void }) {
  const f = run.fight!;
  const fd = foeDef(f.foe);
  const node = run.at ? nodeById(run, run.at) : null;
  const [shown, setShown] = useState<View>(() => view(f));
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

  const tryPlay = (ch: Choice) => {
    if (sel === null) return;
    const events = play(f, 0, sel, ch);
    if (!events.length) return;
    setSel(null);
    push(events);
  };

  const [selShift, setSelShift] = useState(0);
  const onHand = (c: Inst, el?: HTMLElement) => {
    if (busy || f.over) return;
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
    if (busy) return;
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
    if (busy || f.over) return;
    setSel(null);
    sfx('end');
    push(endTurn(f));
  };

  // keys on a desktop: space or E ends the turn, Esc lets go of a card
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSel(null);
      if ((e.key === 'e' || e.key === 'E' || e.key === ' ') && !e.repeat) {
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
    const isTarget = sel !== null && options.some((o) => (u ? o.uid === u.uid : o.lane === lane && o.rank === rank && o.uid === undefined && side === 0));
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
      <div key={`${lane}-${side}-${rank}`} className={cls} onClick={() => onSpace(lane, side, rank, u)}>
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

  const nerveBar = (side: Side) => {
    const n = Math.max(0, shown.nerve[side]);
    const m = shown.maxNerve[side];
    return (
      <div className={`nerve${anim.hit === (side ? 'r1' : 'r0') ? ' hit' : ''}`}>
        <span className="n">{n}</span>
        <span className="bar">
          <i style={{ width: `${(n / m) * 100}%` }} />
        </span>
        {anim.float && anim.float.at === (side ? 'r1' : 'r0') && (
          <span key={anim.float.key} className={`float ${anim.float.kind}`}>
            {anim.float.text}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className={`fight${sel !== null ? ' selecting' : ''}`}>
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
        <div className="side-row big">
          <span className="lbl">Nerve</span>
          <span>
            {Math.max(0, shown.nerve[0])}
            <small>/{shown.maxNerve[0]}</small>
          </span>
        </div>
        <div className="side-row big">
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
          <button className={`end${anyPlayable ? '' : ' ready'}`} disabled={!canEnd} onClick={end}>
            End turn
          </button>
        </div>
        <div className={`hand n${shown.hand.length}`}>
          {shown.hand.map((c, i) => {
            const k = costOf(f, 0, c);
            const ok = !busy && !f.over && canPlay(f, 0, c.iid);
            const mid = (shown.hand.length - 1) / 2;
            return (
              <button
                key={c.iid}
                className={`hand-card${sel === c.iid ? ' sel' : ''}${ok ? ' ok' : ''}`}
                style={{ ['--i' as string]: String(i - mid), ['--n' as string]: String(shown.hand.length), ['--shift' as string]: sel === c.iid ? `${selShift}px` : '0px' }}
                onClick={(e) => onHand(c, e.currentTarget)}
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

      {tip && !ended && (
        <div className="tip">
          <div className="kicker">How a fight works</div>
          <ul>
            <li>
              <b>Tap a card, then tap where it goes.</b> The dead go into your spaces at the bottom; rites go on a target.
            </li>
            <li>
              <b>End your turn</b> and your front row strikes straight ahead. If nothing’s in front of it, it hits the other reader.
            </li>
            <li>
              <b>Red outlines are tells:</b> where they’ll put their dead next turn.
            </li>
            <li>
              <b>Breath</b> (the dots) pays for cards, a little more each turn. Bring their Nerve to nothing.
            </li>
          </ul>
          <button className="btn primary" onClick={onTip}>
            Got it
          </button>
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
