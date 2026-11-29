// Cutscenes, the PS2 way: a scene behind, a caption in the corner, the text typed out in a box.
import { useEffect, useState } from 'react';
import type { Beat, Spot } from '../content/story';
import { Engraving } from './CardFace';
import { City } from './City';
import { card } from '../content/cards';
import { sfx } from '../audio/sfx';
import { say, hush } from '../audio/voice';

export function Story({ beats, onDone }: { beats: Beat[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState(0);
  const b = beats[i];
  const full = typed >= b.text.length;
  useEffect(() => {
    setTyped(0);
    const reduced = document.documentElement.dataset.reduced === '1';
    if (reduced) {
      setTyped(b.text.length);
      return;
    }
    const id = setInterval(() => setTyped((t) => (t >= b.text.length ? t : t + 2)), 18);
    return () => clearInterval(id);
  }, [i, b.text.length]);
  const next = () => {
    if (!full) return setTyped(b.text.length);
    sfx('page');
    if (i + 1 < beats.length) setI(i + 1);
    else onDone();
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') next();
      if (e.key === 'Escape') onDone();
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });
  return (
    <div className="screen story-screen" onClick={next}>
      <City theme={b.scene} seed={7} className="bg-city" />
      <div className="letterbox top" />
      <div className="letterbox bottom" />
      {b.caption && (
        <div className="caption" key={b.caption}>
          {b.caption}
        </div>
      )}
      <div className="story-box">
        {b.who && <div className="who">{b.who}</div>}
        <p className={b.who ? 'line' : 'narration'}>
          {b.text.slice(0, typed)}
          <span className="ghost-text">{b.text.slice(typed)}</span>
        </p>
        <div className="story-nav">
          <span>
            {i + 1}/{beats.length}
          </span>
          <button
            className="skip"
            onClick={(e) => {
              e.stopPropagation();
              onDone();
            }}
          >
            Skip
          </button>
          <span className="tap">{full ? '▸' : ''}</span>
        </div>
      </div>
    </div>
  );
}

/** The late-night channel: commercials and bumps on an old set, after dawn. */
export function Channel({ spots, onDone, voice }: { spots: Spot[]; onDone: () => void; voice: boolean }) {
  const [i, setI] = useState(0);
  const [line, setLine] = useState(0);
  const s = spots[i];
  useEffect(() => {
    setLine(0);
    sfx('tv');
  }, [i]);
  useEffect(() => {
    if (line >= s.lines.length) return;
    if (voice && s.kind !== 'bump') say(s.lines[line], s.kind === 'news' ? 'news' : 'ad');
    const id = setTimeout(() => setLine((l) => l + 1), s.kind === 'bump' ? 1300 : 1900);
    return () => clearTimeout(id);
  }, [line, s, voice]);
  useEffect(() => () => hush(), []);
  const done = line >= s.lines.length;
  const next = () => {
    hush();
    if (!done) return setLine(s.lines.length);
    if (i + 1 < spots.length) setI(i + 1);
    else onDone();
  };
  return (
    <div className="screen channel" onClick={next}>
      <City theme="room" seed={2} className="bg-city dim" />
      <div className="tv">
        <div className={`tv-screen k-${s.kind}`} key={i}>
          {s.kind === 'ad' && s.motif && (
            <div className="tv-art">
              <Engraving d={{ ...card('runner'), art: { motif: s.motif, red: 'eyes', bg: 'rays' } }} />
            </div>
          )}
          <div className="tv-lines">
            {s.lines.slice(0, Math.max(1, line)).map((l, k) => (
              <p key={k} className={k === line - 1 ? 'now' : ''}>
                {l}
              </p>
            ))}
          </div>
          {done && s.tag && <div className="tv-tag">{s.tag}</div>}
          {s.kind === 'news' && <div className="tv-chyron">CHANNEL 62 · OVERNIGHT</div>}
        </div>
        <div className="tv-knobs">
          <i />
          <i />
        </div>
      </div>
      <div className="channel-nav">
        <span>Late-night television · {i + 1}/{spots.length}</span>
        <button
          className="skip"
          onClick={(e) => {
            e.stopPropagation();
            hush();
            onDone();
          }}
        >
          Turn it off
        </button>
      </div>
    </div>
  );
}
