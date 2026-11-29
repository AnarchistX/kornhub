// What's said between the cards: the scenes that open and close a night, and the late-night
// channel that plays after dawn.
import type { Theme } from '../art/city';

export interface Beat {
  scene: Theme;
  caption?: string; // the place and time, top left, like an old cutscene
  who?: string; // a speaker's name; no name means narration
  text: string;
}

export const NIGHT1_INTRO: Beat[] = [
  {
    scene: 'loop',
    caption: 'LaSalle Street · December 9, 1993 · 10:51 p.m.',
    text: 'LaSalle Street runs like a canyon through the Loop. At the bottom of it stands the Board of Trade, forty-five floors of limestone, and on top of that stands Ceres, goddess of the harvest, with a sheaf of wheat in one hand and a bag of corn in the other and no face at all.',
  },
  {
    scene: 'office',
    caption: 'Halvorsen Pike & Co. · 14th floor',
    text: 'Halvorsen Pike is a bucket shop on the fourteenth floor across the street. The cleaners have gone home. Teddy Kaczmarek has not.',
  },
  {
    scene: 'office',
    who: 'Kaz',
    text: 'Mr. Breen. Teddy Kaczmarek, Halvorsen Pike. Sorry about the hour. I’m calling about your pork bellies.',
  },
  {
    scene: 'office',
    text: 'Walter Breen is seventy-eight and lives alone in Rogers Park, and since August Kaz has sold him eleven thousand dollars of pork belly futures he will never understand.',
  },
  {
    scene: 'office',
    who: 'Mr. Breen',
    text: 'Teddy. Teddy, it’s dark in here. Is it dark where you are? There’s water on the floor. I don’t know where the water’s coming from.',
  },
  {
    scene: 'office',
    caption: '10:58 p.m.',
    text: 'At 10:58 the line goes quiet. Then it goes wet. Something on the other end of it breathes through water, slowly, like it’s learning how.',
  },
  {
    scene: 'office',
    text: 'In the desk drawer, under the Rolodex, are his grandmother’s cards. He hasn’t touched them since 1987. There is a new one on top of the deck. It says MR. BREEN, and the man in the picture is holding a telephone.',
  },
  {
    scene: 'office',
    who: 'Kaz',
    text: 'No. No, no. I sold that. I sold all of that.',
  },
  {
    scene: 'office',
    text: 'Down the hall, the elevator dings. It’s coming up from the sub-basement. Nobody is in the sub-basement. The sub-basement flooded in April and never really dried.',
  },
  {
    scene: 'loop',
    caption: 'Night 1 · Last Train Home',
    text: 'Get home, Kaz. Back of the Yards is eight miles south and seven hours from dawn, and the dead are coming up through every basement in between.',
  },
];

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
  { kind: 'bump', lines: ['night 2', 'coming soon.'] },
];
