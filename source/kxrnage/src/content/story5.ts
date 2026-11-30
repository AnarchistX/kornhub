// Night 5, The Boiler: the night the Board of Trade's boiler goes out, Teo Marín climbs from the boiler
// room to the roof, finds his name on a board on a floor that isn't there, and at dawn finds four
// strangers in the lobby with the same address written down. The end of Act I.
import type { Beat, Spot } from './story';

export const NIGHT5_INTRO: Beat[] = [
  {
    scene: 'loop',
    caption: 'LaSalle Street · December 13, 1993 · 10:40 p.m.',
    text: 'At the foot of LaSalle Street stands the Chicago Board of Trade: forty-four floors of limestone, and on top, thirty-one feet of goddess. Teo Marín has cleaned it every night since 1968, from the boiler room to the roof.',
  },
  {
    scene: 'boiler',
    caption: 'The boiler room · 10:51 p.m.',
    text: 'Three floors down are the boilers. They were Gus Dombrowski’s for thirty-three years, until the winter of 1979, when Gus lay down beside number two and didn’t get up. Teo found him. Since then the pipes knock in a way the engineers can’t explain, and Teo answers them.',
  },
  {
    scene: 'boiler',
    who: 'Gus',
    text: 'Teo. Teo. The fire’s out.',
  },
  {
    scene: 'boiler',
    who: 'Teo',
    text: 'It’s December, Gus. She doesn’t go out in December.',
  },
  {
    scene: 'boiler',
    text: 'At 10:52 the pilot light on number two goes blue, then small, then out. The building starts to cool. Down in the freight tunnels, where the river came in during the Flood, something that has been cold since 1871 starts up the stairs, looking for a fire.',
  },
  {
    scene: 'boiler',
    who: 'Gus',
    text: 'That’s the burned, kid. The Fire took them, and fire’s all they know. Light her again and they’ll come to it. Keep her hot and you can turn it on them. Sweep up after them, and feed her what’s left.',
  },
  {
    scene: 'boiler',
    who: 'Teo',
    text: 'And if she runs too hot?',
  },
  {
    scene: 'boiler',
    who: 'Gus',
    text: 'Then she blows, and everybody’s warm for a minute. Watch the gauge.',
  },
  {
    scene: 'roof',
    caption: 'Night 5 · The Boiler',
    text: 'Forty-four floors. The burned coming up the stairs behind him. Something on the roof that has stood there since 1930 and has never once been looked at closely. His shift ends at six.',
  },
];

/** 3 a.m.: the freight elevator goes to a floor that isn't on the plans. */
export const FORTY_FIFTH: Beat[] = [
  {
    scene: 'office',
    caption: 'The freight elevator · 3:02 a.m.',
    text: 'The freight elevator goes up past forty-four. There is no forty-five; Teo has the floor plans in his locker. The car stops anyway, and the gate opens on a trading floor he has never cleaned.',
  },
  {
    scene: 'office',
    text: 'It’s a pit like the ones downstairs: an octagon of steps, a quote board, men in jackets shouting with their hands. But the jackets are all red, and nobody has a face, and what they’re trading is chalked up on the board.',
  },
  {
    scene: 'office',
    text: 'LOTS FOR SPRING DELIVERY. MARCH 20, 1994. KACZMAREK, T. WASHINGTON, J. BELL, L. HOLLIS, B. MARÍN, T.',
  },
  {
    scene: 'office',
    who: 'Gus',
    text: 'Kid. Kid, that’s you. You’re on the board.',
  },
  {
    scene: 'office',
    text: 'A runner turns with the chalk in his hand and writes a price next to Teo’s name. Then all of them stop shouting and look at him at once, with no faces.',
  },
  {
    scene: 'office',
    who: 'Teo',
    text: 'I’m just the janitor.',
  },
  {
    scene: 'office',
    who: 'Gus',
    text: 'Not tonight you’re not. Get back in the car.',
  },
];

export const NIGHT5_DAWN: Beat[] = [
  {
    scene: 'roof',
    caption: 'The roof · 5:57 a.m.',
    text: 'The goddess comes apart the way metal does in a fire hot enough: not all at once, but at the seams. The wheat first, then the corn, then the aluminum running down the pedestal like water.',
  },
  {
    scene: 'roof',
    text: 'When it’s over she’s back where she has always been, thirty-one feet tall and faceless, looking north up LaSalle Street the way she has since 1930. Under the building the boiler is running, and the burned have lain back down around it to sleep.',
  },
  {
    scene: 'boiler',
    caption: 'The boiler room · 6:04 a.m.',
    who: 'Gus',
    text: 'Pressure’s good, kid. You did good. Go home.',
  },
  {
    scene: 'boiler',
    who: 'Teo',
    text: 'The guard just called down, Gus. There’s four people in the lobby. They’re asking for the janitor.',
  },
  {
    scene: 'office',
    caption: 'The lobby · 6:10 a.m.',
    text: 'A broker in a damp suit with his grandmother’s deck in his pocket. A young man with a tarot deck and a pager. A homicide detective holding a ledger. A cab driver, her engine still running at the curb. Strangers. Each of them has the same address written down.',
  },
  {
    scene: 'office',
    who: 'The detective',
    text: 'Teo Marín? Lorraine Bell. I think you’ve seen our names.',
  },
  {
    scene: 'office',
    who: 'Teo',
    text: 'We don’t open till seven.',
  },
  {
    scene: 'office',
    who: 'The broker',
    text: 'That’s okay. We’ve got till March.',
  },
  {
    scene: 'loop',
    caption: 'End of Act I · First Snow',
    text: 'Five readers. One date. Spring delivery.',
  },
];

export const CHANNEL_NIGHT5: Spot[] = [
  { kind: 'bump', lines: ['it’s 6:20 a.m.', 'the heat’s back on.', 'downtown, anyway.'] },
  {
    kind: 'news',
    lines: ['The Chicago Board of Trade opened on time this morning after an overnight boiler failure.', 'Workers reported heat damage to a freight elevator shaft above the forty-fourth floor. The building has forty-four floors.', 'Early commuters said the statue of Ceres was facing south at dawn. By the opening bell she faced north again.'],
  },
  {
    kind: 'ad',
    motif: 'ticker',
    lines: ['The Exchange.', 'Spring wheat. Spring corn.', 'Spring delivery.', 'Five lots remaining.'],
    tag: 'LaSalle Street · By Appointment',
  },
  {
    kind: 'ad',
    motif: 'flame',
    lines: ['Is your building cold?', 'Is something coming up the stairs?', 'Dombrowski Boiler & Steam.', 'Licensed. Bonded. Deceased.'],
    tag: 'Since 1946',
  },
  {
    kind: 'ad',
    motif: 'eye',
    lines: ['Orion sees all.', 'Even March.', '$3.99 a minute. Must be 18.'],
    tag: '1-900-ORION-93',
  },
  { kind: 'bump', lines: ['end of act one', 'five readers.', 'one date.', 'act two: thaw. coming in the spring.'] },
];
