// The season at a glance: the calendar, the road to the Derby, your record.
import { CALENDAR, venueOf } from '../../content/venues';
import { DAYS, netWorth } from '../../engine/state';
import { useGame } from '../game';
import { Icon, money, signed } from '../kit';

export function Season() {
  const g = useGame();
  const s = g.save!;
  const leaders = Object.values(s.world.horses)
    .filter((h) => !h.retired && h.age === 3)
    .sort((a, b) => b.points - a.points || b.earnings - a.earnings)
    .slice(0, 14);
  const r = s.records;
  return (
    <div className="screen page">
      <div className="top">
        <button className="icon-btn" onClick={g.back} aria-label="Back">
          <Icon name="back" />
        </button>
        <div className="title">
          <div className="kicker">The Crown Circuit</div>
          <h1>Season {s.season}</h1>
        </div>
        <div className="bank">
          <small>Net worth</small>
          <b>{money(netWorth(s))}</b>
        </div>
      </div>
      <div className="scroll">
        <div className="section">
          <div className="kicker">Calendar</div>
          <div className="cal">
            {Array.from({ length: DAYS }, (_, d) => {
              const v = venueOf(CALENDAR[d]);
              const led = s.ledger.find((l) => l.day === d);
              const pl = led ? led.returned - led.wagered : null;
              return (
                <div key={d} className={`${d === s.day ? 'today' : ''}${d === DAYS - 1 ? ' derby' : ''}`}>
                  <div className="d">{d === DAYS - 1 ? 'DERBY' : `DAY ${d + 1}`}</div>
                  <div className="v">{v.name}</div>
                  {pl !== null && d < s.day ? <div className={`pl ${pl > 0 ? 'pos' : pl < 0 ? 'neg' : 'faint'}`}>{led!.wagered ? signed(pl) : '—'}</div> : d === s.day ? <div className="pl gold">Today</div> : null}
                </div>
              );
            })}
          </div>
        </div>
        <div className="section">
          <div className="kicker">
            <span>Road to the Crown Derby</span>
            <span>Points</span>
          </div>
          <div className="panel">
            {leaders.map((h, i) => (
              <div key={h.id} className="lb-row">
                <span className="rk">{i + 1}</span>
                <span className="nm">
                  {h.name}
                  {h.look.star && <span className="gold" style={{ fontSize: 12, marginLeft: 5 }}>★</span>}
                </span>
                <span className="faint" style={{ fontSize: 12 }}>
                  {h.history.filter((p) => p.season === s.season).length} starts
                </span>
                <b style={{ minWidth: 34, textAlign: 'right' }}>{h.points}</b>
              </div>
            ))}
          </div>
          <div className="faint" style={{ margin: '6px 4px 0', fontSize: 12 }}>
            The top 14 three-year-olds by points run in the Derby on day 12.
          </div>
        </div>
        <div className="section">
          <div className="kicker">Your record</div>
          <div className="stat-grid">
            <div>
              <b>{r.tickets}</b>
              <small>Tickets</small>
            </div>
            <div>
              <b>{r.winners}</b>
              <small>Cashed</small>
            </div>
            <div>
              <b>{money(r.wagered)}</b>
              <small>Bet</small>
            </div>
            <div>
              <b>{money(r.returned)}</b>
              <small>Collected</small>
            </div>
          </div>
          {s.debt > 0 && (
            <div className="muted" style={{ margin: '8px 4px 0', fontSize: 13 }}>
              Owed to the bailout desk: {money(s.debt)} ({s.loans} loan{s.loans === 1 ? '' : 's'} this season).
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
