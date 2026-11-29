// Official: the order of finish, margins, the payouts, your tickets.
import { useEffect, useRef, useState } from 'react';
import { oddsText } from '../../engine/odds';
import { dayDone, nextRace, raceById, ticketsFor } from '../../engine/state';
import { audio } from '../../game/audio';
import { useGame } from '../game';
import { Cloth, Icon, money, ordinal, signed, Silks } from '../kit';
import { BET_LABEL, marginShort, raceTime, raceTitle } from '../fmt';
import { HorseSheet } from './HorseSheet';
import { closeDay } from './dayEnd';

export function Result({ id }: { id: string }) {
  const g = useGame();
  const s = g.save!;
  const spec = raceById(s, id);
  const res = s.results[id];
  const [all, setAll] = useState(false);
  const [sheet, setSheet] = useState<string | null>(null);
  const played = useRef(false);
  const mine = spec ? ticketsFor(s, id) : [];
  const cost = mine.reduce((a, t) => a + t.cost, 0);
  const back = mine.reduce((a, t) => a + (t.payout ?? 0), 0);
  const fresh = g.official.has(id);

  useEffect(() => {
    if (played.current || !fresh || !mine.length) return;
    played.current = true;
    if (back > 0) {
      audio.chime();
      setTimeout(() => audio.cash(), 600);
    } else audio.tear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!spec || !res) return null;
  const pays = res.payouts;
  const order = all || g.wide ? res.order : res.order.slice(0, 4);
  const next = nextRace(s);
  const done = dayDone(s);
  const winner = s.world.horses[res.order[0].horse];
  const repay = back > 0 && s.debt > 0;

  return (
    <div className="screen">
      <div className="top">
        <button className="icon-btn" onClick={() => g.go({ s: 'card' }, true)} aria-label="Race day">
          <Icon name="back" />
        </button>
        <div className="title">
          <div className="kicker">Race {spec.num} · result</div>
          <h1>{raceTitle(spec)}</h1>
        </div>
        <div className="bank">
          <small>Bankroll</small>
          <b>{money(s.bankroll)}</b>
        </div>
      </div>
      <div className="scroll">
        {g.wide ? (
          <div className="result-split">
            <div className="result-main">
              <div className="official">
                <b>Official</b>
                <span style={{ flex: 1 }}>{res.photo ? 'after a photo' : winner.name}</span>
                <span>{raceTime(res.fractions[res.fractions.length - 1])}</span>
              </div>

              <div className="section" style={{ margin: '14px 0 0' }}>
                <div className="pay-head kicker">
                  <span />
                  <span />
                  <span>Order of finish</span>
                  <span className="cols">
                    <span>Win</span>
                    <span>Place</span>
                    <span>Show</span>
                  </span>
                </div>
                {order.map((f, k) => {
                  const h = s.world.horses[f.horse];
                  const w = pays.win.find((x) => x.post === f.post)?.pays;
                  const p = pays.place.find((x) => x.post === f.post)?.pays;
                  const sh = pays.show.find((x) => x.post === f.post)?.pays;
                  const margin = k === 0 ? null : f.beaten - res.order[k - 1].beaten;
                  return (
                    <button key={f.post} className="fin-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setSheet(f.horse)}>
                      <span className="ps">{f.pos}</span>
                      <Cloth post={f.post} />
                      <span style={{ minWidth: 0 }}>
                        <span className="nm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Silks look={s.world.owners[h.owner] ?? h.look} size={22} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name}</span>
                        </span>
                        <span className="sm">
                          {k === 0 ? `${f.comment}` : `${marginShort(margin ?? 0)} · ${f.comment}`} · {oddsText(res.odds[f.post])} · DF {f.fig}
                        </span>
                      </span>
                      <span className="pays">
                        <span className="gold">{w ? w.toFixed(2) : ''}</span>
                        <span>{p ? p.toFixed(2) : ''}</span>
                        <span>{sh ? sh.toFixed(2) : ''}</span>
                      </span>
                    </button>
                  );
                })}
                {res.order.length > 4 && !g.wide && (
                  <button className="faint" style={{ padding: '10px 14px', fontSize: 13 }} onClick={() => setAll(!all)}>
                    {all ? 'Show the top four' : `Show all ${res.order.length} finishers`}
                  </button>
                )}
                {pays.exacta && (
                  <div className="exotic">
                    <span>$2 Exacta {pays.exacta.combo.join('-')}</span>
                    <b>{money(pays.exacta.pays, true)}</b>
                  </div>
                )}
                {pays.trifecta && (
                  <div className="exotic">
                    <span>$2 Trifecta {pays.trifecta.combo.join('-')}</span>
                    <b>{money(pays.trifecta.pays, true)}</b>
                  </div>
                )}
                <div className="faint" style={{ padding: '8px 14px', fontSize: 12.5 }}>
                  Fractions {res.fractions.slice(0, -1).map(raceTime).join(', ')} · final {raceTime(res.fractions[res.fractions.length - 1])}
                </div>
              </div>
            </div>
            <aside className="result-side">
              {mine.length > 0 && (
                <div className={`big-result${back > 0 ? ' up' : ''}`}>
                  <div className="kicker">{back > 0 ? 'Collect' : 'Your tickets'}</div>
                  <b className={back > cost ? 'pos' : back > 0 ? 'gold' : 'neg'}>{back > 0 ? money(back, true) : signed(-cost)}</b>
                  <div className="muted">
                    {back > 0 ? `on ${money(cost)} bet · ${signed(back - cost)}` : 'Not this time.'}
                    {repay ? ' · a quarter went to the bailout desk' : ''}
                  </div>
                </div>
              )}

              {mine.length > 0 && (
                <div className="section">
                  <div className="kicker">Your tickets</div>
                  <div className="tickets">
                    {mine.map((t) => (
                      <div key={t.id} className={`ticket${(t.payout ?? 0) > 0 ? ' won' : ' lost'}`}>
                        <div className="tk-main">
                          <div className="tk-type">
                            {money(t.base)} {BET_LABEL[t.type]}
                            {t.box ? ' box' : ''}
                          </div>
                          <div className="tk-picks">{t.box ? t.picks.flat().join(', ') : t.picks.map((l) => l.join(',')).join(' / ')}</div>
                        </div>
                        <div className="tk-amt">{(t.payout ?? 0) > 0 ? money(t.payout!, true) : '—'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {mine.length === 0 && (
                <div className="faint" style={{ margin: '12px 16px 0', fontSize: 13 }}>
                  {winner.name} paid {money(pays.win[0].pays, true)} to win. You sat this one out.
                </div>
              )}
              {res.order.some((f) => mine.length && ticketsFor(s, id).some((t) => t.picks.flat().includes(f.post))) && (
                <div className="faint" style={{ margin: '10px 16px 0', fontSize: 12.5 }}>
                  {[...new Set(mine.flatMap((t) => t.picks.flat()))]
                    .map((p) => {
                      const f = res.order.find((x) => x.post === p);
                      return f ? `${s.world.horses[f.horse].name} ${ordinal(f.pos)}` : '';
                    })
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              )}
              <div className="side-cta">
                {fresh && (
                  <button className="btn" style={{ flex: '0 0 auto' }} onClick={() => g.go({ s: 'watch', id, replay: true })} aria-label="Replay">
                    <Icon name="replay" /> Replay
                  </button>
                )}
                {done ? (
                  <button className="btn primary" onClick={() => closeDay(g)}>
                    {s.day === 11 ? 'Close the season' : 'Close the day'}
                  </button>
                ) : next ? (
                  <button className="btn primary" onClick={() => g.go({ s: 'race', id: next.id }, true)}>
                    Race {next.num} <Icon name="chev" />
                  </button>
                ) : (
                  <button className="btn primary" onClick={() => g.go({ s: 'card' }, true)}>
                    Race day
                  </button>
                )}
              </div>
            </aside>
          </div>
        ) : (
          <>
            <div className="official">
              <b>Official</b>
              <span style={{ flex: 1 }}>{res.photo ? 'after a photo' : winner.name}</span>
              <span>{raceTime(res.fractions[res.fractions.length - 1])}</span>
            </div>

            {mine.length > 0 && (
              <div className={`big-result${back > 0 ? ' up' : ''}`}>
                <div className="kicker">{back > 0 ? 'Collect' : 'Your tickets'}</div>
                <b className={back > cost ? 'pos' : back > 0 ? 'gold' : 'neg'}>{back > 0 ? money(back, true) : signed(-cost)}</b>
                <div className="muted">
                  {back > 0 ? `on ${money(cost)} bet · ${signed(back - cost)}` : 'Not this time.'}
                  {repay ? ' · a quarter went to the bailout desk' : ''}
                </div>
              </div>
            )}

            <div className="section" style={{ margin: '14px 0 0' }}>
              <div className="pay-head kicker">
                <span />
                <span />
                <span>Order of finish</span>
                <span className="cols">
                  <span>Win</span>
                  <span>Place</span>
                  <span>Show</span>
                </span>
              </div>
              {order.map((f, k) => {
                const h = s.world.horses[f.horse];
                const w = pays.win.find((x) => x.post === f.post)?.pays;
                const p = pays.place.find((x) => x.post === f.post)?.pays;
                const sh = pays.show.find((x) => x.post === f.post)?.pays;
                const margin = k === 0 ? null : f.beaten - res.order[k - 1].beaten;
                return (
                  <button key={f.post} className="fin-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setSheet(f.horse)}>
                    <span className="ps">{f.pos}</span>
                    <Cloth post={f.post} />
                    <span style={{ minWidth: 0 }}>
                      <span className="nm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Silks look={s.world.owners[h.owner] ?? h.look} size={22} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name}</span>
                      </span>
                      <span className="sm">
                        {k === 0 ? `${f.comment}` : `${marginShort(margin ?? 0)} · ${f.comment}`} · {oddsText(res.odds[f.post])} · DF {f.fig}
                      </span>
                    </span>
                    <span className="pays">
                      <span className="gold">{w ? w.toFixed(2) : ''}</span>
                      <span>{p ? p.toFixed(2) : ''}</span>
                      <span>{sh ? sh.toFixed(2) : ''}</span>
                    </span>
                  </button>
                );
              })}
              {res.order.length > 4 && !g.wide && (
                <button className="faint" style={{ padding: '10px 14px', fontSize: 13 }} onClick={() => setAll(!all)}>
                  {all ? 'Show the top four' : `Show all ${res.order.length} finishers`}
                </button>
              )}
              {pays.exacta && (
                <div className="exotic">
                  <span>$2 Exacta {pays.exacta.combo.join('-')}</span>
                  <b>{money(pays.exacta.pays, true)}</b>
                </div>
              )}
              {pays.trifecta && (
                <div className="exotic">
                  <span>$2 Trifecta {pays.trifecta.combo.join('-')}</span>
                  <b>{money(pays.trifecta.pays, true)}</b>
                </div>
              )}
              <div className="faint" style={{ padding: '8px 14px', fontSize: 12.5 }}>
                Fractions {res.fractions.slice(0, -1).map(raceTime).join(', ')} · final {raceTime(res.fractions[res.fractions.length - 1])}
              </div>
            </div>

            {mine.length > 0 && (
              <div className="section">
                <div className="kicker">Your tickets</div>
                <div className="tickets">
                  {mine.map((t) => (
                    <div key={t.id} className={`ticket${(t.payout ?? 0) > 0 ? ' won' : ' lost'}`}>
                      <div className="tk-main">
                        <div className="tk-type">
                          {money(t.base)} {BET_LABEL[t.type]}
                          {t.box ? ' box' : ''}
                        </div>
                        <div className="tk-picks">{t.box ? t.picks.flat().join(', ') : t.picks.map((l) => l.join(',')).join(' / ')}</div>
                      </div>
                      <div className="tk-amt">{(t.payout ?? 0) > 0 ? money(t.payout!, true) : '—'}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {mine.length === 0 && (
              <div className="faint" style={{ margin: '12px 16px 0', fontSize: 13 }}>
                {winner.name} paid {money(pays.win[0].pays, true)} to win. You sat this one out.
              </div>
            )}
            {res.order.some((f) => mine.length && ticketsFor(s, id).some((t) => t.picks.flat().includes(f.post))) && (
              <div className="faint" style={{ margin: '10px 16px 0', fontSize: 12.5 }}>
                {[...new Set(mine.flatMap((t) => t.picks.flat()))]
                  .map((p) => {
                    const f = res.order.find((x) => x.post === p);
                    return f ? `${s.world.horses[f.horse].name} ${ordinal(f.pos)}` : '';
                  })
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
          </>
        )}
      </div>
      {!g.wide && (
        <div className="bar">
          {fresh && (
            <button className="btn" style={{ flex: '0 0 auto' }} onClick={() => g.go({ s: 'watch', id, replay: true })} aria-label="Replay">
              <Icon name="replay" /> Replay
            </button>
          )}
          {done ? (
            <button className="btn primary" onClick={() => closeDay(g)}>
              {s.day === 11 ? 'Close the season' : 'Close the day'}
            </button>
          ) : next ? (
            <button className="btn primary" onClick={() => g.go({ s: 'race', id: next.id }, true)}>
              Race {next.num} <Icon name="chev" />
            </button>
          ) : (
            <button className="btn primary" onClick={() => g.go({ s: 'card' }, true)}>
              Race day
            </button>
          )}
        </div>
      )}
      {sheet && <HorseSheet horse={s.world.horses[sheet]} odds={null} onClose={() => setSheet(null)} />}
    </div>
  );
}
