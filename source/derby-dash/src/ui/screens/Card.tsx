// Race day: the venue, the conditions, your money, and the six races on today's card.
import { useMemo } from 'react';
import { DAYS, dayDone, isOfficial, netWorth, nextRace, tableMax, ticketsFor, venueToday } from '../../engine/state';
import { paintPostcard } from '../../game/postcard';
import { audio } from '../../game/audio';
import { useGame } from '../game';
import { Cloth, Icon, money, Painted, signed } from '../kit';
import { agesText, distShort, GOING, grade, raceTitle, SURFACE, WEATHER, WEATHER_ICON } from '../fmt';
import { closeDay } from './dayEnd';

export function Card() {
  const g = useGame();
  const s = g.save!;
  const venue = venueToday(s);
  const card = s.card;
  const next = nextRace(s);
  const done = dayDone(s);
  const first = card[0];
  const derbyDay = s.day === DAYS - 1;
  const pl = useMemo(() => {
    const led = s.ledger.find((l) => l.day === s.day);
    return led ? led.returned - led.wagered : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, g.ver]);
  const pending = s.tickets.filter((t) => !isOfficial(s, t.race)).reduce((a, t) => a + t.cost, 0);

  const open = (id: string) => {
    audio.unlock();
    audio.tick();
    g.go(isOfficial(s, id) ? { s: 'result', id } : { s: 'race', id });
  };

  const moneyBlock = (
    <>
      <div className="money-strip">
        <div>
          <small>Bankroll</small>
          <b className="gold">{money(s.bankroll)}</b>
        </div>
        <div>
          <small>Today</small>
          <b className={pl > 0 ? 'pos' : pl < 0 ? 'neg' : ''}>{signed(pl)}</b>
        </div>
        <div>
          <small>{s.debt > 0 ? 'Owed' : 'Net worth'}</small>
          <b className={s.debt > 0 ? 'neg' : ''}>{money(s.debt > 0 ? s.debt : netWorth(s))}</b>
        </div>
      </div>
      {pending > 0 && (
        <div className="faint" style={{ margin: '6px 16px 0', fontSize: 12.5 }}>
          {money(pending)} riding on tickets
        </div>
      )}
    </>
  );

  const cta = done ? (
    <button className="btn primary" onClick={() => closeDay(g)}>
      {derbyDay ? 'Close the season' : 'Close the day'}
    </button>
  ) : next ? (
    <button className="btn primary" onClick={() => open(next.id)}>
      Race {next.num}: {raceTitle(next)}
    </button>
  ) : null;

  const leaders = Object.values(s.world.horses)
    .filter((h) => !h.retired && h.age === 3 && h.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, 8);

  return (
    <div className="screen card-screen">
      <div className="scroll">
        <div className="postcard">
          <Painted paint={(cv) => paintPostcard(cv, venue.id, first?.weather ?? 'clear', first?.surface ?? 'dirt')} deps={[venue.id, first?.weather, s.season, s.day]} />
          <div className="top-row">
            <button className="icon-btn" onClick={() => g.go({ s: 'title' })} aria-label="Menu">
              <Icon name="back" />
            </button>
            <div style={{ flex: 1 }} />
            <button className="icon-btn" onClick={() => g.go({ s: 'season' })} aria-label="Season">
              <Icon name="calendar" />
            </button>
            <button className="icon-btn" onClick={() => g.go({ s: 'settings' })} aria-label="Settings">
              <Icon name="gear" />
            </button>
          </div>
          <div className="over">
            <div className="day">
              {derbyDay ? 'Derby Day' : `Race day ${s.day + 1} of ${DAYS}`} · Season {s.season}
            </div>
            <h1>{venue.name}</h1>
            <div className="conditions">
              {first && (
                <>
                  <span className="chip">
                    {WEATHER_ICON[first.weather]} {WEATHER[first.weather]}
                  </span>
                  <span className="chip">Dirt {GOING[card.find((r) => r.surface === 'dirt')?.going ?? first.going]}</span>
                  {card.some((r) => r.surface === 'turf') && <span className="chip">Turf {GOING[card.find((r) => r.surface === 'turf')!.going]}</span>}
                  <span className="chip">Limit {money(tableMax(s))}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {!g.wide && moneyBlock}

        <div className="card-body">
          <div className="card-main">
            <div className="section">
              <div className="kicker">
                <span>Today's card</span>
                <span>{venue.tagline.split('.')[0]}</span>
              </div>
              <div className="race-list">
                {card.map((r) => {
                  const off = isOfficial(s, r.id);
                  const res = s.results[r.id];
                  const mine = ticketsFor(s, r.id);
                  const back = mine.reduce((a, t) => a + (t.payout ?? 0), 0);
                  const cost = mine.reduce((a, t) => a + t.cost, 0);
                  const isNext = next?.id === r.id;
                  const gr = grade(r);
                  const winner = res ? s.world.horses[res.order[0].horse] : null;
                  return (
                    <button key={r.id} className={`race-row${isNext ? ' next' : ''}${off ? ' done' : ''}`} onClick={() => open(r.id)} disabled={r.entries.length < 2}>
                      <div className="rn">
                        <b>{r.num}</b>
                        <small>{r.post}</small>
                      </div>
                      <div className="body">
                        <h3>{raceTitle(r)}</h3>
                        <div className="meta">
                          {gr && (
                            <span className={`chip${r.cls === 'g1' ? ' g1' : ''}`} style={{ padding: '1px 6px', fontSize: 12, marginRight: 6 }}>
                              {gr}
                            </span>
                          )}
                          {distShort(r.dist)} {SURFACE[r.surface]} · {agesText(r)} · {money(r.purse)}
                        </div>
                        {off && res && winner ? (
                          <div className="res">
                            <Cloth post={res.order[0].post} size="sm" />
                            <span style={{ fontWeight: 600 }}>{winner.name}</span>
                            <span className="faint">{money(res.payouts.win[0].pays, true)}</span>
                          </div>
                        ) : (
                          <div className="res faint">
                            {r.entries.length} runners{r.points.length ? ` · Derby points ${r.points.join('-')}` : ''}
                          </div>
                        )}
                      </div>
                      <div className="side">
                        {off ? <span className="badge off">Official</span> : isNext ? <span className="badge live">Bet</span> : <span className="badge">{g.oddsReady(r.id) ? 'Open' : '···'}</span>}
                        {cost > 0 && (
                          <span className={off ? (back > 0 ? 'pos' : 'neg') : 'gold'} style={{ fontSize: 16 }}>
                            {off ? signed(back - cost) : money(cost)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          {g.wide && (
            <aside className="card-side">
              {moneyBlock}
              <div className="side-cta">{cta}</div>
              {leaders.length > 0 && (
                <div className="section">
                  <div className="kicker">
                    <span>Road to the Crown Derby</span>
                    <span>Points</span>
                  </div>
                  <div className="panel">
                    {leaders.map((h, i) => (
                      <div key={h.id} className="lb-row">
                        <span className="rk">{i + 1}</span>
                        <span className="nm">{h.name}</span>
                        <b>{h.points}</b>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="section faint" style={{ fontSize: 13, lineHeight: 1.5 }}>
                {venue.tagline}
              </div>
            </aside>
          )}
        </div>
      </div>
      {!g.wide && <div className="bar">{cta}</div>}
    </div>
  );
}
