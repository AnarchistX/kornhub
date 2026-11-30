// Screens: the title over the city, the night (map, fights, stops), cutscenes, the late-night
// channel at dawn, settings and how to play. The night is saved after every step.
import { useEffect, useReducer, useRef, useState } from 'react';
import { INTRO_LEAD, INTRO_START, INTRO_STORY, NIGHT1_INTRO, type Beat } from '../content/story';
import { INTERLUDES, RECAP, STORIES } from '../content/stories';
import { NIGHTS } from '../content/nights';
import { card } from '../content/cards';
import { LESSON, LESSON_COVERS, LESSON_DECK } from '../content/lesson';
import { newFight } from '../engine/fight';
import { newRun, nightDef, nodeById, type Run } from '../engine/run';
import { City } from './City';
import { Fight } from './Fight';
import { DeadScreen, DeckView, DinerScreen, EventScreen, MapScreen, NightsScreen, PickScreen, ReadingScreen, RewardScreen, ShopScreen } from './Night';
import { Channel, Story } from './Story';
import { elderOf, StopNote } from './Coach';
import { INTRO_VERSION, load, save, wipe, type Save } from './store';
import { setSfxVolume, sfx, unlock } from '../audio/sfx';
import { music } from '../audio/music';
import './app.css';

type Screen =
  | { s: 'title' }
  | { s: 'story'; beats: Beat[]; then: Screen; intro?: boolean } // intro: counts as having seen the opening
  | { s: 'lesson'; then: Screen }
  | { s: 'night' }
  | { s: 'dawn' }
  | { s: 'channel'; night: string }
  | { s: 'nights' }
  | { s: 'how' }
  | { s: 'settings' };

