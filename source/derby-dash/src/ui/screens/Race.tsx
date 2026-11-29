// The program for one race: conditions, the tote board, the field with live odds, your tickets.
// Phones: the field, with the bet slip as a sheet. Desktop: the field as a wide table, the slip
// always open beside it.
import { useEffect, useRef, useState } from 'react';
import { boardAt, oddsText } from '../../engine/odds';
import { cancelTicket, canBorrow, isOfficial, liveOdds, raceById, runOfficial, takeLoan, LOAN, MAX_LOANS, ticketsFor } from '../../engine/state';
import type { BetType } from '../../engine/types';
import { audio } from '../../game/audio';
import { useGame } from '../game';
import { Cloth, Icon, money, Silks } from '../kit';
import { agesText, BET_LABEL, bestFig, furlongs, GOING, grade, lastRuns, personName, raceTitle, record, recordText, style, SURFACE, WEATHER, WEATHER_ICON } from '../fmt';
import { venueOf } from '../../content/venues';
import { BetSlip, SlipBody } from './BetSlip';
import { HorseSheet } from './HorseSheet';

/** How far the betting has run toward post time (0 windows open, 1 post), from when you arrived. */
export function tauFor(opened: number | undefined, now: number) {
  return Math.min(0.92, 0.1 + (now - (opened ?? now)) / 80000);
}

