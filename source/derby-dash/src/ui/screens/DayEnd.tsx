// End of a race day, or of the season after Derby Day.
import { useEffect } from 'react';
import { oddsText } from '../../engine/odds';
import { netWorth } from '../../engine/state';
import { audio } from '../../game/audio';
import { useGame } from '../game';
import { Cloth, money, signed } from '../kit';
import { BET_LABEL } from '../fmt';
import type { DaySummary } from './dayEnd';

const TITLES: [number, string][] = [
  [8000, 'Whale of the Circuit'],
  [4000, 'High Roller'],
  [2000, 'Sharp'],
  [1200, 'Handicapper'],
  [800, 'Railbird'],
  [300, 'Hopeful'],
  [-Infinity, 'Busted'],
];

export function DayEnd({ sum }: { sum: DaySummary }) {
  const g = useGame();
  const s = g.save!;
  const pl = sum.returned - sum.wagered;
  const season = sum.end.summary;
  useEffect(() => {
    if (season) audio.chime();
    else if (pl > 0) audio.cash();
  }, [season, pl]);

  return (
    <div className="screen page">
      <div className="top">
        <div className="title">
          <div className="kicker">{season ? `Season ${sum.season} · final` : `Season ${sum.season} · day ${sum.day + 1}`}</div>
          <h1>{season ? 'The season is over' : `That's racing at ${sum.venue}`}</h1>
        </div>
      </div>
      <div className="scroll">
        {season ? (
          <>
            <div className="big-result up">
              <div className="kicker">The Crown Derby</div>
              <b className="gold" style={{ margin: '6px 0' }}>
                {season.derbyWinner}
              </b>
              <div className="muted">Horse of the year: {season.horseOfYear}</div>
            </div>
            <div className="big-result" style={{ marginTop: 10 }}>
              <div className="kicker">Your season</div>
              <b className={season.netWorth >= season.start ? 'pos' : 'neg'}>{money(season.netWorth)}</b>
              <div className="muted">
                started with {money(season.start)} · {signed(season.netWorth - season.start)}
              </div>
              <div style={{ marginTop: 10 }}>
                <span className="chip hot">{TITLES.find(([v]) => season.netWorth >= v)![1]}</span>
              </div>
              {season.bestHit > 0 && <div className="muted" style={{ marginTop: 8 }}>Best single ticket: {money(season.bestHit, true)}</div>}
            </div>
          </>
        ) : (
          <div className={`big-result${pl > 0 ? ' up' : ''}`}>
            <div className="kicker">The day</div>
            <b className={pl > 0 ? 'pos' : pl < 0 ? 'neg' : ''}>{sum.wagered ? signed(pl) : 'No bets'}</b>
            <div className="muted">
              {sum.wagered ? `bet ${money(sum.wagered)}, collected ${money(sum.returned, true)}` : 'You watched the card without a ticket.'}
            </div>
          </div>
        )}

        {sum.hits.length > 0 && (
          <div className="section">
            <div className="kicker">Cashed</div>
            <div className="tickets">
              {sum.hits.slice(0, 6).map((h, i) => (
                <div key={i} className="ticket won">
                  <div className="tk-main">
                    <div className="tk-type">
                      {BET_LABEL[h.type]} · {h.picks}
                    </div>
                    <div className="tk-sub">{h.race}</div>
                  </div>
                  <div className="tk-amt">{money(h.amount, true)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="section">
          <div className="kicker">Winners</div>
          <div className="panel">
            {sum.winners.map((w, i) => (
              <div key={i} className="lb-row">
                <Cloth post={w.post} size="sm" />
                <div className="nm">
                  {w.horse}
                  <div className="faint" style={{ fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 500 }}>
                    {w.race}
                  </div>
                </div>
                <b className="muted">{oddsText(w.odds)}</b>
              </div>
            ))}
          </div>
        </div>

        {sum.leaders.length > 0 && !season && (
          <div className="section">
            <div className="kicker">
              <span>Road to the Crown Derby</span>
              <span>Points</span>
            </div>
            <div className="panel">
              {sum.leaders.map((l, i) => (
                <div key={l.name} className="lb-row">
                  <span className="rk">{i + 1}</span>
                  <span className="nm">{l.name}</span>
                  <b>{l.points}</b>
                </div>
              ))}
            </div>
          </div>
        )}

        {!season && (
          <div className="section faint" style={{ textAlign: 'center', fontSize: 13 }}>
            Net worth {money(netWorth(s))}
            {s.debt > 0 ? ` · owed to the bailout desk ${money(s.debt)}` : ''}
          </div>
        )}
      </div>
      <div className="bar">
        {season ? (
          <>
            <button className="btn" onClick={() => g.go({ s: 'hall' })}>
              Hall of fame
            </button>
            <button className="btn primary" onClick={() => g.go({ s: 'card' }, true)}>
              Season {s.season}
            </button>
          </>
        ) : (
          <button className="btn primary" onClick={() => g.go({ s: 'card' }, true)}>
            On to {sum.nextVenue}
          </button>
        )}
      </div>
    </div>
  );
}
