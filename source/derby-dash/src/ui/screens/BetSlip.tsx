// The bet slip: pick a bet, pick horses (by position, or boxed), pick an amount, see what it pays.
import { useMemo, useState } from 'react';
import { makeTicket, oddsText, TAKEOUT, combos } from '../../engine/odds';
import { placeTicket, raceById, tableMax } from '../../engine/state';
import type { BetType } from '../../engine/types';
import { audio } from '../../game/audio';
import { useGame } from '../game';
import { Cloth, money, Sheet } from '../kit';
import { BET_EXPLAIN, BET_LABEL } from '../fmt';

const TYPES: BetType[] = ['win', 'place', 'show', 'exacta', 'trifecta'];
const LEG_NAMES = ['1st', '2nd', '3rd'];

interface SlipProps {
  raceId: string;
  odds: number[];
  initial: { type: BetType; post?: number };
}

/** The slip as a sheet over the program (phones). */
export function BetSlip({ onClose, ...p }: SlipProps & { onClose: () => void }) {
  const g = useGame();
  const spec = raceById(g.save!, p.raceId)!;
  return (
    <Sheet title="Bet slip" onClose={onClose} right={<span className="muted num" style={{ fontSize: 16 }}>R{spec.num}</span>}>
      <SlipBody {...p} onPlaced={onClose} />
    </Sheet>
  );
}

