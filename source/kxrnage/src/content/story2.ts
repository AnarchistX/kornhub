// Night 2, Orion Sees All: Ja'Monte's shift on the psychic line, the call at 3 a.m., and morning in
// his mother's kitchen.
import type { Beat, Spot } from './story';

export const NIGHT2_INTRO: Beat[] = [
  {
    scene: 'hotline',
    caption: 'Western Avenue · December 10, 1993 · 10:52 p.m.',
    text: 'The Orion Psychic Line is a storefront in a strip mall on Western Avenue, between a currency exchange and a beauty supply. Eight booths, eight phones, one space heater. The sign in the window says ORION SEES ALL in purple neon. The S has been out since August.',
  },
  {
    scene: 'hotline',
    text: 'Ja’Monte Washington is twenty, a sophomore at UIC, accounting. He works the overnight shift, eleven to seven: four-fifty an hour, plus a quarter for every minute he keeps a caller on the line. The money goes to tuition, his mother’s rent, and his little sister’s braces, in that order.',
  },
  {
    scene: 'hotline',
    who: 'Ja’Monte',
    text: 'Orion sees all. Orion sees… you’ve been thinking about somebody. Somebody who hasn’t called you back.',
  },
  {
    scene: 'hotline',
    text: 'He learned the patter from a library book. Everybody has somebody who hasn’t called them back. It was the easiest money in Chicago.',
  },
  {
    scene: 'river',
    caption: 'April 13, 1992',
    text: 'Then the river came up through the tunnels under the Loop, and the calls changed. Since the Flood, about one call in ten comes from somebody who’s dead. They don’t know the number. They just get through.',
  },
  {
    scene: 'hotline',
    text: 'They want what everybody wants: to know if somebody’s okay, to know what happens next. And Ja’Monte, who never believed a word of it, started knowing. Not guessing. Knowing, the way you know a column of numbers adds up.',
  },
  {
    scene: 'hotline',
    text: 'His grandmother came up from Mississippi in 1958 with a deck of cards wrapped in a church handkerchief. She set a plate for the dead every Sunday. He used to be embarrassed by that. He keeps her deck in his backpack now, next to his calculator.',
  },
  {
    scene: 'hotline',
    caption: '11:52 p.m.',
    text: 'Line one lights up. He knows the ring before he picks up: two short, one long. Nobody has called him that way since 1987.',
  },
  {
    scene: 'hotline',
    who: 'Nana',
    text: 'Baby, it’s Nana. Don’t talk, listen. They’re coming up the lines tonight, all of them, and they know where you’re sitting. Go to your mama’s. Don’t take the bus.',
  },
  {
    scene: 'hotline',
    who: 'Ja’Monte',
    text: 'Nana. You’ve been dead six years.',
  },
  {
    scene: 'hotline',
    who: 'Nana',
    text: 'And I’m still the one calling to check on you. Now go. And Ja’Monte? Don’t you go downtown on the twentieth of March. Not for money. Not for nobody.',
  },
  {
    scene: 'hotline',
    text: 'Every light on the switchboard comes on at once. In the next booth, Denise takes her headset off very slowly and looks at him like he did this.',
  },
  {
    scene: 'street63',
    caption: 'Night 2 · Orion Sees All',
    text: 'His mother’s place is on Union Avenue, two miles east down 63rd Street, past the currency exchange, the yards, the old Sears, and the post office at Wallace. The dead want what a reader can tell them, and they’ve all got his number.',
  },
];

