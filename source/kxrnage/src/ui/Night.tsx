// The night between fights: the map, and every kind of stop on it.
import { useCallback, useMemo, useState } from 'react';
import { card } from '../content/cards';
import { event as eventDef } from '../content/events';
import { foe as foeDef } from '../content/foes';
import { keepsake } from '../content/keepsakes';
import { buy, canUpgrade, choose, clockAt, eventChoiceAvailable, leaveEvent, leaveReward, leaveShop, nightDef, nodeById, pickCard, raiseCard, reachable, readCards, rest, sitWithCard, startBurn, takeKeepsake, travel, type MapNode, type Run } from '../engine/run';
import { NIGHTS } from '../content/nights';
import { POSITION_WHEN, POSITIONS, tarot } from '../content/tarot';
import { TarotArt, TarotFace } from './TarotFace';
import { themeFor } from '../art/city';
import { Engraving, CardFace } from './CardFace';
import { CardRead, upgradeChanges } from './CardRead';
import { verbed } from './Coach';
import { City } from './City';
import { sfx } from '../audio/sfx';
import type { Inst } from '../engine/types';

const KIND_LABEL: Record<string, string> = {
  fight: 'The dead',
  elite: 'A rival reader',
  shop: 'Botánica',
  diner: 'All-night diner',
  phone: 'Payphone',
  seance: 'Séance',
  boss: 'End of the line',
};

