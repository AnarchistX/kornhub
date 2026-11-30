// Which scenes belong to which night: the opening, dawn, the late-night channel after, and the
// scenes that play partway through (Night 2: the call at 3 a.m.).
import { CHANNEL_NIGHT1, NIGHT1_DAWN, NIGHT1_INTRO, type Beat, type Spot } from './story';
import { CHANNEL_NIGHT2, KAZ_CALLS, NIGHT2_DAWN, NIGHT2_INTRO } from './story2';
import { CASE_FOURTEEN, CHANNEL_NIGHT3, NIGHT3_DAWN, NIGHT3_INTRO } from './story3';
import { CHANNEL_NIGHT4, KAZ_CAB, NIGHT4_DAWN, NIGHT4_INTRO } from './story4';
import { CHANNEL_NIGHT5, FORTY_FIFTH, NIGHT5_DAWN, NIGHT5_INTRO } from './story5';

export const STORIES: Record<string, { intro: Beat[]; dawn: Beat[]; channel: Spot[] }> = {
  night1: { intro: NIGHT1_INTRO, dawn: NIGHT1_DAWN, channel: CHANNEL_NIGHT1 },
  night2: { intro: NIGHT2_INTRO, dawn: NIGHT2_DAWN, channel: CHANNEL_NIGHT2 },
  night3: { intro: NIGHT3_INTRO, dawn: NIGHT3_DAWN, channel: CHANNEL_NIGHT3 },
  night4: { intro: NIGHT4_INTRO, dawn: NIGHT4_DAWN, channel: CHANNEL_NIGHT4 },
  night5: { intro: NIGHT5_INTRO, dawn: NIGHT5_DAWN, channel: CHANNEL_NIGHT5 },
};

/** "The story so far": after Night 1's opening, what happened on each night you've survived. */
export const RECAP: Record<string, Beat[]> = {
  night1: [
    {
      scene: 'yards',
      caption: 'Night 1 · Last Train Home',
      text: 'Kaz made it home to Back of the Yards by dawn. The thing at the stockyards gate came apart. On the morning television a man in a red jacket with no face read the overnight prices: pork bellies, souls, and Kaz’s name, with a price next to it.',
    },
  ],
  night2: [
    {
      scene: 'hotline',
      caption: 'Night 2 · Orion Sees All',
      text: 'Ja’Monte Washington worked the psychic line on Western Avenue and walked home down 63rd Street with his dead grandmother on the phone. At 3 a.m. Kaz called Orion, drunk, to ask when he’d die. At dawn a letter postmarked 1893 offered to buy Ja’Monte’s gift.',
    },
  ],
  night3: [
    {
      scene: 'river',
      caption: 'Night 3 · Dry Clothes',
      text: 'Detective Lorraine Bell pulled Kaz’s boss out of the river in dry clothes. The phone company gave her two names: Kaczmarek, and Orion. The man who killed him came apart into trading slips on the Wells Street Bridge, and the lining of his jacket listed who was next.',
    },
  ],
  night4: [
    {
      scene: 'cab',
      caption: 'Night 4 · No Such Address',
      text: 'Birdie Hollis drove the dead to an address that hasn’t existed since 1925, and found the old market under Wacker Drive where they’re sold by the pound. The ledger named the buyer, the Exchange, and the date of delivery: March 20, 1994.',
    },
  ],
  night5: [
    {
      scene: 'boiler',
      caption: 'Night 5 · The Boiler',
      text: 'Teo Marín kept the Board of Trade’s boiler lit while the burned came up the stairs, and found his own name on a board on a floor that isn’t there. At dawn the other four were waiting in the lobby. Five readers. One date. Spring delivery.',
    },
  ],
};

export const INTERLUDES: Record<string, Beat[]> = { 'kaz-calls': KAZ_CALLS, 'case-fourteen': CASE_FOURTEEN, 'kaz-cab': KAZ_CAB, 'forty-fifth': FORTY_FIFTH };
