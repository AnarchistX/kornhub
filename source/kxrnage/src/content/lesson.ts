// Grandma's lesson: the first fight, at the elevator, before the map. Your hand and theirs are
// dealt in a set order and their turns are written in advance (foes.ts, 'elevator'), so every
// note can talk about the exact cards on the table. scripts/lesson.ts plays it through.
import type { Inst, Rank } from '../engine/types';

export interface LessonStep {
  id: string;
  /** Which of your turns it belongs to (1 is the first). */
  turn: number;
  text: string;
  /**
   * What stays lit: a part of the screen ('hand', 'end', 'tells', 'nerve', 'breath', 'corpses',
   * 'cash', 'table', 'undo', 'ask'), a card in your hand ('card:bagman'), a unit on the table
   * ('unit:ward-voter'), or a space ('space:lane-side-rank', side 0 is yours, rank 0 the front).
   */
  focus?: string[];
  /** Show this card big, with its parts named. */
  anatomy?: string;
  /** Nothing else can happen until you do this. Without it, the note waits for "Okay, Grandma". */
  do?: { play: string; lane?: number; rank?: Rank; on?: string } | { end: true } | { ask: true };
}

/** Kaz's deck for the lesson, top card last: the first five are his opening hand, then two a turn. */
const DRAWS = ['bagman', 'runner', 'cold-call', 'mr-breen', 'runner', 'margin', 'tip-sheet', 'bagman', 'cold-call', 'runner', 'grease'];
export const LESSON_DECK: Inst[] = DRAWS.slice()
  .reverse()
  .map((def, i) => ({ iid: i + 1, def }));

export const LESSON: LessonStep[] = [
  // ------------------------------------------------ turn 1: reading a card, killing one of theirs
  {
    id: 'hello',
    turn: 1,
    text: 'Teddy. If you’re reading this, something found you. Don’t run, they’re faster than you. The dead can’t talk like us. They talk in cards, so you answer in cards. I’ll walk you through the first one.',
  },
  {
    id: 'anatomy',
    turn: 1,
    anatomy: 'bagman',
    text: 'Read a card like this. The corner is what it costs. Bottom left is its power: how hard it hits. Bottom right is its hold: how much it can take before it goes down. The words say anything else it does.',
  },
  {
    id: 'breath',
    turn: 1,
    focus: ['breath'],
    text: 'You pay for cards with Breath, the white dots. Two this turn, one more every turn after that, up to five. What you don’t spend, you lose.',
  },
  {
    id: 'their-card',
    turn: 1,
    focus: ['unit:ward-voter'],
    text: 'That one came up in the elevator: a Ward Voter. One power, one hold. At the end of their turn it hits whatever is in front of it. Nothing is, so it would hit you. The red number on it says by how much.',
  },
  {
    id: 'kill',
    turn: 1,
    focus: ['card:bagman', 'space:1-0-0'],
    do: { play: 'bagman', lane: 1, rank: 0 },
    text: 'Put your Bag Man in front of it. Two power against one hold. And you hit first: your cards strike at the end of your turn, so the Voter goes down before it ever swings.',
  },
  {
    id: 'preview',
    turn: 1,
    focus: ['unit:bagman', 'unit:ward-voter'],
    text: 'See the skull on the Voter? Before you end a turn, the table shows you every blow: the number on the edge of a card is what it’ll hit for, and a skull is what goes down. Yours are gold. Theirs are red.',
  },
  {
    id: 'end1',
    turn: 1,
    focus: ['end'],
    do: { end: true },
    text: 'Now end your turn, and watch.',
  },
  // ------------------------------------------------ turn 2: the tells, blocking, a rite
  {
    id: 'carry',
    turn: 2,
    focus: ['corpses'],
    text: 'Two damage on a card with one hold: the extra carried through to the one holding their deck. And it left a corpse in the lane, the little skull. Some cards eat them.',
  },
  {
    id: 'hurt',
    turn: 2,
    focus: ['nerve'],
    text: 'Their Drowned Temp hit you, because nothing stood in front of it. That bar is your Nerve. It doesn’t come back on its own, and when it’s gone, so are you.',
  },
  {
    id: 'tells',
    turn: 2,
    focus: ['tells'],
    text: 'The red outlines are where their next ones are going. They decided at the start of your turn, and the dead don’t change their minds. The numbers say how hard they’ll hit when they get there.',
  },
  {
    id: 'block',
    turn: 2,
    focus: ['card:mr-breen', 'space:2-0-0'],
    do: { play: 'mr-breen', lane: 2, rank: 0 },
    text: 'Something that hits for two is coming out of the elevator. Put Mr. Breen in front of it. He can take three, so he takes the hit and you don’t. That’s blocking.',
  },
  {
    id: 'rite',
    turn: 2,
    focus: ['card:cold-call', 'unit:drowned-temp'],
    do: { play: 'cold-call', on: 'drowned-temp' },
    text: 'Not every card is one of the dead. Cold Call is a rite: it does one thing and it’s gone. It deals two. The Drowned Temp only has two. Put it down before it hits you again.',
  },
  {
    id: 'end2',
    turn: 2,
    focus: ['end'],
    do: { end: true },
    text: 'Your Bag Man and Mr. Breen have nothing in front of them now, so they’ll hit the reader. End your turn.',
  },
  // ------------------------------------------------ turn 3: your call
  {
    id: 'blocked',
    turn: 3,
    focus: ['unit:mr-breen', 'unit:river-hand'],
    text: 'Nothing got through to you. That River Hand drowns what it hits, though: Mr. Breen is under water and can’t strike this turn. Hover over any card to read what its words mean, theirs too.',
  },
  {
    id: 'free',
    turn: 3,
    focus: ['ask', 'undo'],
    do: { ask: true },
    text: 'They’re down to four Nerve. You can finish this, this turn. From here, you choose. Undo takes back a play until you end the turn. And if you can’t see the way, ask me.',
  },
];

/** The notes a finished lesson already covered, so the first real fight doesn't repeat them. */
export const LESSON_COVERS = ['intro', 'table', 'place', 'end', 'tells', 'threat', 'rite', 'corpse'];