export function StopIcon({ kind }: { kind: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 24 24" className="stop-icon" aria-hidden>
      {kind === 'fight' && (
        <>
          <path {...p} d="M6 11 Q6 4 12 4 Q18 4 18 11 Q18 13 16 14 V17 H8 V14 Q6 13 6 11 Z" />
          <circle cx="9.5" cy="10.5" r="1.6" fill="currentColor" />
          <circle cx="14.5" cy="10.5" r="1.6" fill="currentColor" />
          <path {...p} d="M10 17 v2 M12 17 v2 M14 17 v2" />
        </>
      )}
      {kind === 'elite' && (
        <>
          <circle {...p} cx="12" cy="12" r="8" />
          <path {...p} d="M12 4.6 L16.4 17.9 L5 9.7 H19 L7.6 17.9 Z" />
        </>
      )}
      {kind === 'shop' && (
        <>
          <path {...p} d="M9 9 H15 V20 H9 Z" />
          <path d="M12 8 C10.4 6.4 11 5 12 3 C13 5 13.6 6.4 12 8 Z" fill="currentColor" />
        </>
      )}
      {kind === 'diner' && (
        <>
          <path {...p} d="M5 10 H16 V15 Q16 19 12 19 H9 Q5 19 5 15 Z" />
          <path {...p} d="M16 11 Q20 11 19.5 14 Q19 16 16 16" />
          <path {...p} d="M8 7 Q9 5.5 8 4 M12 7 Q13 5.5 12 4" />
        </>
      )}
      {kind === 'phone' && <path {...p} d="M5 9 Q4 6 7 5.5 L9 5.5 Q10 6 9.5 8 L9 9.5 Q12 11 15 9.5 L14.5 8 Q14 6 15 5.5 L17 5.5 Q20 6 19 9 Q16 15 12 15 Q8 15 5 9 Z M12 15 V19 M9 19 H15" />}
      {kind === 'seance' && (
        <>
          <path {...p} d="M3 12 Q12 4 21 12 Q12 20 3 12 Z" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </>
      )}
      {kind === 'boss' && (
        <>
          <path {...p} d="M4 13 Q4 6 12 6 Q20 6 20 13 Q20 16 17 17 L16 20 H8 L7 17 Q4 16 4 13 Z" />
          <path {...p} d="M5 8 L3 4 M19 8 L21 4" />
          <circle cx="9" cy="12" r="1.8" fill="currentColor" />
          <circle cx="15" cy="12" r="1.8" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

function Hud({ run, onDeck }: { run: Run; onDeck: () => void }) {
  return (
    <div className="hud">
      <div className="hud-nerve" title="Nerve">
        <span className="lbl">Nerve</span>
        <span className="val">
          {run.nerve}
          <small>/{run.maxNerve}</small>
        </span>
      </div>
      <div className="hud-cash" title="Cash">
        <span className="lbl">Cash</span>
        <span className="val">${run.cash}</span>
      </div>
      <button className="hud-deck" onClick={onDeck}>
        <span className="lbl">Deck</span>
        <span className="val">{run.deck.length}</span>
      </button>
      {run.keepsakes.length > 0 && (
        <div className="hud-keep">
          {run.keepsakes.map((k) => (
            <span key={k} className="keep-chip" title={`${keepsake(k)?.name}: ${keepsake(k)?.text}`}>
              {keepsake(k)?.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- the map

export function MapScreen({ run, onChange, onDeck }: { run: Run; onChange: () => void; onDeck: () => void }) {
  const n = nightDef(run.night);
  const rows = n.rows.length;
  const next = reachable(run);
  const [peek, setPeek] = useState<string | null>(null);
  const byRow = useMemo(() => {
    const r: MapNode[][] = Array.from({ length: rows }, () => []);
    for (const node of run.nodes) r[node.row].push(node);
    return r;
  }, [run.nodes, rows]);
  const W = 340;
  const rowH = 86;
  const H = rows * rowH + 40;
  const pos = (node: MapNode) => {
    const k = byRow[node.row].length;
    return { x: ((node.col + 0.5) / k) * (W - 60) + 30, y: 36 + node.row * rowH };
  };
  const here = run.at ? nodeById(run, run.at) : null;
  const go = (id: string) => {
    if (!next.includes(id)) {
      setPeek(id);
      return;
    }
    if (peek !== id) {
      setPeek(id);
      sfx('tap');
      return;
    }
    sfx('travel');
    travel(run, id);
    setPeek(null);
    onChange();
  };
  const peekNode = peek ? nodeById(run, peek) : null;
  return (
    <div className="screen map-screen">
      <City theme={here ? themeFor(here.place.name) : 'loop'} seed={run.path.length + 1} className="bg-city dim" />
      <div className="map-top">
        <div className="map-title">
          <span className="kicker">Night 1 · {n.title}</span>
          <span className="clock">{clockAt(run, here ? Math.min(rows - 1, here.row + 1) : 0)}</span>
        </div>
        <Hud run={run} onDeck={onDeck} />
        {run.notes.length > 0 && <div className="notes">{run.notes.join(' · ')}</div>}
      </div>
      <div className="map-scroll">
        <svg className="transit" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: W * 1.25 }}>
          {run.nodes.flatMap((node) =>
            node.next.map((to) => {
              const a = pos(node);
              const b = pos(nodeById(run, to));
              const walked = run.path.includes(node.id) && run.path.includes(to);
              const open = run.at === node.id && next.includes(to);
              return <line key={node.id + to} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={`track${walked ? ' walked' : ''}${open ? ' open' : ''}`} />;
            }),
          )}
          {!run.at &&
            byRow[0].map((node) => {
              const a = pos(node);
              return <line key={'start' + node.id} x1={a.x} y1={4} x2={a.x} y2={a.y} className="track open" />;
            })}
          {run.nodes.map((node) => {
            const a = pos(node);
            const isNext = next.includes(node.id);
            const visited = run.path.includes(node.id);
            const isHere = run.at === node.id;
            return (
              <g key={node.id} transform={`translate(${a.x} ${a.y})`} className={`stop k-${node.kind}${isNext ? ' next' : ''}${visited ? ' visited' : ''}${isHere ? ' here' : ''}${peek === node.id ? ' peek' : ''}`} onClick={() => go(node.id)}>
                <circle r={node.kind === 'boss' ? 20 : 15} className="disc" />
                <foreignObject x={node.kind === 'boss' ? -13 : -10} y={node.kind === 'boss' ? -13 : -10} width={node.kind === 'boss' ? 26 : 20} height={node.kind === 'boss' ? 26 : 20}>
                  <StopIcon kind={node.kind} />
                </foreignObject>
                <text y={node.kind === 'boss' ? 34 : 28} textAnchor="middle" className="place">
                  {node.place.name}
                </text>
              </g>
            );
          })}
          {byRow.map((_, r) => (
            <text key={r} x={4} y={36 + r * rowH + 4} className="row-clock">
              {clockAt(run, r).replace(' a.m.', 'a').replace(' p.m.', 'p')}
            </text>
          ))}
        </svg>
      </div>
      {peekNode && (
        <div className="peek">
          <div className="peek-kind">
            <StopIcon kind={peekNode.kind} />
            {KIND_LABEL[peekNode.kind]}
          </div>
          <div className="peek-place">{peekNode.place.name}</div>
          <div className="peek-what">
            {peekNode.foe ? foeDef(peekNode.foe).name : peekNode.kind === 'shop' ? peekNode.place.shop ?? 'A botánica' : peekNode.kind === 'diner' ? peekNode.place.diner ?? 'A diner' : peekNode.event ? eventDef(peekNode.event).title : ''}
          </div>
          {next.includes(peekNode.id) ? (
            <button className="btn primary" onClick={() => go(peekNode.id)}>
              Go
            </button>
          ) : (
            <div className="peek-no">{run.path.includes(peekNode.id) ? 'You’ve been here.' : 'Not from here.'}</div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- after a fight

export function RewardScreen({ run, onChange }: { run: Run; onChange: () => void }) {
  const rw = run.reward!;
  const done = rw.raised !== undefined && (rw.keepsakes.length === 0 || rw.tookKeepsake !== undefined);
  const [look, setLook] = useState<Inst | null>(null);
  const close = useCallback(() => setLook(null), []);
  return (
    <div className="screen stop reward">
      <City theme="loop" seed={run.path.length + 9} className="bg-city dim" still />
      <div className="stop-panel">
        <div className="kicker">After</div>
        <h1>The dead you put down</h1>
        <p className="lede">
          +${rw.cash}
          {rw.notes.length ? ` · ${rw.notes.join(' · ')}` : ''}
        </p>
        {rw.raised === undefined ? (
          <>
            <p className="muted">{verbed('Raise one of them into your deck. It fights for you from now on. Tap one to read it.')}</p>
            <div className="card-row">
              {rw.raise.map((c) => (
                <button
                  key={c.iid}
                  className="pick-card rising"
                  onClick={() => {
                    sfx('tap');
                    setLook(c);
                  }}
                >
                  <CardFace def={c.def} up={c.up} raised />
                </button>
              ))}
              {rw.raise.length === 0 && <p className="muted">Nothing left to raise.</p>}
            </div>
            <button
              className="btn"
              onClick={() => {
                raiseCard(run, null);
                onChange();
              }}
            >
              Leave them in the street
            </button>
          </>
        ) : (
          <p className="muted">{rw.raised ? `${card(rw.raised).name} gets up and follows you.` : 'You leave them where they fell.'}</p>
        )}
        {look && (
          <CardRead
            card={{ def: look.def, up: look.up, raised: true }}
            onClose={close}
            actions={[
              {
                label: 'Raise this one',
                primary: true,
                onClick: () => {
                  sfx('raise');
                  raiseCard(run, look.iid);
                  setLook(null);
                  onChange();
                },
              },
            ]}
          />
        )}
        {rw.keepsakes.length > 0 && rw.raised !== undefined && rw.tookKeepsake === undefined && (
          <>
            <p className="muted">He dropped something.</p>
            <div className="keep-row">
              {rw.keepsakes.map((k) => (
                <button
                  key={k}
                  className="keep-tile"
                  onClick={() => {
                    sfx('buy');
                    takeKeepsake(run, k);
                    onChange();
                  }}
                >
                  <KeepArt id={k} />
                  <b>{keepsake(k)!.name}</b>
                  <span>{keepsake(k)!.text}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {done && (
          <button
            className="btn primary"
            onClick={() => {
              leaveReward(run);
              onChange();
            }}
          >
            Back to the map
          </button>
        )}
      </div>
    </div>
  );
}

export function KeepArt({ id }: { id: string }) {
  const k = keepsake(id)!;
  return (
    <div className="keep-art">
      <Engraving d={{ ...card('runner'), art: { motif: k.motif, red: 'x' } }} />
    </div>
  );
}

// ---------------------------------------------------------------- the botánica

export function ShopScreen({ run, onChange }: { run: Run; onChange: () => void }) {
  const s = run.shop!;
  const node = run.at ? nodeById(run, run.at) : null;
  const [look, setLook] = useState<number | null>(null);
  const close = useCallback(() => setLook(null), []);
  const looking = look !== null ? s.items[look] : null;
  return (
    <div className="screen stop shop">
      <City theme="botanica" seed={run.path.length} className="bg-city dim" />
      <div className="stop-panel wide">
        <div className="kicker">{node?.place.name}</div>
        <h1>{node?.place.shop ?? 'Botánica'}</h1>
        <p className="lede">
          Candles, oils, saints, dirt from somewhere. You have <b>${run.cash}</b>.
        </p>
        <p className="muted">{verbed('Tap a card to read it before you buy.')}</p>
        <div className="shop-grid">
          {s.items.map((it, i) =>
            it.kind === 'card' || it.kind === 'tarot' ? (
              <button
                key={i}
                className={`shop-item${it.kind === 'tarot' ? ' tarot-item' : ''}${it.sold ? ' sold' : ''}${run.cash < it.price ? ' poor' : ''}`}
                disabled={it.sold}
                onClick={() => {
                  sfx('tap');
                  setLook(i);
                }}
              >
                {it.kind === 'tarot' ? <TarotFace id={it.id} /> : <CardFace def={it.id} />}
                <span className="price">{it.sold ? 'Sold' : `$${it.price}`}</span>
              </button>
            ) : (
              <button
                key={i}
                className={`shop-item keep${it.sold ? ' sold' : ''}${run.cash < it.price ? ' poor' : ''}`}
                disabled={it.sold || run.cash < it.price}
                onClick={() => {
                  sfx('buy');
                  buy(run, i);
                  onChange();
                }}
              >
                <div className="keep-tile">
                  <KeepArt id={it.id} />
                  <b>{keepsake(it.id)!.name}</b>
                  <span>{keepsake(it.id)!.text}</span>
                  <em>{keepsake(it.id)!.flavor}</em>
                </div>
                <span className="price">{it.sold ? 'Sold' : `$${it.price}`}</span>
              </button>
            ),
          )}
        </div>
        <div className="row">
          <button
            className="btn"
            disabled={s.burned || run.cash < s.burn}
            onClick={() => {
              startBurn(run);
              onChange();
            }}
          >
            {s.burned ? 'Card burned' : `Burn a card from your deck · $${s.burn}`}
          </button>
          <button
            className="btn primary"
            onClick={() => {
              leaveShop(run);
              onChange();
            }}
          >
            Leave
          </button>
        </div>
        {looking && looking.kind !== 'keepsake' && (
          <CardRead
            card={{ def: looking.kind === 'card' ? looking.id : 'runner' }}
            face={looking.kind === 'tarot' ? <TarotFace id={looking.id} /> : undefined}
            notes={
              looking.kind === 'tarot' ? (
                <p>
                  <b>Major Arcana</b> Goes in your tarot, not your deck. Before every fight you lay three: the Past happens now, the Present every turn, the Future on your fourth turn.
                </p>
              ) : undefined
            }
            onClose={close}
            actions={[
              {
                label: run.cash < looking.price ? `$${looking.price} · You have $${run.cash}` : `Buy it · $${looking.price}`,
                primary: true,
                disabled: run.cash < looking.price,
                onClick: () => {
                  sfx('buy');
                  buy(run, look!);
                  setLook(null);
                  onChange();
                },
              },
            ]}
          />
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the diner

export function DinerScreen({ run, onChange }: { run: Run; onChange: () => void }) {
  const node = run.at ? nodeById(run, run.at) : null;
  const heal = Math.min(run.maxNerve - run.nerve, Math.max(10, Math.round(run.maxNerve * 0.3)));
  return (
    <div className="screen stop diner">
      <City theme="diner" seed={run.path.length} className="bg-city" />
      <div className="stop-panel">
        <div className="kicker">{node?.place.name}</div>
        <h1>{node?.place.diner ?? 'All-night diner'}</h1>
        <p className="lede">Coffee that’s been on since midnight. A waitress who doesn’t ask why you’re bleeding. Nobody in here is dead, as far as you can tell.</p>
        <div className="choices">
          <button
            className="choice"
            onClick={() => {
              sfx('tap');
              rest(run);
              onChange();
            }}
          >
            <b>Eat something. Sit a while.</b>
            <span>+{heal} Nerve</span>
          </button>
          <button
            className="choice"
            disabled={!run.deck.some(canUpgrade)}
            onClick={() => {
              sfx('page');
              sitWithCard(run);
              onChange();
            }}
          >
            <b>Spread the cards on the counter.</b>
            <span>Upgrade one card</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- payphones and séances

export function EventScreen({ run, onChange }: { run: Run; onChange: () => void }) {
  const ev = run.event!;
  const def = eventDef(ev.id);
  const node = run.at ? nodeById(run, run.at) : null;
  return (
    <div className="screen stop event">
      <City theme={def.kind === 'seance' ? 'church' : node ? themeFor(node.place.name) : 'loop'} seed={run.path.length + 5} className="bg-city dim" />
      <div className="stop-panel">
        <div className="kicker">
          {def.kind === 'seance' ? 'Séance' : 'Payphone'} · {node?.place.name}
        </div>
        <h1>{def.title}</h1>
        <div className="event-art">
          <Engraving d={{ ...card('runner'), art: { motif: def.motif, red: 'eyes', bg: def.kind === 'seance' ? 'arch' : 'rays' } }} />
        </div>
        <p className="story">{def.text}</p>
        {ev.outcome === undefined ? (
          <div className="choices">
            {def.choices.map((c, i) => {
              const ok = eventChoiceAvailable(run, i);
              return (
                <button
                  key={i}
                  className="choice"
                  disabled={!ok}
                  onClick={() => {
                    sfx('tap');
                    choose(run, i);
                    onChange();
                  }}
                >
                  <b>{c.label}</b>
                  {c.hint && <span>{c.hint}</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <p className="story outcome">{ev.outcome}</p>
            <button
              className="btn primary"
              onClick={() => {
                leaveEvent(run);
                onChange();
              }}
            >
              {ev.then === 'fight' ? 'Face it' : 'Go on'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- choosing a card from your deck

const order = (a: Inst, b: Inst) => {
  const A = card(a.def);
  const B = card(b.def);
  return (A.kind === 'dead' ? 0 : 1) - (B.kind === 'dead' ? 0 : 1) || A.cost - B.cost || A.name.localeCompare(B.name);
};

export function PickScreen({ run, onChange }: { run: Run; onChange: () => void }) {
  const p = run.pick!;
  const [look, setLook] = useState<Inst | null>(null);
  const close = useCallback(() => setLook(null), []);
  const deck = run.deck.slice().sort(order);
  const allowed = (c: Inst) => (p.kind === 'upgrade' ? canUpgrade(c) : true);
  const burn = p.kind === 'remove';
  return (
    <div className="screen stop pick">
      <div className="stop-panel wide">
        <div className="kicker">{burn ? 'Burn a card' : 'Upgrade a card'}</div>
        <h1>{burn ? 'Which one goes in the fire?' : 'Which one do you sit with?'}</h1>
        <p className="muted">{verbed(burn ? 'Tap a card to read it. Burned, it’s gone for the rest of the night.' : 'Tap a card to see what sitting with it changes.')}</p>
        {p.from === 'diner' && (
          <div className="row">
            <button
              className="btn"
              onClick={() => {
                pickCard(run, null);
                onChange();
              }}
            >
              Back
            </button>
          </div>
        )}
        <div className="deck-grid">
          {deck.map((c) => (
            <button
              key={c.iid}
              className="deck-card"
              disabled={!allowed(c)}
              onClick={() => {
                sfx('tap');
                setLook(c);
              }}
            >
              <CardFace def={c.def} up={c.up} raised={c.raised} />
            </button>
          ))}
        </div>
      </div>
      {look && (
        <CardRead
          card={{ def: look.def, up: burn ? look.up : true, raised: look.raised }}
          changes={burn ? undefined : upgradeChanges(look.def)}
          onClose={close}
          actions={[
            {
              label: burn ? 'Burn it' : 'Upgrade it',
              primary: true,
              onClick: () => {
                sfx(burn ? 'death' : 'rite');
                pickCard(run, look.iid);
                setLook(null);
                onChange();
              },
            },
          ]}
        />
      )}
    </div>
  );
}

export function DeckView({ run, onClose }: { run: Run; onClose: () => void }) {
  const deck = run.deck.slice().sort(order);
  const [look, setLook] = useState<Inst | null>(null);
  const [tarotLook, setTarotLook] = useState<string | null>(null);
  const close = useCallback(() => setLook(null), []);
  return (
    <div className="overlay deck-view" onClick={onClose}>
      <div className="stop-panel wide" onClick={(e) => e.stopPropagation()}>
        <div className="kicker">Your deck · {deck.length} cards</div>
        <h1>What you’re carrying</h1>
        <button className="btn close" onClick={onClose}>
          Close
        </button>
        <div className="deck-grid">
          {deck.map((c) => (
            <button key={c.iid} className="deck-card" onClick={() => setLook(c)}>
              <CardFace def={c.def} up={c.up} raised={c.raised} />
            </button>
          ))}
        </div>
        {(run.tarot ?? []).length > 0 && (
          <>
            <div className="kicker deck-sub">Your tarot · {run.tarot!.length} Major Arcana · three are laid before every fight</div>
            <div className="deck-grid">
              {run.tarot!.map((id) => (
                <button key={id} className="deck-card" onClick={() => setTarotLook(id)}>
                  <TarotFace id={id} />
                </button>
              ))}
            </div>
          </>
        )}
        {look && <CardRead card={{ def: look.def, up: look.up, raised: look.raised }} onClose={close} />}
        {tarotLook && <CardRead card={{ def: 'runner' }} face={<TarotFace id={tarotLook} />} onClose={() => setTarotLook(null)} />}
      </div>
    </div>
  );
}

export function DeadScreen({ run, onAgain, onTitle }: { run: Run; onAgain: () => void; onTitle: () => void }) {
  const node = run.at ? nodeById(run, run.at) : null;
  const fd = node?.foe ? foeDef(node.foe) : null;
  const n = nightDef(run.night);
  const [them, their] = run.hero === 'lorraine' || run.hero === 'birdie' ? ['her', 'her'] : ['him', 'his'];
  return (
    <div className="screen stop dead">
      <City theme={node ? themeFor(node.place.name) : 'loop'} seed={4} className="bg-city dim red" still />
      <div className="stop-panel center">
        <div className="kicker">
          Night {n.n} · {clockAt(run, node?.row ?? 0)}
        </div>
        <div className="held">
          <div className="held-card">
            <CardFace def={run.hero} />
          </div>
          <div className="held-by">Held by {fd ? fd.name : 'the dark'}</div>
        </div>
        <h1 className="big">{n.reader} didn’t make it home.</h1>
        <p className="story">
          {node?.place.name}
          {fd ? `. ${fd.name} keeps ${them}.` : '.'} By morning there’s a new card somewhere in the city with {their} face on it, and somebody else is holding it.
        </p>
        <div className="stats">
          <span>
            <b>{run.stats.won}</b> fights won
          </span>
          <span>
            <b>{run.stats.raised}</b> raised
          </span>
          <span>
            <b>{run.deck.length}</b> cards
          </span>
          <span>
            <b>{run.path.length}</b> stops
          </span>
        </div>
        <div className="row">
          <button className="btn" onClick={onTitle}>
            Title
          </button>
          <button className="btn primary" onClick={onAgain}>
            Try the night again
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Ja'Monte's reading

/** Before each of his fights: three Major Arcana, laid out past, present, future. Tap two to switch. */
export function ReadingScreen({ run, onChange }: { run: Run; onChange: () => void }) {
  const rd = run.reading!;
  const [laid, setLaid] = useState<string[]>(rd.cards);
  const [held, setHeld] = useState<number | null>(null);
  const fd = foeDef(rd.foe);
  const node = run.at ? nodeById(run, run.at) : null;
  const tap = (i: number) => {
    sfx('tap');
    if (held === null) return setHeld(i);
    if (held !== i) {
      const next = laid.slice();
      [next[held], next[i]] = [next[i], next[held]];
      setLaid(next);
      sfx('page');
    }
    setHeld(null);
  };
  return (
    <div className="screen stop reading">
      <City theme={node ? themeFor(node.place.name) : 'loop'} seed={run.path.length + 3} className="bg-city dim" still />
      <div className="stop-panel wide">
        <div className="kicker">Before {fd.name}</div>
        <h1>The reading</h1>
        <p className="muted">{verbed('What’s behind you happens now. What’s with you happens every turn. What’s coming lands on your fourth turn. Tap two cards to switch them.')}</p>
        <div className="spread">
          {laid.map((id, i) => {
            const t = tarot(id);
            const readings = [t.past, t.present, t.future];
            return (
              <button key={id} className={`spread-slot${held === i ? ' held' : ''}${held !== null && held !== i ? ' can-swap' : ''}`} onClick={() => tap(i)}>
                <div className="slot-pos">
                  {POSITIONS[i]}
                  <small>{POSITION_WHEN[i]}</small>
                </div>
                <div className="slot-card">
                  <div className="slot-art">
                    <TarotArt id={id} />
                  </div>
                  <div className="slot-body">
                    <div className="slot-name">
                      <span className="numeral">{t.numeral}</span> {t.name}
                    </div>
                    <div className="slot-text">{readings[i].text}</div>
                    <div className="slot-other">
                      {[0, 1, 2]
                        .filter((j) => j !== i)
                        .map((j) => (
                          <span key={j}>
                            <b>{POSITIONS[j]}:</b> {readings[j].text}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        <div className="row">
          <button
            className="btn primary"
            onClick={() => {
              sfx('rite');
              readCards(run, laid);
              onChange();
            }}
          >
            Lay them down
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the nights

/** Who comes after, so the list shows where the story is going. */
const COMING = [
  { n: 3, title: 'Dry Clothes', who: 'Lorraine Bell, homicide', line: 'Kaz’s boss turns up in the river, in dry clothes.' },
  { n: 4, title: 'No Such Address', who: 'Birdie Hollis, the cab driver', line: 'Every dead fare asks for the same address on Wacker. It isn’t there.' },
  { n: 5, title: 'The Boiler', who: 'Teo Marín, the night janitor', line: 'When the boiler goes out, the burned come up the stairs.' },
  { n: 6, title: 'Thaw', who: 'Act II · March 1994', line: 'Five readers, one date, and a delivery due on the first day of spring.' },
];

export function NightsScreen({ done, onPlay, onBack }: { done: string[]; onPlay: (id: string) => void; onBack: () => void }) {
  return (
    <div className="screen page nights">
      <City theme="loop" seed={8} className="bg-city dim" still />
      <div className="stop-panel wide">
        <div className="kicker">Act I · First Snow · December 1993</div>
        <h1>The nights</h1>
        <div className="night-list">
          {NIGHTS.map((n, i) => {
            const open = i === 0 || done.includes(NIGHTS[i - 1].id);
            const isDone = done.includes(n.id);
            return (
              <button key={n.id} className={`night-row${isDone ? ' done' : ''}${open ? '' : ' locked'}`} disabled={!open} onClick={() => onPlay(n.id)}>
                <div className="nr-card">
                  <CardFace def={n.hero} />
                </div>
                <div className="nr-body">
                  <div className="nr-kicker">
                    Night {n.n} · {n.date}
                  </div>
                  <div className="nr-title">{n.title}</div>
                  <div className="nr-who">{card(n.hero).name}</div>
                  <div className="nr-state">{isDone ? 'Survived · play it again' : open ? 'Up next' : `After Night ${n.n - 1}`}</div>
                </div>
              </button>
            );
          })}
          {COMING.filter((c) => c.n > NIGHTS.length).map((c) => (
            <div key={c.n} className="night-row locked coming">
              <div className="nr-card blank" />
              <div className="nr-body">
                <div className="nr-kicker">Night {c.n} · coming</div>
                <div className="nr-title">{c.title}</div>
                <div className="nr-who">{c.who}</div>
                <div className="nr-state">{c.line}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="row">
          <button className="btn" onClick={onBack}>
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
