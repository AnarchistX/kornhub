// What's said between the cards: the scenes that open and close a night, and the late-night
// channel that plays after dawn.
import type { Theme } from '../art/city';

export interface Beat {
  scene: Theme;
  caption?: string; // the place and time, top left, like an old cutscene
  who?: string; // a speaker's name; no name means narration
  text: string;
}

/**
 * The first night opens on what happened, then who Kaz is and what he owes, then the call. By the
 * time the elevator dings, you should know what the cards are, why the dead want him, and what
 * happens if he dies.
 */
export const NIGHT1_INTRO: Beat[] = [
  {
    scene: 'river',
    caption: 'Under the Loop · April 13, 1992',
    text: 'Nobody was hurt in the Flood. That’s what the papers said. The river broke into the old freight tunnels under the Loop and filled every basement downtown, and when the water went down, nobody was hurt.',
  },
  {
    scene: 'river',
    text: 'Nobody alive. Under Chicago there’s another Chicago: the old street level, buried when the city jacked itself up out of the mud in the 1850s. The dead live down there. The water let them out.',
  },
  {
    scene: 'loop',
    caption: 'LaSalle Street · December 9, 1993 · 10:51 p.m.',
    text: 'Teddy Kaczmarek can see them. He has since he was six, the winter his grandmother taught him to read her cards at the kitchen table in Back of the Yards.',
  },
  {
    scene: 'loop',
    who: 'Grandma',
    text: 'The dead can’t talk like us, Teddy. They talk in cards. A reader listens. A reader bargains. And when he has to, a reader binds them, and they go in his deck and they do what he says.',
  },
  {
    scene: 'office',
    caption: 'Halvorsen Pike & Co. · 14th floor',
    text: 'In 1987 Kaz used the gift once, to cover a trade that would have ruined him. He sold the only thing he owned that was worth anything: his own soul, as a future. It comes due on the first day of spring. He hasn’t touched the cards since.',
  },
  {
    scene: 'office',
    text: 'Now he sells pork belly futures to old men over the phone, on the fourteenth floor of a bucket shop across the street from the Board of Trade. The cleaners have gone home. Kaz hasn’t.',
  },
  {
    scene: 'office',
    who: 'Kaz',
    text: 'Mr. Breen. Teddy Kaczmarek, Halvorsen Pike. Sorry about the hour. I’m calling about your pork bellies.',
  },
  {
    scene: 'office',
    who: 'Mr. Breen',
    text: 'Teddy. Teddy, it’s dark in here. Is it dark where you are? There’s water on the floor. I don’t know where the water’s coming from.',
  },
  {
    scene: 'office',
    caption: '10:58 p.m.',
    text: 'At 10:58 the line goes quiet. Then it goes wet. Something on the other end breathes through water, slowly, like it’s learning how. Then it says his name.',
  },
  {
    scene: 'office',
    text: 'In the desk drawer, under the Rolodex, is his grandmother’s deck. There’s a new card on top. It says MR. BREEN, and the old man in the picture is holding a telephone. When the dead die near a reader, they go into his deck. She called it raising.',
  },
  {
    scene: 'office',
    text: 'Down the hall, the elevator dings. It’s coming up from the sub-basement, which flooded in April and never really dried. Every dead thing in the building just smelled a reader.',
  },
  {
    scene: 'office',
    who: 'Kaz',
    text: 'Okay. Okay, Grandma. I’m listening. Tell me what to do.',
  },
  {
    scene: 'loop',
    caption: 'Night 1 · Last Train Home',
    text: 'Home is Back of the Yards: eight miles south and seven hours from dawn. If he dies tonight, he doesn’t stay dead. Nobody does anymore. His card goes to whoever’s holding the deck.',
  },
];

/** The opening in three parts, so Grandma's lesson can sit between "tell me what to do" and the night. */
export const INTRO_STORY = NIGHT1_INTRO.slice(0, 10);
export const INTRO_LEAD = NIGHT1_INTRO.slice(10, 12); // the elevator, and Kaz asking her
export const INTRO_START = NIGHT1_INTRO.slice(12);

export const NIGHT1_DAWN: Beat[] = [
  {
    scene: 'yards',
    caption: 'The Union Stock Yards Gate · 5:56 a.m.',
    text: 'The thing at the gate comes apart the way a carcass does: all at once, then piece by piece. The pens go quiet. Somewhere a rooster that has no business being alive in Back of the Yards starts up, and keeps going.',
  },
  {
    scene: 'yards',
    who: 'Kaz',
    text: 'Hog butcher for the world. Yeah. Great. Fantastic. I need a cigarette and a new life.',
  },
  {
    scene: 'room',
    caption: 'Back of the Yards · 6:41 a.m.',
    text: 'The apartment is the way his grandmother left it. Her chair. Her saints on the radiator. The television, which has not been turned off since 1987, because she said the house should never be quiet in case somebody needed to come home.',
  },
  {
    scene: 'room',
    text: 'His deck is heavier than it was last night. He counts it on the kitchen table. Some of the cards are people he met on the way. One of them is still damp.',
  },
  {
    scene: 'room',
    who: 'Kaz',
    text: 'Okay. Okay, Grandma. I’m listening.',
  },
  {
    scene: 'room',
    text: 'On the television, between a mattress commercial and the farm report, a man in a red jacket with no face is reading the overnight prices. Pork bellies are up. Souls are up. He looks straight down the lens and says Kaz’s name, and the price next to it.',
  },
];

export interface Spot {
  kind: 'ad' | 'bump' | 'news';
  lines: string[]; // shown one after another
  tag?: string; // the phone number or sign-off
  motif?: string;
}

/** The late-night channel: what's on at dawn. */
export const CHANNEL_NIGHT1: Spot[] = [
  { kind: 'bump', lines: ['it’s 6:44 a.m.', 'you’re still up.', 'so are they.'] },
  {
    kind: 'ad',
    motif: 'phone',
    lines: ['Are you dead?', 'Does your family not call anymore?', 'Do you have unfinished business, or simply nowhere to be?', 'Operators are standing by.', 'They can no longer sit.'],
    tag: '1-800-REST-NOW',
  },
  {
    kind: 'ad',
    motif: 'eye',
    lines: ['Your love life. Your money. Your death.', 'Orion sees all.', '$3.99 a minute. Must be 18.', 'Must be alive, preferred.'],
    tag: '1-900-ORION-93',
  },
  {
    kind: 'news',
    lines: ['Overnight: a water main break on LaSalle Street.', 'The CTA reports “unusual ridership” on the Orange Line after 2 a.m.', 'The Union Stock Yards gate was found open. It has been welded shut since 1971.'],
  },
  {
    kind: 'ad',
    motif: 'bottle',
    lines: ['Brother Lyle has blessed Lake Michigan.', 'Personally. By phone.', 'Thirty-two ounces, $19.95.', 'Do not drink.', 'Do not not drink.'],
    tag: 'Resurrection Hour · Channel 62',
  },
  { kind: 'bump', lines: ['night 2', 'the psychic line is open.', 'orion picks up.'] },
];