export function Race({ id }: { id: string }) {
  const g = useGame();
  const s = g.save!;
  const spec = raceById(s, id);
  const [now, setNow] = useState(() => Date.now());
  const [slip, setSlip] = useState<{ type: BetType; post?: number } | null>(null);
  const [pick, setPick] = useState<{ type: BetType; post?: number; n: number }>({ type: 'win', n: 0 });
  const [sheet, setSheet] = useState<number | null>(null);
  const prevOdds = useRef<number[]>([]);
  const wide = g.wide;

  useEffect(() => {
    void g.ensureOdds(id);
    if (!g.opened.has(id)) g.opened.set(id, Date.now());
    const t = setInterval(() => setNow(Date.now()), 2400);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!spec) return null;
  const ready = !!s.totes[id];
  const tau = tauFor(g.opened.get(id), now);
  const odds = ready ? liveOdds(s, id, tau) : spec.entries.map((e) => e.ml || 0);
  const fav = odds.indexOf(Math.min(...odds));
  const changed = odds.map((o, i) => prevOdds.current.length === odds.length && oddsText(o) !== oddsText(prevOdds.current[i]));
  prevOdds.current = odds;
  const pool = ready ? boardAt(s.totes[id], tau).pool : 0;
  const mtp = Math.max(1, Math.round(12 * (1 - tau)));
  const mine = ticketsFor(s, id);
  const minePosts = new Set(mine.flatMap((t) => t.picks.flat()));
  const venue = venueOf(spec.venue);
  const gr = grade(spec);
  const official = isOfficial(s, id);

  const betOn = (post?: number) => {
    if (wide) setPick((p) => ({ type: 'win', post, n: p.n + 1 }));
    else setSlip({ type: 'win', post });
  };

  const goToPost = () => {
    if (!ready || official) return;
    audio.unlock();
    audio.tick();
    if (g.settings.caller) audio.primeVoice();
    const off = runOfficial(s, id);
    g.official.set(id, off);
    g.commit();
    g.go({ s: 'watch', id }, true);
  };

  const tickets = mine.length > 0 && (
    <div className="section">
      <div className="kicker">
        <span>Your tickets</span>
        <span>{money(mine.reduce((a, t) => a + t.cost, 0))}</span>
      </div>
      <div className="tickets">
        {mine.map((t) => (
          <div key={t.id} className="ticket">
            <div className="tk-main">
              <div className="tk-type">
                {money(t.base)} {BET_LABEL[t.type]}
                {t.box ? ' box' : ''}
              </div>
              <div className="tk-picks">{t.box ? t.picks.flat().join(', ') : t.picks.map((l) => l.join(',')).join(' / ')}</div>
              {t.combos > 1 && <div className="tk-sub">{t.combos} combinations</div>}
            </div>
            <div className="tk-amt">{money(t.cost)}</div>
            <button
              className="x"
              aria-label="Cancel ticket"
              onClick={() => {
                cancelTicket(s, t.id);
                audio.tear();
                g.commit();
              }}
            >
              <Icon name="close" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const loan = canBorrow(s) && (
    <div className="section">
      <div className="panel pad" style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>You're tapped out.</div>
        <div className="muted" style={{ fontSize: 13, marginBottom: 10 }}>
          The bailout desk will lend you {money(LOAN)} ({MAX_LOANS - s.loans} left this season). A quarter of every collect goes back until it's paid.
        </div>
        <button
          className="btn small primary"
          onClick={() => {
            takeLoan(s);
            audio.cash();
            g.commit();
            g.toast(`${money(LOAN)} from the bailout desk`);
          }}
        >
          Take {money(LOAN)}
        </button>
      </div>
    </div>
  );

  const postButton = (
    <button className="btn go" onClick={goToPost} disabled={!ready}>
      {ready ? 'Go to post' : 'Opening the windows…'}
    </button>
  );

  return (
    <div className="screen race-screen">
      <div className="top">
        <button className="icon-btn" onClick={g.back} aria-label="Back">
          <Icon name="back" />
        </button>
        <div className="title">
          <div className="kicker">
            Race {spec.num} · {venue.name} · {spec.post}
          </div>
          <h1>{raceTitle(spec)}</h1>
        </div>
        <div className="bank">
          <small>Bankroll</small>
          <b>{money(s.bankroll)}</b>
        </div>
      </div>
      <div className="race-split">
        <div className="scroll">
          <div className="race-headline">
            <div className="race-head">
              <div className="sub">
                {gr && <span className={`chip${spec.cls === 'g1' ? ' g1' : ' hot'}`}>{gr}</span>}
                <span className="chip">{furlongs(spec.dist)}</span>
                <span className="chip">
                  {SURFACE[spec.surface]} · {GOING[spec.going]}
                </span>
                <span className="chip">
                  {WEATHER_ICON[spec.weather]} {WEATHER[spec.weather]}
                </span>
                <span className="chip">{agesText(spec)}</span>
                <span className="chip">Purse {money(spec.purse)}</span>
                {spec.points.length > 0 && <span className="chip hot">Derby points {spec.points.join('-')}</span>}
              </div>
            </div>

            <div className="tote">
              <div className="mtp">
                <b>{ready ? mtp : '–'}</b>
                <small>MTP</small>
              </div>
              <div className="pool">
                <div className="kicker" style={{ fontSize: 10.5 }}>
                  Win pool
                </div>
                <b>{ready ? money(pool) : 'Opening…'}</b>
              </div>
              <div className="faint" style={{ fontSize: 11.5, textAlign: 'right', maxWidth: 120 }}>
                Odds move until post. Yours lock at the final odds.
              </div>
            </div>
          </div>

          <div className="section field" style={{ margin: '14px 0 0' }}>
            <div className="kicker field-head" style={{ margin: '0 16px 6px' }}>
              <span>The field</span>
              {wide && (
                <span className="field-cols">
                  <span>Style</span>
                  <span>Record</span>
                  <span>Last DF</span>
                  <span>Best DF</span>
                </span>
              )}
              <span>Odds · ML</span>
            </div>
            <div>
              {spec.entries.map((e, i) => {
                const h = s.world.horses[e.horse];
                const runs = lastRuns(h, 5);
                return (
                  <div key={e.post} className={`runner${wide && pick.post === e.post ? ' picked' : ''}`}>
                    <button className="row" style={{ flex: 1, minWidth: 0, textAlign: 'left' }} onClick={() => setSheet(i)}>
                      <Cloth post={e.post} mine={minePosts.has(e.post)} />
                      <Silks look={s.world.owners[h.owner] ?? h.look} size={34} />
                      <div className="who">
                        <div className="nm">
                          {h.name}
                          {h.look.star && <span className="star">★</span>}
                        </div>
                        <div className="info">
                          {personName(s.world, 'jockeys', e.jockey)} · {personName(s.world, 'trainers', h.trainer)}
                        </div>
                        <div className="form">
                          {runs.length ? (
                            runs.map((p, k) => (
                              <span key={k} className={`fig${p.finish === 1 ? ' w' : p.finish <= 3 ? ' p' : ''}`}>
                                {p.finish}
                              </span>
                            ))
                          ) : (
                            <span className="fig">first start</span>
                          )}
                          {runs[0] && !wide && (
                            <span className="fig" style={{ marginLeft: 4 }}>
                              DF {runs[0].fig}
                            </span>
                          )}
                        </div>
                      </div>
                      {wide && (
                        <span className="field-cols stats">
                          <span>{style(h)}</span>
                          <span>{recordText(record(h))}</span>
                          <span className="num">{runs[0]?.fig ?? '—'}</span>
                          <span className="num">{bestFig(h) ?? '—'}</span>
                        </span>
                      )}
                    </button>
                    <button className="odds" onClick={() => betOn(e.post)} aria-label={`Bet on ${h.name}`}>
                      <b className={`${i === fav ? 'fav' : ''}${changed[i] ? ' tick' : ''}`}>{ready ? oddsText(odds[i]) : '–'}</b>
                      <small>ML {e.ml ? oddsText(e.ml) : '–'}</small>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          {!wide && tickets}
          {!wide && loan}
        </div>
        {wide && (
          <aside className="race-side">
            <div className="slip-panel">
              <div className="slip-title">
                <h2>Bet slip</h2>
                <span className="muted num">R{spec.num}</span>
              </div>
              {ready ? (
                <SlipBody key={pick.n} raceId={id} odds={odds} initial={pick} onPlaced={() => setPick((p) => ({ type: p.type, n: p.n + 1 }))} />
              ) : (
                <div className="loading">
                  <div className="spinner" />
                  Opening the windows
                </div>
              )}
            </div>
            <div className="side-scroll">
              {tickets}
              {loan}
            </div>
            <div className="side-go">{postButton}</div>
          </aside>
        )}
      </div>
      {!wide && (
        <div className="bar">
          <button className="btn" onClick={() => betOn()} disabled={!ready}>
            <Icon name="ticket" /> Bet
          </button>
          {postButton}
        </div>
      )}
      {slip && !wide && <BetSlip raceId={id} odds={odds} initial={slip} onClose={() => setSlip(null)} />}
      {sheet !== null && (
        <HorseSheet
          horse={s.world.horses[spec.entries[sheet].horse]}
          entry={spec.entries[sheet]}
          odds={ready ? odds[sheet] : null}
          onClose={() => setSheet(null)}
          onBet={() => {
            const post = spec.entries[sheet].post;
            setSheet(null);
            betOn(post);
          }}
        />
      )}
    </div>
  );
}