/** At 3 a.m., a payphone on 63rd Street rings for Orion. It's Kaz. */
export const KAZ_CALLS: Beat[] = [
  {
    scene: 'street63',
    caption: '63rd and Ashland · 3:04 a.m.',
    text: 'A payphone on the corner is ringing. It rings like it knows him. He picks up, because that is the job.',
  },
  {
    scene: 'street63',
    who: 'A man, drunk',
    text: 'Yeah. Hi. Is this— the commercial said Orion sees all. Is this Orion?',
  },
  {
    scene: 'street63',
    who: 'Ja’Monte',
    text: 'Orion sees all. Three ninety-nine a minute. You sound like you’ve been drinking, sir.',
  },
  {
    scene: 'street63',
    who: 'A man, drunk',
    text: 'Yesterday morning a man with no face read my name on the farm report. Next to a price. I’d like to know when I’m going to die. That’s all. Just when.',
  },
  {
    scene: 'street63',
    text: 'Ja’Monte doesn’t reach for the patter. He doesn’t need it. He sees a white man in a cheap suit at a kitchen table in Back of the Yards, saints on the radiator, a deck of cards, and a date written in red.',
  },
  {
    scene: 'street63',
    who: 'Ja’Monte',
    text: 'March twentieth. Downtown. At the top of a building with a woman standing on the roof.',
  },
  {
    scene: 'street63',
    text: 'On the other end, a long quiet. A lighter, twice.',
  },
  {
    scene: 'street63',
    who: 'Kaz',
    text: 'That’s the equinox. That’s the day my paper comes due.',
  },
  {
    scene: 'street63',
    who: 'Ja’Monte',
    text: '…That’s the day my grandmother told me not to go downtown.',
  },
  {
    scene: 'street63',
    who: 'Kaz',
    text: 'Then don’t. Hey. Kid. What’s your real name?',
  },
  {
    scene: 'street63',
    who: 'Ja’Monte',
    text: 'That’ll be eleven ninety-seven, sir.',
  },
  {
    scene: 'street63',
    text: 'The line goes dead. The meter keeps running.',
  },
];

export const NIGHT2_DAWN: Beat[] = [
  {
    scene: 'post',
    caption: '63rd and Wallace · 5:49 a.m.',
    text: 'The Doctor comes apart into paper: guest registers, prescriptions, letters, all in the same brown ink, all of it blowing down 63rd Street. The post office is just a post office. The first mail truck pulls in on time.',
  },
  {
    scene: 'post',
    who: 'Ja’Monte',
    text: 'Nope. Nah. I’m going to bed. I’m going to bed for a week.',
  },
  {
    scene: 'room',
    caption: 'Union Avenue · 6:20 a.m.',
    text: 'His mother’s kitchen. His sister asleep on the couch with the TV on. On the table, under foil, a plate nobody’s eating from. His mother says she doesn’t believe in any of that. She sets it every Sunday anyway.',
  },
  {
    scene: 'room',
    text: 'He counts his deck on the table. It’s heavier than it was at eleven. Some of the cards are people he met on the way. One of them is still ringing.',
  },
  {
    scene: 'room',
    text: 'The mail slot clatters. One envelope, cream paper, no stamp. Postmarked Chicago, May 1, 1893. Addressed to ORION.',
  },
  {
    scene: 'room',
    text: 'Inside is a card on Board of Trade letterhead: THE EXCHANGE IS PLEASED TO MAKE AN OFFER ON YOUR GIFT. PRICE TO BE DISCUSSED. A REPRESENTATIVE WILL CALL. At the bottom, where a signature should be, someone has drawn a jacket. It’s red.',
  },
  {
    scene: 'room',
    who: 'Ja’Monte',
    text: '…How much?',
  },
];

export const CHANNEL_NIGHT2: Spot[] = [
  { kind: 'bump', lines: ['it’s 6:31 a.m.', 'your mama’s up.', 'act natural.'] },
  {
    kind: 'ad',
    motif: 'zora',
    lines: ['Is Orion busy?', 'Call Madame Zora.', 'She sees all of it.', 'And she’s nicer about it.', '$4.99 a minute. First three minutes free.'],
    tag: '1-900-ZODIAC',
  },
  {
    kind: 'news',
    lines: ['The Englewood post office at 63rd and Wallace is closed this morning after carriers reported “a smell.”', 'The CTA says the 63rd Street night bus completed its route with no driver.', 'Sears, Roebuck declined to comment on lights seen inside its Englewood store, closed since 1976.'],
  },
  {
    kind: 'ad',
    motif: 'candle',
    lines: ['Uncrossing oil. Fast luck. Road opener.', 'Steady Work. Come to Me. Leave Me Alone.', 'If it’s crossed, we cross it back.'],
    tag: 'Mr. Dee’s Spiritual Supply · 63rd and Ashland',
  },
  {
    kind: 'ad',
    motif: 'ticker',
    lines: ['The Chicago Board of Trade.', 'We make markets in everything.', 'Everything.'],
    tag: 'Futures · Options · Other',
  },
  { kind: 'bump', lines: ['night 3', 'somebody’s boss is in the river.', 'in dry clothes.', 'coming soon.'] },
];
