// Night 4, No Such Address: Birdie Hollis drives the dead to an address that isn't there, picks up a
// live one at 3 a.m. who knows what the address means, and finds out what's for sale at the end of it.
import type { Beat, Spot } from './story';

export const NIGHT4_INTRO: Beat[] = [
  {
    scene: 'cab',
    caption: 'Lake Street · December 12, 1993 · 10:41 p.m.',
    text: 'The Wolf Point Cab Company has run nights out of the same garage under the Lake Street El since 1936. Birdie Hollis has driven for it since 1962. Thirty-one years, one cab, one medallion: 1187.',
  },
  {
    scene: 'cab',
    text: 'Since the Flood, about one fare in three is dead. Birdie doesn’t mind. The dead don’t get sick in the back, they don’t argue about the route, and they pay, in whatever they had on them when they went: Indian Heads, Liberty dimes, wheat pennies.',
  },
  {
    scene: 'cab',
    who: 'The radio',
    text: 'Eleven-eighty-seven. Birdie, honey, you there?',
  },
  {
    scene: 'cab',
    text: 'Marv Shapiro ran the dispatch board on the overnight for twenty-two years. In the blizzard of ’79 he went out to dig a cab out of a drift on Lower Wacker and didn’t come back. He still runs the board. The company has never once brought it up.',
  },
  {
    scene: 'cab',
    who: 'Birdie',
    text: 'Go ahead, Marv.',
  },
  {
    scene: 'cab',
    who: 'Marv',
    text: 'It’s happening again. Every dead fare in the city is asking for the same address. Nineteen South Water Street.',
  },
  {
    scene: 'cab',
    who: 'Birdie',
    text: 'There’s no South Water Street. They tore it out in 1925 to build the drive.',
  },
  {
    scene: 'cab',
    who: 'Marv',
    text: 'I know it, honey. So do they. They want to go anyway. And they’re not asking nice tonight.',
  },
  {
    scene: 'under',
    text: 'Somewhere under Wacker Drive is a street that isn’t there, and every dead thing in Chicago wants a ride to it. Some of them won’t wait for her to pull over.',
  },
  {
    scene: 'cab',
    who: 'Marv',
    text: 'You know the rules. Keep the meter running. Keep moving. Don’t stop where they want you to stop.',
  },
  {
    scene: 'cab',
    caption: 'Night 4 · No Such Address',
    text: 'Navy Pier, Michigan Avenue, the S-curve, Taylor Street, and at the end of the line, the address that isn’t there. The meter is running. It’s a long way to dawn.',
  },
];

/** 3 a.m.: a live fare in front of the Board of Trade, with something in a red jacket behind him. */
export const KAZ_CAB: Beat[] = [
  {
    scene: 'loop',
    caption: 'LaSalle Street · 2:58 a.m.',
    text: 'A man flags her down in front of the Board of Trade, in the snow, in a suit, with no coat. He’s alive. She can tell because he’s shaking.',
  },
  {
    scene: 'cab',
    who: 'The fare',
    text: 'Back of the Yards. Forty-seventh and Wood. Please. And don’t take Wacker.',
  },
  {
    scene: 'cab',
    text: 'In the mirror, a man in a red trading jacket is standing at the curb where her fare just was. There is nothing above the collar. He doesn’t wave her down. He watches the cab go.',
  },
  {
    scene: 'cab',
    text: 'In the back, her dead fares have moved to the far side of the seat, as far from the live man as they can get. They’re saying the address under their breath, the way they do. Nineteen South Water Street. Nineteen South Water Street.',
  },
  {
    scene: 'cab',
    who: 'The fare',
    text: 'My grandmother used to say that. When somebody died owing, she said they went down to South Water Street.',
  },
  {
    scene: 'cab',
    who: 'Birdie',
    text: 'What’s down there?',
  },
  {
    scene: 'cab',
    who: 'The fare',
    text: 'The market. She said that’s where they sell you.',
  },
  {
    scene: 'cab',
    caption: '47th and Wood · 3:31 a.m.',
    text: 'He pays with a twenty, says his name is Kaz, and doesn’t wait for change. The dead don’t move back across the seat until his door is shut.',
  },
  {
    scene: 'cab',
    who: 'Marv',
    text: 'Honey. They’re not going to that address. They’re being delivered.',
  },
];

export const NIGHT4_DAWN: Beat[] = [
  {
    scene: 'under',
    caption: '19 South Water Street · 5:52 a.m.',
    text: 'The Commission Man comes apart on his own scale, a pound at a time: onions, then ledgers, then the dead he bought, each of them climbing out of the brass pan and walking away down the old street toward the river.',
  },
  {
    scene: 'under',
    text: 'The awnings go dark one by one. The street is a street, and then a wall, and she’s standing in Lower Wacker beside the cab with the motor running and the meter at nineteen dollars and ninety-three cents.',
  },
  {
    scene: 'under',
    text: 'His ledger is lying on the pavement. Every one of her fares is in it, with a weight and a price. At the top of the page is the buyer: THE EXCHANGE, LASALLE STREET. At the bottom, the date of delivery: MARCH 20, 1994.',
  },
  {
    scene: 'cab',
    caption: 'Lake Street · 6:15 a.m.',
    text: 'She drives back to the garage with the back seat empty for the first time since the Flood. It’s very quiet.',
  },
  {
    scene: 'cab',
    who: 'Marv',
    text: 'That’s the last of them, Birdie. Go home.',
  },
  {
    scene: 'cab',
    who: 'Birdie',
    text: 'Marv. What’s March twentieth?',
  },
  {
    scene: 'cab',
    text: 'The radio hisses for a long time. Then he tells her: the first day of spring. The day the futures come due.',
  },
  {
    scene: 'cab',
    who: 'Birdie',
    text: 'Then I guess I’m working that night.',
  },
];

export const CHANNEL_NIGHT4: Spot[] = [
  { kind: 'bump', lines: ['it’s 6:30 a.m.', 'the meter’s off.', 'for once.'] },
  {
    kind: 'news',
    lines: ['Drivers on Lower Wacker reported a door in the river wall overnight. City engineers say there is no door.', 'Navy Pier’s renovation is on schedule for 1995. A foreman says the ballroom lights were on all night.', 'A 1959 Cadillac hearse was pulled from the river at the Clark Street dock. It was dry inside.'],
  },
  {
    kind: 'ad',
    motif: 'cab',
    lines: ['Wolf Point Cab.', 'Nights since 1936.', 'We go where you’re going.', 'Even there.'],
    tag: 'Living or otherwise',
  },
  {
    kind: 'ad',
    motif: 'ticker',
    lines: ['The Chicago Board of Trade.', 'Spring wheat. Spring corn.', 'Spring delivery.', 'March 20.'],
    tag: 'Futures · Options · Other',
  },
  {
    kind: 'ad',
    motif: 'phone',
    lines: ['Orion sees all.', 'Even where you’re going.', '$3.99 a minute. Must be 18.', 'Must not be for sale.'],
    tag: '1-900-ORION-93',
  },
  { kind: 'bump', lines: ['night 5', 'the boiler is out.', 'the burned are coming up the stairs.', 'coming soon.'] },
];
