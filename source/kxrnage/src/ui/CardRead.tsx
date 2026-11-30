// A card held up close enough to read: big, every keyword spelled out, what an upgrade would
// change, and what you can do with it. Wherever a card is a choice (a reward, the botánica, the
// fire, sitting with one), a tap opens this first and the choice is made from here.
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { card } from '../content/cards';
import type { Kw } from '../engine/types';
import { CardFace, KW_TEXT } from './CardFace';
import { verbed } from './Coach';

export interface ReadAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}

export interface ReadProps {
  def: string;
  up?: boolean;
  raised?: boolean;
  power?: number;
  hold?: number;
  maxHold?: number;
}

/** What upgrading a card changes, in words, for the card held up next to it. */
export function upgradeChanges(def: string): string[] {
  const d = card(def);
  const u = d.up ?? {};
  const out: string[] = [];
  if (u.cost !== undefined && u.cost !== d.cost) out.push(`Costs ${u.cost} Breath instead of ${d.cost}.`);
  if (u.cash !== undefined && u.cash !== (d.cash ?? 0)) out.push(u.cash ? `Costs $${u.cash} instead of $${d.cash ?? 0}.` : `No longer costs $${d.cash}.`);
  if (u.power) out.push(`Power ${d.power ?? 0} → ${(d.power ?? 0) + u.power}.`);
  if (u.hold) out.push(`Hold ${d.hold ?? 0} → ${(d.hold ?? 0) + u.hold}.`);
  for (const k of u.kw ?? []) out.push(`Gains ${KW_TEXT[k][0]}.`);
  if (d.upText && d.upText !== d.text) out.push(`Its words were: “${d.text}”`);
  return out;
}

export function CardRead({
  card: c,
  face,
  notes,
  changes,
  actions,
  backLabel = 'Back',
  onClose,
}: {
  card: ReadProps;
  face?: ReactNode; // something else to hold up (a tarot card)
  notes?: ReactNode;
  changes?: string[];
  actions?: ReadAction[];
  backLabel?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  const d = face ? null : card(c.def);
  const kws: Kw[] = d ? [...(d.kw ?? []), ...(c.up ? (d.up?.kw ?? []) : [])] : [];
  const choosing = !!actions?.length;
  // drawn on the page itself, not inside the screen that opened it: a screen that is sliding or
  // rising in would otherwise hold it inside its own box
  return createPortal(
    <div className={`zoom${choosing ? ' choosing' : ''}`} onClick={onClose} role="dialog" aria-label={d?.name ?? 'A card'}>
      <div className="zoom-card" onClick={choosing ? (e) => e.stopPropagation() : undefined}>
        {face ?? <CardFace def={c.def} up={c.up} raised={c.raised} power={c.power} hold={c.hold} maxHold={c.maxHold} />}
      </div>
      <div className="zoom-notes" onClick={choosing ? (e) => e.stopPropagation() : undefined}>
        {!!changes?.length && (
          <div className="zoom-changes">
            <b>Upgraded</b>
            {changes.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        )}
        {kws.map((k) => (
          <p key={k}>
            <b>{KW_TEXT[k][0]}</b> {KW_TEXT[k][1]}
          </p>
        ))}
        {notes}
        {d && (d.feed ?? 0) > 0 && (
          <p>
            <b>Feed {d.feed}</b> Eats that many corpses from the lane it’s played into.
          </p>
        )}
        {choosing ? (
          <div className="zoom-actions">
            <button className="btn" onClick={onClose}>
              {backLabel}
            </button>
            {actions!.map((a) => (
              <button key={a.label} className={`btn${a.primary ? ' primary' : ''}`} disabled={a.disabled} onClick={a.onClick} autoFocus={a.primary && !a.disabled}>
                {a.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="close">{verbed('Tap to close')}</p>
        )}
      </div>
    </div>,
    document.body,
  );
}