export function App() {
  const [sv, setSv] = useState<Save>(load);
  // testing only (the dev server): ?channel opens the late-night channel
  const [screen, setScreen] = useState<Screen>(() => (import.meta.env.DEV && new URLSearchParams(location.search).has('channel') ? { s: 'channel', night: new URLSearchParams(location.search).get('channel') || 'night1' } : { s: 'title' }));
  const [deck, setDeck] = useState(false);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const runRef = useRef<Run | null>(sv.run);
  runRef.current = sv.run;

  useEffect(() => {
    setSfxVolume(sv.settings.sfx);
    music.volume(sv.settings.music);
    document.documentElement.dataset.reduced = sv.settings.reduced ? '1' : '';
  }, [sv.settings]);

  // the soundtrack follows where you are
  const run = sv.run;
  const phase = run?.phase;
  const fightTier = run?.fight ? (run.at ? nodeById(run, run.at).kind : 'fight') : null;
  useEffect(() => {
    if (screen.s === 'title' || screen.s === 'how' || screen.s === 'settings' || screen.s === 'nights') music.play('lounge');
    else if (screen.s === 'story' || screen.s === 'dawn') music.play('ambient');
    else if (screen.s === 'lesson') music.play('house');
    else if (screen.s === 'channel') music.play('lounge');
    else if (screen.s === 'night') {
      if (phase === 'fight') music.play(fightTier === 'boss' ? 'jungle' : 'house');
      else if (phase === 'dead') music.play('ambient');
      else music.play('ambient');
    }
  }, [screen.s, phase, fightTier]);

  const persist = (next?: Partial<Save>) => {
    setSv((s) => {
      const n = { ...s, ...next };
      save(n);
      return n;
    });
  };

  /** The run object is changed in place by the engine; this saves it and redraws. */
  const changed = () => {
    const r = runRef.current;
    if (r && r.phase === 'dawn' && screen.s === 'night') {
      setScreen({ s: 'dawn' });
    }
    persist({ run: r });
    bump();
  };

  const go = (s: Screen) => {
    unlock();
    sfx('tap');
    setScreen(s);
  };

  // testers can open a later night straight away with ?night=2; it isn't saved as played
  const testNight = (() => {
    const n = Number(new URLSearchParams(location.search).get('night'));
    return n > 1 ? NIGHTS[n - 1] : undefined;
  })();
  const done = [...new Set([...(sv.done ?? []), ...(testNight ? NIGHTS.slice(0, NIGHTS.indexOf(testNight)).map((x) => x.id) : [])])];
  const nextNight = NIGHTS.find((n) => !done.includes(n.id)) ?? NIGHTS[NIGHTS.length - 1];
  const startNight = (id: string = nextNight.id) => {
    unlock();
    const r = newRun((Date.now() ^ (Math.random() * 1e9)) >>> 0, id);
    // testing only (the dev server): ?nerve=999 to see every stop
    if (import.meta.env.DEV) {
      const q = new URLSearchParams(location.search);
      if (q.has('nerve')) r.nerve = r.maxNerve = Number(q.get('nerve'));
    }
    persist({ run: r });
    runRef.current = r;
    if (id !== 'night1') {
      // every later night opens on its own scene, the first time through
      const seen = sv.intros ?? [];
      if (seen.includes(id)) return setScreen({ s: 'night' });
      persist({ run: r, intros: [...seen, id] });
      return setScreen({ s: 'story', beats: STORIES[id].intro, then: { s: 'night' } });
    }
    // the opening (if it's new to you), then Grandma's lesson (until you've done it), then the night
    const needIntro = (sv.introV ?? 0) < INTRO_VERSION;
    if (!sv.lessonDone) {
      const lesson: Screen = { s: 'lesson', then: { s: 'story', beats: INTRO_START, then: { s: 'night' } } };
      setScreen(needIntro ? { s: 'story', beats: [...INTRO_STORY, ...INTRO_LEAD], then: lesson, intro: true } : { s: 'story', beats: INTRO_LEAD, then: lesson });
    } else setScreen(needIntro ? { s: 'story', beats: NIGHT1_INTRO, then: { s: 'night' }, intro: true } : { s: 'night' });
  };
  const [lessonKey, setLessonKey] = useState(1);

  // Grandma's notes: each one once
  const tips = sv.tips ?? [];
  const seeTip = (id: string) => {
    setSv((s) => {
      const have = s.tips ?? [];
      if (have.includes(id)) return s;
      const n = { ...s, tips: [...have, id] };
      save(n);
      return n;
    });
  };

  // ------------------------------------------------------------ screens

  if (screen.s === 'story')
    return (
      <Story
        key={screen.beats[0].text}
        beats={screen.beats}
        onDone={() => {
          if (screen.intro) persist({ seenIntro: true, introV: INTRO_VERSION });
          setScreen(screen.then);
        }}
      />
    );

  if (screen.s === 'lesson')
    return (
      <Lesson
        key={lessonKey}
        fast={sv.settings.fast}
        onDone={(won) => {
          if (!won) return setLessonKey((k) => k + 1);
          persist({ lessonDone: true, tips: [...new Set([...tips, ...LESSON_COVERS])] });
          setScreen(screen.then);
        }}
        onSkip={() => {
          persist({ lessonDone: true });
          setScreen(screen.then);
        }}
      />
    );

  if (screen.s === 'dawn') {
    const night = runRef.current?.night ?? 'night1';
    return (
      <Story
        beats={STORIES[night].dawn}
        onDone={() => {
          const r = runRef.current;
          const mins = r ? Math.round((Date.now() - r.stats.startedAt) / 60000) : null;
          persist({
            run: null,
            nights: sv.nights + 1,
            best: mins !== null && (sv.best === null || mins < sv.best) ? mins : sv.best,
            done: [...new Set([...(sv.done ?? []), night])],
          });
          setScreen({ s: 'channel', night });
        }}
      />
    );
  }

  if (screen.s === 'channel') return <Channel spots={STORIES[screen.night]?.channel ?? STORIES.night1.channel} voice={sv.settings.voice} onDone={() => setScreen({ s: 'title' })} />;

  if (screen.s === 'nights') return <NightsScreen done={done} onPlay={(id) => startNight(id)} onBack={() => go({ s: 'title' })} />;

  if (screen.s === 'night' && run) {
    if (run.story && INTERLUDES[run.story])
      return (
        <Story
          key={run.story}
          beats={INTERLUDES[run.story]}
          onDone={() => {
            run.story = null;
            changed();
          }}
        />
      );
    const elder = elderOf(run.hero);
    let body: React.ReactNode = null;
    switch (run.phase) {
      case 'reading':
        body = (
          <>
            <ReadingScreen run={run} onChange={changed} />
            <StopNote id="spread" seen={tips} onSeen={seeTip} elder={elder} />
          </>
        );
        break;
      case 'map':
        body = (
          <>
            <MapScreen run={run} onChange={changed} onDeck={() => setDeck(true)} />
            <StopNote id="map" seen={tips} onSeen={seeTip} elder={elder} />
          </>
        );
        break;
      case 'fight':
        body = <Fight key={`${run.path.length}-${run.stats.fights}`} run={run} onChange={changed} fast={sv.settings.fast} seen={tips} onSeen={seeTip} />;
        break;
      case 'reward':
        body = (
          <>
            <RewardScreen run={run} onChange={changed} />
            <StopNote id="reward" seen={tips} onSeen={seeTip} elder={elder} />
          </>
        );
        break;
      case 'shop':
        body = (
          <>
            <ShopScreen run={run} onChange={changed} />
            <StopNote id="shop" seen={tips} onSeen={seeTip} elder={elder} />
          </>
        );
        break;
      case 'diner':
        body = (
          <>
            <DinerScreen run={run} onChange={changed} />
            <StopNote id="diner" seen={tips} onSeen={seeTip} elder={elder} />
          </>
        );
        break;
      case 'event':
        body = (
          <>
            <EventScreen run={run} onChange={changed} />
            <StopNote id="event" seen={tips} onSeen={seeTip} elder={elder} />
          </>
        );
        break;
      case 'pick':
        body = <PickScreen run={run} onChange={changed} />;
        break;
      case 'dawn':
        body = null;
        break;
      case 'dead':
        body = (
          <DeadScreen
            run={run}
            onTitle={() => {
              persist({ run: null, deaths: sv.deaths + 1 });
              setScreen({ s: 'title' });
            }}
            onAgain={() => {
              persist({ deaths: sv.deaths + 1 });
              startNight(run.night);
            }}
          />
        );
        break;
    }
    return (
      <>
        {body}
        {run.phase !== 'fight' && run.phase !== 'dead' && (
          <button className="menu-btn" onClick={() => go({ s: 'title' })} aria-label="Menu">
            Menu
          </button>
        )}
        {deck && <DeckView run={run} onClose={() => setDeck(false)} />}
      </>
    );
  }

  if (screen.s === 'how') return <HowTo onBack={() => go({ s: 'title' })} notesRead={tips.length} onResetNotes={() => persist({ tips: [] })} />;
  if (screen.s === 'settings') return <Settings sv={sv} persist={persist} onBack={() => go({ s: 'title' })} />;

  // ------------------------------------------------------------ title
  const resumable = !!run && run.phase !== 'dead' && run.phase !== 'dawn';
  const runNight = run ? nightDef(run.night) : null;
  const heroName = (n: typeof nextNight) => card(n.hero).name;
  return (
    <div className="screen title" onPointerDown={unlock}>
      <City theme="loop" seed={11} className="bg-city" />
      <div className="title-grain" />
      <a className="home" href={import.meta.env.VITE_HOME ?? '/'}>
        ← KXRNAGE.COM
      </a>
      <div className="title-block">
        <div className="title-kicker">Chicago · Winter 1993</div>
        <h1 className="logo" data-text="KXRNAGE">
          KXRNAGE
        </h1>
        <div className="title-rule" />
      </div>
      <nav className="title-menu">
        {run?.phase === 'dawn' && runNight && (
          <button className="item primary" onClick={() => go({ s: 'dawn' })}>
            <span>Dawn</span>
            <small>
              Night {runNight.n} · {runNight.reader} made it to {nodeById(run, run.at!).place.name}
            </small>
          </button>
        )}
        {resumable && runNight && (
          <button className="item primary" onClick={() => go({ s: 'night' })}>
            <span>Continue the night</span>
            <small>
              Night {runNight.n} · {run!.at ? nodeById(run!, run!.at).place.name : runNight.rows[0].places[0].name}
            </small>
          </button>
        )}
        {resumable && runNight ? (
          <button className="item" onClick={() => startNight(runNight.id)}>
            <span>Start the night over</span>
            <small>
              Night {runNight.n} · {runNight.title}
            </small>
          </button>
        ) : (
          <button className="item primary" onClick={() => startNight()}>
            <span>
              Night {nextNight.n} · {nextNight.title}
            </span>
            <small>{done.includes(nextNight.id) ? 'Play it again' : heroName(nextNight)}</small>
          </button>
        )}
        {done.length > 0 && (
          <button className="item" onClick={() => go({ s: 'nights' })}>
            <span>The nights</span>
            <small>
              {done.length} of {NIGHTS.length} survived
            </small>
          </button>
        )}
        {(sv.introV ?? 0) >= INTRO_VERSION && (
          <button className="item" onClick={() => go({ s: 'story', beats: [...NIGHT1_INTRO, ...NIGHTS.filter((x) => done.includes(x.id)).flatMap((x) => RECAP[x.id] ?? [])], then: { s: 'title' }, intro: true })}>
            <span>The story so far</span>
          </button>
        )}
        {sv.lessonDone && (
          <button className="item" onClick={() => go({ s: 'lesson', then: { s: 'title' } })}>
            <span>Grandma’s lesson</span>
            <small>The first fight again, with her notes</small>
          </button>
        )}
        <button className="item" onClick={() => go({ s: 'how' })}>
          <span>How to play</span>
        </button>
        <button className="item" onClick={() => go({ s: 'settings' })}>
          <span>Settings</span>
        </button>
      </nav>
      <div className="title-foot">
        <span>{NIGHTS.every((x) => done.includes(x.id)) ? 'Act I complete · Act II, Thaw, comes in the spring' : `Act I · First Snow · ${NIGHTS.length} nights`}</span>
      </div>
    </div>
  );
}

