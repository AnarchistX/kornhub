// Night 3, Dry Clothes: Lorraine Bell catches the Halvorsen case, finds a name in the phone records at
// 3 a.m., and meets the man who put Halvorsen in the river.
import type { Beat, Spot } from './story';

export const NIGHT3_INTRO: Beat[] = [
  {
    scene: 'river',
    caption: 'The Wells Street Bridge · December 11, 1993 · 10:48 p.m.',
    text: 'The body came up under the Wells Street Bridge at ten-fifteen. A man in his sixties, gray suit, wingtips. The suit is dry. The shoes are dry. There is a dry cigarette in his breast pocket and river water in his lungs.',
  },
  {
    scene: 'river',
    text: 'Lorraine Bell, homicide, night watch. Forty-one years old, nineteen years on the job, nineteen open cases. All nineteen of the victims ride in the back of her car. She has never once asked them to get out.',
  },
  {
    scene: 'river',
    who: 'The wagon man',
    text: 'Walter Halvorsen, of Halvorsen Pike and Company, LaSalle Street. Missing since Thursday. Lieutenant says it’s a jumper and he’d like it typed up by morning.',
  },
  {
    scene: 'river',
    who: 'Lorraine',
    text: 'A jumper who stayed dry for two days.',
  },
  {
    scene: 'river',
    who: 'The wagon man',
    text: 'Lieutenant says it’s a jumper.',
  },
  {
    scene: 'el',
    caption: 'The squad car',
    text: 'She sits in the car with the heater on and the window cracked. In the passenger seat, where he has sat since Cermak Road in 1986, is her partner, Eddie Ruiz. He is still wearing the vest that didn’t help.',
  },
  {
    scene: 'el',
    who: 'Eddie',
    text: 'Lo. A man doesn’t drown in dry clothes. Somebody put him in the river who didn’t want him wet.',
  },
  {
    scene: 'el',
    text: 'Since the Flood, the dead come up all over the city, and the department’s position is that they don’t. Bell’s position is that they’re witnesses. It has not done wonders for her career.',
  },
  {
    scene: 'el',
    who: 'Eddie',
    text: 'You know how this goes. Make them talk. Mark the ones that matter. Build the case till it holds. Then you hit once, and clean.',
  },
  {
    scene: 'el',
    who: 'Lorraine',
    text: 'And if the case is a man nobody can see?',
  },
  {
    scene: 'el',
    who: 'Eddie',
    text: 'Then you’d better be the one who sees him.',
  },
  {
    scene: 'river',
    caption: 'Night 3 · Dry Clothes',
    text: 'Halvorsen Pike, the Board of Trade, the lockup at Eleventh and State, the phone company, the county morgue. She has until dawn, before the department types the word “suicide.” Under the bridge, the river is giving up its dead to look at her.',
  },
];

/** 3 a.m.: Case Fourteen talks, and the phone company's records say the rest. */
export const CASE_FOURTEEN: Beat[] = [
  {
    scene: 'el',
    caption: 'The squad car · 3:10 a.m.',
    text: 'Somewhere in the Loop, Case Fourteen leans forward from the back seat. Male, about fifteen, 66th Place, 1991. Two years in that car, and he has never once told her his name.',
  },
  {
    scene: 'el',
    who: 'Case Fourteen',
    text: 'I called somebody. Last night. A psychic, on Western. Orion. He was all right. He didn’t charge me.',
  },
  {
    scene: 'el',
    who: 'Lorraine',
    text: 'You called a 900 number.',
  },
  {
    scene: 'el',
    who: 'Case Fourteen',
    text: 'I asked him if my mama’s okay. He told me the truth. Nobody tells me the truth.',
  },
  {
    scene: 'office',
    caption: 'Illinois Bell records · 3:24 a.m.',
    text: 'She has a friend in records who owes her for 1989. The friend pulls the toll tickets for Halvorsen Pike and for everyone on its payroll. Most of it is pork bellies. One line isn’t.',
  },
  {
    scene: 'office',
    text: 'Thursday, 10:58 p.m.: Halvorsen Pike, extension 14, a junior broker named Kaczmarek, talking to a client who died during the call. Saturday, 3:04 a.m.: Kaczmarek’s home phone in Back of the Yards dials 1-900-ORION-93. Twenty-three minutes.',
  },
  {
    scene: 'office',
    who: 'Eddie',
    text: 'Same number as the kid.',
  },
  {
    scene: 'office',
    who: 'Lorraine',
    text: 'Same number as the kid. Kaczmarek. Orion. Write them both down, Eddie.',
  },
  {
    scene: 'office',
    who: 'Eddie',
    text: 'I’m dead, Lo. I don’t write anything down.',
  },
];

export const NIGHT3_DAWN: Beat[] = [
  {
    scene: 'river',
    caption: 'The Wells Street Bridge · 5:51 a.m.',
    text: 'The Collector comes apart the way paper does in the rain: into trading slips, order tickets, carbon copies, a thousand of them blowing off the bridge into the river, which takes them upstream, the wrong way.',
  },
  {
    scene: 'river',
    text: 'The jacket is left hanging on the rail. Red, with a trader’s badge and no name. She bags it. It is bone dry. Inside the lining, in gold thread, is a list.',
  },
  {
    scene: 'river',
    text: 'HALVORSEN, W. has a line through it. Under it: KACZMAREK, T. Under that, a space left blank, like the stitcher was waiting to hear.',
  },
  {
    scene: 'el',
    caption: 'The squad car · 6:08 a.m.',
    text: 'The radio wakes up. The lieutenant: Halvorsen is a suicide, the paperwork is on his desk, and she should go home and get some sleep, Lorraine, for God’s sake.',
  },
  {
    scene: 'el',
    who: 'Lorraine',
    text: 'Copy.',
  },
  {
    scene: 'el',
    text: 'She looks at the jacket on the seat beside her. In the back, nineteen people lean forward to hear what she’ll say.',
  },
  {
    scene: 'el',
    who: 'Lorraine',
    text: 'Case twenty.',
  },
];

export const CHANNEL_NIGHT3: Spot[] = [
  { kind: 'bump', lines: ['it’s 6:20 a.m.', 'the river is running backwards.', 'like always.'] },
  {
    kind: 'news',
    lines: ['Police say the death of LaSalle Street broker Walter Halvorsen, 61, has been ruled a suicide.', 'The Wells Street Bridge was raised at 5:50 this morning. No ship was waiting.', 'A Halvorsen Pike & Co. spokesman says the firm is under new management. He did not say whose.'],
  },
  {
    kind: 'ad',
    motif: 'eye',
    lines: ['If you see something dead,', 'say nothing.', 'A message from the Chicago Police Department', 'and your alderman.'],
    tag: 'Keep Chicago Quiet',
  },
  {
    kind: 'ad',
    motif: 'phone',
    lines: ['Orion sees all.', 'Detectives, too.', '$3.99 a minute. Must be 18.', 'Badge not required.'],
    tag: '1-900-ORION-93',
  },
  {
    kind: 'ad',
    motif: 'ticker',
    lines: ['Halvorsen Pike & Co.', 'Ninety-one years on LaSalle Street.', 'Under new management.', 'Your account is in good hands.', 'Every hand.'],
    tag: 'Member, Chicago Board of Trade',
  },
  { kind: 'bump', lines: ['night 4', 'every dead fare in the city', 'wants the same address.', 'coming soon.'] },
];
