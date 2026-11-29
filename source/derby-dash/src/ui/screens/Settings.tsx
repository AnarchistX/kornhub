// Settings and the how-to-bet guide.
import { useState } from 'react';
import { audio } from '../../game/audio';
import { SAVE_KEY } from '../../engine/state';
import { useGame } from '../game';
import { Icon } from '../kit';

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button className={`toggle${on ? ' on' : ''}`} onClick={onClick} aria-pressed={on}>
      <i />
    </button>
  );
}

export function Settings() {
  const g = useGame();
  const st = g.settings;
  const [wipe, setWipe] = useState(false);
  const speech = typeof speechSynthesis !== 'undefined';
  return (
    <div className="screen page">
      <div className="top">
        <button className="icon-btn" onClick={g.back} aria-label="Back">
          <Icon name="back" />
        </button>
        <div className="title">
          <h1>Settings</h1>
        </div>
      </div>
      <div className="scroll">
        <div className="setting">
          <div className="lbl">
            <b>Sound</b>
            <small>Bugle, bell, hooves, the crowd, the venue</small>
          </div>
          <Toggle
            on={st.sound}
            onClick={() => {
              audio.unlock();
              g.setSettings({ sound: !st.sound });
            }}
          />
        </div>
        <div className="setting">
          <div className="lbl">
            <b>Volume</b>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={st.volume}
            onChange={(e) => g.setSettings({ volume: Number(e.target.value) })}
            onPointerUp={() => {
              audio.unlock();
              audio.chime();
            }}
            aria-label="Volume"
          />
        </div>
        <div className="setting">
          <div className="lbl">
            <b>Race caller voice</b>
            <small>{speech ? 'Reads the call aloud with your device’s voice' : 'Not available in this browser'}</small>
          </div>
          <Toggle
            on={st.caller && speech}
            onClick={() => {
              if (!speech) return;
              g.setSettings({ caller: !st.caller });
              if (!st.caller) audio.say('And they’re off!');
            }}
          />
        </div>
        <div className="setting">
          <div className="lbl">
            <b>Reduce motion</b>
            <small>Calmer menus</small>
          </div>
          <Toggle on={st.reduced} onClick={() => g.setSettings({ reduced: !st.reduced })} />
        </div>
        <div className="setting" style={{ borderBottom: 0 }}>
          <div className="lbl">
            <b>Erase the save</b>
            <small>Season, bankroll, records and the hall of fame</small>
          </div>
          {wipe ? (
            <button
              className="btn small"
              style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
              onClick={() => {
                try {
                  localStorage.removeItem(SAVE_KEY);
                } catch {
                  /* ignore */
                }
                location.reload();
              }}
            >
              Erase
            </button>
          ) : (
            <button className="btn small" onClick={() => setWipe(true)}>
              Erase…
            </button>
          )}
        </div>
        <div className="faint" style={{ padding: '16px', fontSize: 12.5, lineHeight: 1.5 }}>
          Derby Dash is played with play money only. Everything here, from the circuit to the horses, is made up.
        </div>
      </div>
    </div>
  );
}

export function Help() {
  const g = useGame();
  return (
    <div className="screen page">
      <div className="top">
        <button className="icon-btn" onClick={g.back} aria-label="Back">
          <Icon name="back" />
        </button>
        <div className="title">
          <div className="kicker">A guide for the rail</div>
          <h1>How to bet</h1>
        </div>
      </div>
      <div className="scroll">
        <div className="pad prose">
          <p>
            You start the season with <b>$1,000</b>. Twelve race days, six races a day, building to the <b>Crown Derby</b>. Your score is your net worth at the end.
          </p>
          <h3>The bets</h3>
          <p>
            <b>Win</b>: your horse finishes first. <b>Place</b>: first or second. <b>Show</b>: first, second or third. Place and show are easier to hit and pay less.
          </p>
          <p>
            <b>Exacta</b>: the first two, in order. <b>Trifecta</b>: the first three, in order. <b>Box</b> them to cover every order: a 3-horse exacta box is 6 combinations, so a $2 box costs $12.
          </p>
          <h3>The odds</h3>
          <p>
            Odds like <b>5-2</b> mean you win $5 for every $2: a $2 win ticket pays $7 with your stake. The odds come from the <b>pools</b>: everyone’s money on a race goes in, the track takes its cut (16% on win, place and show; 20% on exactas and trifectas), and the rest goes to the winning tickets. The board moves as money comes in, and your ticket is paid at the <b>final odds</b>.
          </p>
          <p>
            The <b>morning line (ML)</b> is the track handicapper’s guess, printed before the betting opens. The crowd is good, but it loves last-out winners, famous names and top jockeys, so the favourite isn’t always the value.
          </p>
          <h3>Reading the program</h3>
          <p>
            The little boxes are a horse’s last finishes, newest first. <b>DF</b> is the <b>Dash Figure</b>: how fast it ran, adjusted for distance and track. 100 is a good stakes horse. Tap a horse for its past performances, record on dirt, turf and off going, and its running style.
          </p>
          <p>
            <b>Running styles</b>: front-runners want the lead, pressers sit just behind, stalkers wait mid-pack, closers come from the back. Lots of speed in a race sets it up for the closers.
          </p>
          <h3>Watching</h3>
          <p>
            After the bugle the field loads, the bell rings and they’re off. Your horses wear a gold ring on the screen and on the map. Close finishes go to a <b>photo</b>. When the result is official, winning tickets are paid at once.
          </p>
          <h3>Running out</h3>
          <p>
            If your bankroll can’t cover a $2 bet, the <b>bailout desk</b> lends $500, up to three times a season. A quarter of every collect goes back until the loan is repaid.
          </p>
        </div>
      </div>
    </div>
  );
}