/** Grandma's lesson: the elevator fight, dealt in order, with her steps. Not saved; not part of the night. */
function Lesson({ fast, onDone, onSkip }: { fast: boolean; onDone: (won: boolean) => void; onSkip: () => void }) {
  const [run] = useState(() => {
    const r = newRun(7);
    r.fight = newFight({ seed: 7, hero: 'kaz', deck: LESSON_DECK, nerve: r.nerve, maxNerve: r.maxNerve, cash: r.cash, keepsakes: [], foe: 'elevator', ordered: true }).f;
    r.phase = 'fight';
    return r;
  });
  const [, bump] = useReducer((x: number) => x + 1, 0);
  return <Fight run={run} onChange={bump} fast={fast} seen={[]} onSeen={() => {}} lesson={LESSON} onLessonDone={onDone} onSkipLesson={onSkip} theme="office" />;
}

function HowTo({ onBack, notesRead, onResetNotes }: { onBack: () => void; notesRead: number; onResetNotes: () => void }) {
  return (
    <div className="screen page">
      <City theme="loop" seed={5} className="bg-city dim" still />
      <div className="stop-panel wide prose">
        <div className="kicker">How to play</div>
        <h1>Reading the dead</h1>
        <p>
          <b>Chicago, winter 1993.</b> Since the Flood the dead have been coming up through the basements. Teddy “Kaz” Kaczmarek can see them, and he can do what his grandmother taught him: read them. The dead can’t talk like us. They talk in
          cards, so a reader answers in cards, and whatever he puts down goes into his deck. Get Kaz home to Back of the Yards by dawn.
        </p>
        <p>
          <b>A night</b> is a run across the city, stop by stop down the transit map: fights, a botánica to buy cards, a diner to rest, payphones and séances. At the end of the line something is waiting. If your <b>Nerve</b> runs out, the
          night is over, and your card belongs to whatever beat you.
        </p>
        <p>
          <b>The table</b> has three lanes. Each lane has a front and a back space on each side; theirs is the top half. Play the dead from your hand into your spaces, and rites for their effect. Cards cost <b>Breath</b>, the white dots: 2 on
          your first turn, one more each turn, up to 5.
        </p>
        <p>
          <b>Strikes:</b> when you end your turn, each of your front units strikes the enemy front unit in its lane. If that space is empty, it hits the reader. A strike that kills carries the leftover damage through to the reader. Back units
          wait, and step up when the front falls.
        </p>
        <p>
          <b>Tells:</b> the other reader decides a turn ahead. Red outlines show the spaces they’ll fill next turn, and a notice says when a rite is coming.
        </p>
        <p>
          <b>Reading the table:</b> before you end a turn, every card shows what it’s about to do. A gold number on the top edge of your card is what it will hit for; a red number on the bottom edge of theirs is what it will hit for; “you” or
          “them” means it hits a reader. A number on the side of a card is the damage it will take, and a skull means it goes down. The end of your Nerve bar flashes to show what you’ll lose, and if ending the turn would kill you, the End turn
          button says so.
        </p>
        <p>
          <b>Undo</b> takes back what you played this turn, until you end it. <b>Ask Grandma</b> and she’ll point at the play she’d make, and tell you why.
        </p>
        <p>
          <b>Corpses</b> pile up in the lane where something dies. Cards with <b>Feed</b> eat them. Both readers can.
        </p>
        <p>
          <b>You raise what you kill.</b> After a fight, pick one of the dead you put down and it joins your deck.
        </p>
        <p>
          <b>Kaz</b> is a broker: <b>$</b> buys things at the botánica, and some of his cards cost money instead of Breath. He makes a dollar every time an enemy goes down.
        </p>
        <p>
          <b>Ja’Monte</b> (Night 2) works a psychic hotline. He always sees their next turn as the actual cards. Before every fight he lays three of the city’s Major Arcana: the <b>Past</b> happens at once, the <b>Present</b> every turn, the{' '}
          <b>Future</b> on his fourth turn. Tap two to switch them before you lay them down. Every other turn <b>the phone rings</b>: pick up and the dead caller helps you every turn they stay on the line, for a little Nerve a turn, and the line pays
          you $2. Hang up whenever you like.
        </p>
        <p>
          <b>Lorraine</b> (Night 3) is a homicide detective. She builds a case. <b>Interrogate</b> once a turn, for a Breath: tap one of theirs and it’s marked (double damage from strikes), you see their hand, and you gain
          1 <b>Evidence</b>. Every marked one of theirs that goes down is more Evidence. Some of her cards are paid for in Evidence instead of Breath, like a Warrant that destroys a marked target outright.
        </p>
        <p>
          <b>Birdie</b> (Night 4) drives a night cab. <b>The meter</b> goes up one every turn (and when some of her fares get in), and cards with a meter tag are paid for in clicks instead of Breath. Whatever is left on it when a fight is
          won pays $2 a click. Once a turn she can <b>drive</b>: tap Drive, then one of hers, then the lane beside it, and it moves over (if one of hers is standing there, they trade places).
        </p>
        <p>
          <b>Teo</b> (Night 5) is the night janitor at the Board of Trade, and <b>the boiler</b> is his. Once a turn he can <b>sweep</b>: tap Sweep, then a lane, and its corpses go in the boiler, two heat each. From 5 up the boiler is
          hot, and at the end of his turn it scalds every enemy front unit for 1. Cards with a flame are paid in heat instead of Breath. At 10 it blows: 3 to every unit on the table, his too, and 2 to him, and the fire is out.
        </p>
        <p>
          <b>The nights</b> come in order. Survive one to dawn and the next opens; you can play any night you’ve survived again from the title.
        </p>
        <p className="muted">
          On a computer, hover over any card to read it big, click a card and then where it goes, right-click to zoom. E or Space ends your turn, Z undoes, H asks for advice, I interrogates (Lorraine), D drives (Birdie), S sweeps (Teo), Esc puts a card back. On a phone, tap a card: it grows so you can
          read it, then tap where it goes. Tap a card on the table to read it. Wherever you choose a card (a reward, the botánica, an upgrade, the fire), it opens big first and you choose from there.
        </p>
        <p className="muted">
          The first night starts with Grandma’s lesson; you can replay it from the title. She also left notes for the first time each thing comes up.{' '}
          {notesRead > 0 ? (
            <button className="link" onClick={onResetNotes}>
              Show her notes again
            </button>
          ) : (
            'You’ll see them as you play.'
          )}
        </p>
        <button className="btn primary" onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}

function Settings({ sv, persist, onBack }: { sv: Save; persist: (s: Partial<Save>) => void; onBack: () => void }) {
  const st = sv.settings;
  const set = (p: Partial<Save['settings']>) => persist({ settings: { ...st, ...p } });
  const [sure, setSure] = useState(false);
  return (
    <div className="screen page">
      <City theme="loop" seed={6} className="bg-city dim" still />
      <div className="stop-panel">
        <div className="kicker">Settings</div>
        <h1>Settings</h1>
        <label className="setting">
          <span>Music</span>
          <input type="range" min={0} max={1} step={0.05} value={st.music} onChange={(e) => set({ music: Number(e.target.value) })} />
        </label>
        <label className="setting">
          <span>Sound</span>
          <input type="range" min={0} max={1} step={0.05} value={st.sfx} onChange={(e) => set({ sfx: Number(e.target.value) })} />
        </label>
        <label className="setting">
          <span>Voices on the late-night channel</span>
          <input type="checkbox" checked={st.voice} onChange={(e) => set({ voice: e.target.checked })} />
        </label>
        <label className="setting">
          <span>Fast animations</span>
          <input type="checkbox" checked={st.fast} onChange={(e) => set({ fast: e.target.checked })} />
        </label>
        <label className="setting">
          <span>Reduce motion</span>
          <input type="checkbox" checked={st.reduced} onChange={(e) => set({ reduced: e.target.checked })} />
        </label>
        <div className="setting">
          <span>Erase everything</span>
          {sure ? (
            <button
              className="btn danger"
              onClick={() => {
                wipe();
                location.reload();
              }}
            >
              Yes, erase
            </button>
          ) : (
            <button className="btn" onClick={() => setSure(true)}>
              Erase
            </button>
          )}
        </div>
        <button className="btn primary" onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}