/** The slip itself: on phones inside a sheet, on desktop always open beside the field. */
export function SlipBody({ raceId, odds, initial, onPlaced }: SlipProps & { onPlaced: () => void }) {
  const g = useGame();
  const s = g.save!;
  const spec = raceById(s, raceId)!;
  const [type, setType] = useState<BetType>(initial.type);
  const [legs, setLegs] = useState<number[][]>(() => [initial.post ? [initial.post] : [], [], []]);
  const [box, setBox] = useState(false);
  const [base, setBase] = useState(initial.type === 'trifecta' ? 1 : 2);
  const nLegs = type === 'exacta' ? 2 : type === 'trifecta' ? 3 : 1;
  const exotic = nLegs > 1;
  const rows = exotic && !box ? nLegs : 1;
  const picks = exotic && !box ? legs.slice(0, nLegs) : [legs[0]];
  const ticket = makeTicket(raceId, type, picks, exotic && box, base);
  const limit = tableMax(s);
  const amounts = exotic ? [1, 2, 5, 10, 20, 50, 100] : [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].filter((a) => a <= limit);

  // the public's chances implied by the board, for probable payoffs
  const q = useMemo(() => {
    const raw = odds.map((o) => (1 - TAKEOUT.wps) / (o + 1));
    const t = raw.reduce((a, b) => a + b, 0);
    return raw.map((x) => x / t);
  }, [odds]);
  const idx = (post: number) => spec.entries.findIndex((e) => e.post === post);
  const probable = (c: number[]): number => {
    const [a, b, d] = c.map(idx);
    if (type === 'win') return 2 * (odds[a] + 1);
    if (type === 'place') return Math.max(2.1, 2 + 2 * odds[a] * 0.36);
    if (type === 'show') return Math.max(2.1, 2 + 2 * odds[a] * 0.19);
    const n = spec.entries.length;
    const ex = (q[a] * q[b]) / Math.max(1e-6, 1 - q[a]);
    if (type === 'exacta') return Math.max(2.1, (2 * (1 - TAKEOUT.exotic)) / (0.9 * ex + 0.1 / (n * (n - 1))));
    const tri = ex * (q[d] / Math.max(1e-6, 1 - q[a] - q[b]));
    return Math.max(2.1, (2 * (1 - TAKEOUT.exotic)) / (0.9 * tri + 0.1 / (n * (n - 1) * (n - 2))));
  };
  const all = ticket.combos ? combos(type, picks, exotic && box) : [];
  const pays = all.map((c) => (probable(c) * base) / 2);
  const lo = pays.length ? Math.min(...pays) : 0;
  const hi = pays.length ? Math.max(...pays) : 0;

  const toggle = (leg: number, post: number) => {
    audio.tick();
    setLegs((ls) => ls.map((l, i) => (i === leg ? (l.includes(post) ? l.filter((p) => p !== post) : [...l, post].sort((a, b) => a - b)) : l)));
  };
  const setAll = (leg: number) => setLegs((ls) => ls.map((l, i) => (i === leg ? (l.length === spec.entries.length ? [] : spec.entries.map((e) => e.post)) : l)));
  const switchType = (t: BetType) => {
    audio.tick();
    setType(t);
    if (t === 'trifecta' && base > 1 && base === 2) setBase(1);
    if ((t === 'win' || t === 'place' || t === 'show') && base < 2) setBase(2);
  };
  const switchBox = () => {
    audio.tick();
    setLegs((ls) => (box ? [ls[0], [], []] : [[...new Set(ls.flat())].sort((a, b) => a - b), [], []]));
    setBox(!box);
  };

  const place = () => {
    const err = placeTicket(s, ticket);
    if (err) {
      g.toast(err);
      return;
    }
    audio.ticket();
    g.commit();
    g.toast(`${money(ticket.cost)} ${BET_LABEL[type]}${exotic && box ? ' box' : ''} · ${ticket.picks.map((l) => l.join(',')).join(' / ')}`);
    onPlaced();
  };

  const selected = [...new Set(picks.flat())];
  const need = exotic ? (box ? nLegs : 1) : 1;
  const hint = ticket.combos > 0 ? null : exotic ? (box ? `Pick at least ${nLegs} horses to box.` : `Pick a horse for each position.`) : 'Pick a horse.';

  return (
    <>
      <div className="scroll slip-scroll" style={{ paddingBottom: 6 }}>
        <div className="types">
          {TYPES.map((t) => (
            <button key={t} className={t === type ? 'on' : ''} onClick={() => switchType(t)}>
              {BET_LABEL[t]}
            </button>
          ))}
        </div>
        <div className="explain">{BET_EXPLAIN[type]}</div>
        {exotic && (
          <div style={{ margin: '8px 14px 0' }}>
            <button className={`toggle${box ? ' on' : ''}`} onClick={switchBox}>
              <i /> Box (any order)
            </button>
          </div>
        )}
        {Array.from({ length: rows }, (_, leg) => (
          <div className="leg" key={`${type}-${box}-${leg}`}>
            <div className="kicker">
              <span>{exotic && !box ? LEG_NAMES[leg] : exotic ? `Your ${nLegs === 2 ? 'two or more' : 'three or more'}` : 'Your horse'}</span>
              {exotic && (
                <button className="faint" onClick={() => setAll(leg)} style={{ fontSize: 12, letterSpacing: '0.1em' }}>
                  ALL
                </button>
              )}
            </div>
            <div className="picks">
              {spec.entries.map((e, i) => {
                const on = legs[leg].includes(e.post);
                return (
                  <button key={e.post} className={`pick${on ? ' on' : ''}`} onClick={() => toggle(leg, e.post)} aria-pressed={on}>
                    <Cloth post={e.post} size="sm" />
                    <small>{oddsText(odds[i])}</small>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {selected.length > 0 && (
          <div className="faint" style={{ margin: '8px 16px 0', fontSize: 12.5, lineHeight: 1.45 }}>
            {selected.map((p) => `${p} ${s.world.horses[spec.entries[idx(p)].horse].name}`).join(' · ')}
          </div>
        )}
        <div className="leg">
          <div className="kicker">
            <span>{ticket.combos > 1 ? 'Per combination' : 'Amount'}</span>
            <span>Limit {money(limit)}</span>
          </div>
          <div className="amounts">
            {amounts.map((a) => (
              <button
                key={a}
                className={a === base ? 'on' : ''}
                onClick={() => {
                  audio.tick();
                  setBase(a);
                }}
              >
                ${a}
              </button>
            ))}
          </div>
        </div>
        <div className="slip-sum">
          <div>
            <div className="kicker">{ticket.combos > 1 ? `${ticket.combos} combos × ${money(base)}` : 'Ticket'}</div>
            <b>{money(ticket.cost)}</b>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="kicker">{ticket.combos > 1 && hi > lo * 1.05 ? 'Would pay about' : 'Would pay about'}</div>
            <b className="gold">{ticket.combos === 0 ? '—' : hi > lo * 1.05 ? `${money(lo)}–${money(hi)}` : money(lo, lo < 100)}</b>
          </div>
        </div>
        <div className="faint" style={{ margin: '6px 14px 0', fontSize: 12 }}>
          {hint ?? (need && ticket.cost > s.bankroll ? `You have ${money(s.bankroll)}.` : 'Estimates from the board now. Pools pay at the final odds.')}
        </div>
      </div>
      <div className="bar">
        <button className="btn primary" disabled={ticket.combos === 0 || ticket.cost > s.bankroll || ticket.cost > limit} onClick={place}>
          Place {money(ticket.cost)} {BET_LABEL[type]}
        </button>
      </div>
    </>
  );
}
