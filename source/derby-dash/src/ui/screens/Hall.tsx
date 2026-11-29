// Records and the hall of fame.
import { oddsText } from '../../engine/odds';
import { useGame } from '../game';
import { Icon, money, signed } from '../kit';
import { BET_LABEL } from '../fmt';

export function Hall() {
  const g = useGame();
  const s = g.save;
  const r = s?.records;
  return (
    <div className="screen page">
      <div className="top">
        <button className="icon-btn" onClick={g.back} aria-label="Back">
          <Icon name="back" />
        </button>
        <div className="title">
          <div className="kicker">Records</div>
          <h1>Hall of Fame</h1>
        </div>
      </div>
      <div className="scroll">
        {!s || !r ? (
          <div className="muted pad">Start a season to set some records.</div>
        ) : (
          <>
            <div className="section">
              <div className="kicker">Your records</div>
              <div className="panel">
                <div className="lb-row">
                  <span className="nm">Biggest collect</span>
                  <b className="gold">{r.biggestPayout ? money(r.biggestPayout.amount, true) : '—'}</b>
                </div>
                {r.biggestPayout && (
                  <div className="faint" style={{ padding: '0 12px 8px', fontSize: 12.5 }}>
                    {BET_LABEL[r.biggestPayout.type]} on {r.biggestPayout.horse} in the {r.biggestPayout.race}, season {r.biggestPayout.season}
                  </div>
                )}
                <div className="lb-row">
                  <span className="nm">Longest-priced winner</span>
                  <b>{r.longestWinner ? oddsText(r.longestWinner.odds) : '—'}</b>
                </div>
                {r.longestWinner && (
                  <div className="faint" style={{ padding: '0 12px 8px', fontSize: 12.5 }}>
                    {r.longestWinner.horse}, {r.longestWinner.race}
                  </div>
                )}
                <div className="lb-row">
                  <span className="nm">Best day</span>
                  <b className={r.bestDay && r.bestDay.profit > 0 ? 'pos' : ''}>{r.bestDay ? signed(r.bestDay.profit) : '—'}</b>
                </div>
                {r.bestDay && (
                  <div className="faint" style={{ padding: '0 12px 8px', fontSize: 12.5 }}>
                    {r.bestDay.venue}, season {r.bestDay.season} day {r.bestDay.day + 1}
                  </div>
                )}
                <div className="lb-row">
                  <span className="nm">Exactas hit</span>
                  <b>{r.exactas}</b>
                </div>
                <div className="lb-row">
                  <span className="nm">Trifectas hit</span>
                  <b>{r.trifectas}</b>
                </div>
                <div className="lb-row">
                  <span className="nm">Return on every dollar bet</span>
                  <b>{r.wagered ? `${Math.round((r.returned / r.wagered) * 100)}¢` : '—'}</b>
                </div>
              </div>
            </div>
            <div className="section">
              <div className="kicker">Seasons</div>
              {s.hall.length === 0 ? (
                <div className="muted" style={{ fontSize: 13, margin: '0 4px' }}>
                  Finish a season and it goes up on the wall.
                </div>
              ) : (
                <div className="panel">
                  {[...s.hall].reverse().map((h) => (
                    <div key={h.season} className="lb-row" style={{ alignItems: 'flex-start' }}>
                      <span className="rk">{h.season}</span>
                      <span className="nm">
                        Derby: {h.derbyWinner}
                        <div className="faint" style={{ fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 500 }}>
                          Horse of the year {h.horseOfYear}
                          {h.bestHit > 0 ? ` · best collect ${money(h.bestHit, true)}` : ''}
                        </div>
                      </span>
                      <b className={h.netWorth >= h.start ? 'pos' : 'neg'}>{money(h.netWorth)}</b>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
