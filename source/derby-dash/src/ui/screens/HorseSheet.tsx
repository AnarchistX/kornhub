// A horse's page in the program: portrait, connections, record, past performances.
import { useEffect, useRef } from 'react';
import { STARS } from '../../content/stars';
import { oddsText } from '../../engine/odds';
import type { Entry, Horse } from '../../engine/types';
import { FH, FRAMES, FW, paintHorse } from '../../game/horse';
import { useGame } from '../game';
import { Cloth, money, Sheet, Silks } from '../kit';
import { bestFig, describe, distShort, GOING, marginShort, personName, ppVenue, ppWhen, record, recordText, style } from '../fmt';

/** The horse galloping in place, for horses without a painting. */
function SpritePortrait({ horse, post }: { horse: Horse; post: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const strip = paintHorse(horse.look, post, 3);
    cv.width = FW;
    cv.height = FH;
    const c = cv.getContext('2d')!;
    let raf = 0;
    const t0 = performance.now();
    const draw = (ms: number) => {
      raf = requestAnimationFrame(draw);
      const f = Math.floor(((ms - t0) / 1000) * 2.2 * FRAMES) % FRAMES;
      c.clearRect(0, 0, FW, FH);
      c.drawImage(strip, f * FW, 0, FW, FH, 0, 0, FW, FH);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [horse, post]);
  return <canvas ref={ref} style={{ inset: '18% 0 auto', height: '70%' }} />;
}

export function HorseSheet({ horse: h, entry, odds, onClose, onBet }: { horse: Horse; entry?: Entry; odds: number | null; onClose: () => void; onBet?: () => void }) {
  const g = useGame();
  const w = g.save!.world;
  const star = h.look.star ? STARS.find((x) => x.star === h.look.star) : null;
  const all = record(h);
  const dirt = record(h, (p) => p.surface === 'dirt');
  const turf = record(h, (p) => p.surface === 'turf');
  const wet = record(h, (p) => p.going === 'sloppy' || p.going === 'muddy' || p.going === 'soft');
  const jockey = w.jockeys[entry?.jockey ?? h.jockey];
  const trainer = w.trainers[h.trainer];
  const best = bestFig(h);
  const pps = h.history.slice(-10).reverse();
  const silks = w.owners[h.owner] ?? h.look;

  return (
    <Sheet
      title={
        <span className="row" style={{ gap: 8 }}>
          {entry && <Cloth post={entry.post} />}
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name}</span>
        </span>
      }
      onClose={onClose}
    >
      <div className="scroll" style={{ paddingBottom: 8 }}>
        <div className="hs-top">
          <div className="portrait">
            {star ? <img src={`${import.meta.env.BASE_URL}portraits/star-${star.star}.png`} alt={h.name} /> : <SpritePortrait horse={h} post={entry?.post ?? 1} />}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="kicker">{describe(h)}</div>
            <div className="row" style={{ marginTop: 6, gap: 8 }}>
              <Silks look={silks} size={30} />
              <div style={{ fontSize: 13, lineHeight: 1.35 }}>
                <div style={{ fontWeight: 600 }}>{h.owner}</div>
                <div className="muted">Trainer {personName(w, 'trainers', h.trainer)}</div>
                <div className="muted">Jockey {jockey?.name ?? '—'}</div>
              </div>
            </div>
            <div className="chips" style={{ marginTop: 8 }}>
              <span className="chip">{style(h)}</span>
              {h.points > 0 && <span className="chip hot">{h.points} Derby pts</span>}
              {odds !== null && <span className="chip">Now {oddsText(odds)}</span>}
            </div>
          </div>
        </div>

        <div style={{ margin: '0 12px' }}>
          <div className="stat-grid">
            <div>
              <b>{recordText(all)}</b>
              <small>Record</small>
            </div>
            <div>
              <b>{money(h.earnings)}</b>
              <small>Earnings</small>
            </div>
            <div>
              <b>{best ?? '—'}</b>
              <small>Best DF</small>
            </div>
            <div>
              <b>{pps[0]?.fig ?? '—'}</b>
              <small>Last DF</small>
            </div>
          </div>
          <div className="chips" style={{ marginTop: 8 }}>
            <span className="chip">Dirt {recordText(dirt)}</span>
            <span className="chip">Turf {recordText(turf)}</span>
            <span className="chip">Off going {recordText(wet)}</span>
          </div>
        </div>

        {star && <div className="bio">{star.bio}</div>}
        {(jockey || trainer) && (
          <div className="muted" style={{ margin: '10px 16px 0', fontSize: 13, lineHeight: 1.45 }}>
            {jockey && (
              <div>
                <b style={{ color: 'var(--text)' }}>{jockey.name}:</b> {jockey.note}
              </div>
            )}
            {trainer && (
              <div>
                <b style={{ color: 'var(--text)' }}>{trainer.name}:</b> {trainer.note}
              </div>
            )}
          </div>
        )}

        <div className="section" style={{ margin: '14px 0 0' }}>
          <div className="kicker" style={{ margin: '0 16px 4px' }}>
            <span>Past performances</span>
            <span>Dash Figure</span>
          </div>
          {pps.length === 0 && <div className="muted" style={{ padding: '6px 16px' }}>First career start.</div>}
          {pps.map((p, i) => (
            <div key={i} className="pp">
              <div className="l1">
                <span className={`fin${p.finish === 1 ? ' w' : ''}`}>{p.finish}</span>
                <span className="rc">
                  {p.race} <span className="faint">· {distShort(p.dist)} {p.surface === 'turf' ? 'T' : 'D'} {GOING[p.going].toLowerCase()}</span>
                </span>
                <span className="df">{p.fig}</span>
              </div>
              <div className="l2">
                {ppWhen(p)} {ppVenue(p)} · {p.finish === 1 ? `beat ${p.top3[1] ?? 'the field'}` : `${marginShort(p.beaten)} behind ${p.top3[0]}`} · {oddsText(p.odds)} · {p.comment} · {p.field} ran
              </div>
            </div>
          ))}
        </div>
      </div>
      {onBet && (
        <div className="bar">
          <button className="btn primary" onClick={onBet}>
            Bet on {h.name}
          </button>
        </div>
      )}
    </Sheet>
  );
}
