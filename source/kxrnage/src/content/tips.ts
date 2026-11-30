// Grandma's notes: the tutorial, written in pencil on index cards in the bottom of her deck box.
// Each one turns up the first time it's needed. Two of them, early in the first fight, wait for
// you to actually do the thing.

export type Focus = 'table' | 'hand' | 'end' | 'tells' | 'corpses' | 'cash' | 'nerve' | 'breath' | 'foe' | 'phone' | 'reading' | 'evidence' | 'interrogate' | 'meter' | 'drive' | 'flood' | 'boiler' | 'sweep' | 'harvest';

export interface Tip {
  id: string;
  text: string;
  /** 'read' waits for "Got it"; 'do' stays up until you've done it (and holds everything else back). */
  mode: 'read' | 'do';
  /** What it points at: those parts of the screen stay lit while the rest goes dark. */
  focus?: Focus | Focus[];
}

export const TIPS: Record<string, Tip> = {
  // the first fight, in order
  intro: {
    id: 'intro',
    mode: 'read',
    text: 'Teddy. If you’re reading this, they found you. Don’t run, they’re faster than you. The dead can’t talk like us, they talk in cards. So you answer in cards.',
  },
  table: {
    id: 'table',
    mode: 'read',
    focus: 'table',
    text: 'This is the table. Three lanes. Theirs is the top half, yours is the bottom. Every lane has a front space and a back space. The front does the fighting.',
  },
  place: {
    id: 'place',
    mode: 'do',
    focus: ['hand', 'breath'],
    text: 'Your cards cost Breath: the white dots by your Nerve. You get a little more every turn. Put one of your dead in a front space: tap the card, then tap the space.',
  },
  end: {
    id: 'end',
    mode: 'do',
    focus: 'end',
    text: 'Now end your turn. Your front row strikes straight ahead. If nothing is standing in front of them, they hit the reader across the table.',
  },
  tells: {
    id: 'tells',
    mode: 'read',
    focus: 'tells',
    text: 'See the red outlines on their side? That’s where their dead are coming next turn. The dead are honest that way. Put something in front of them, or kill what’s there first.',
  },
  threat: {
    id: 'threat',
    mode: 'read',
    focus: 'nerve',
    text: 'See the end of your Nerve flashing? That’s what they’ll take if you end your turn right now. The dead don’t bluff. Put something in their way, or kill it first.',
  },
  // as things come up
  rite: {
    id: 'rite',
    mode: 'read',
    focus: 'hand',
    text: 'Not every card is one of the dead. Some are rites: they do one thing and they’re gone. Tap one, then tap what you want it on.',
  },
  corpse: {
    id: 'corpse',
    mode: 'read',
    focus: 'corpses',
    text: 'When something dies it leaves a corpse in its lane: the little skulls. Some cards eat corpses. It says Feed on them. Nothing goes to waste, Teddy. That’s the first rule.',
  },
  raise: {
    id: 'raise',
    mode: 'read',
    text: 'When you put one of them down, it doesn’t leave. After the fight you can raise one of them into your deck, and then it fights for you. That’s what a reader is.',
  },
  cash: {
    id: 'cash',
    mode: 'read',
    focus: 'cash',
    text: 'You always could count money. Every one of theirs that goes down pays you a dollar, and some of your cards cost dollars, not Breath. Spend it here or spend it at the botánica. Not both.',
  },
  restless: {
    id: 'restless',
    mode: 'read',
    text: 'Some of the dead are Restless. The first time they die, they get back up. Mr. Breen never did know when to hang up.',
  },
  nerve: {
    id: 'nerve',
    mode: 'read',
    focus: 'nerve',
    text: 'Nerve is your hold on yourself. It doesn’t come back on its own. When it’s gone, so are you, and your card goes to whoever’s holding the deck. Eat something. Sit somewhere warm.',
  },
  // Ja'Monte: Nana, on the line
  spread: {
    id: 'spread',
    mode: 'read',
    text: 'Baby, before every fight you lay out three. What’s behind you happens now. What’s with you happens every turn. What’s coming lands on your fourth turn. Same card, different place, different meaning. Tap two to switch them, then lay them down.',
  },
  sight: {
    id: 'sight',
    mode: 'read',
    focus: 'tells',
    text: 'You’ve got the sight, Ja’Monte. Those red outlines aren’t guesses: they show you exactly what’s coming next turn, card and all. Nobody else at this table can do that. Use it.',
  },
  call: {
    id: 'call',
    mode: 'read',
    focus: 'phone',
    text: 'That’s the line ringing. Somebody dead wants a word. Pick up, and they help you every turn they’re on the line. It costs you a little Nerve each turn, and the line pays you two dollars a turn. Hang up when you’ve had enough.',
  },
  chute: {
    id: 'chute',
    mode: 'read',
    text: 'This is the man who built the hotel. Mind the middle lane, baby: every other turn the floor at the back of it gives way. Don’t leave anybody of yours standing there.',
  },
  // Lorraine: Eddie, from the back seat
  evidence: {
    id: 'evidence',
    mode: 'read',
    focus: 'evidence',
    text: 'Lo. You don’t win these on luck, you build a case. That folder is your Evidence. You get it by leaning on them, and every one you’ve marked that goes down adds to it. Some of your cards are paid for in Evidence, not Breath.',
  },
  interrogate: {
    id: 'interrogate',
    mode: 'read',
    focus: 'interrogate',
    text: 'Once a turn, for a Breath, you can lean on one of them. Hit Interrogate, then tap one of theirs. It gets marked, so it takes double from your strikes, you see what they’re holding, and the case gets a page of Evidence.',
  },
  warrant: {
    id: 'warrant',
    mode: 'read',
    focus: 'hand',
    text: 'See the folder on that card? It’s paid for in Evidence. A Warrant takes three pages and a marked target, and the target is gone. Clean. Build the case first, then spend it.',
  },
  collection: {
    id: 'collection',
    mode: 'read',
    text: 'That’s him, Lo. The man who put Halvorsen in the river. Every turn he calls in his contracts: anything of yours he’s marked takes two. Don’t let him mark your best, and kill what he’s marking with.',
  },
  // Birdie: Marv, on the radio
  meter: {
    id: 'meter',
    mode: 'read',
    focus: 'meter',
    text: 'Birdie, honey, the meter’s running. It goes up one every turn, and some of your fares run it up when they get in. Cards with a meter tag are paid for in clicks, not Breath. Whatever’s left on it when they go down, they pay you: two dollars a click.',
  },
  drive: {
    id: 'drive',
    mode: 'read',
    focus: 'drive',
    text: 'Once a turn you can drive. Hit Drive, tap one of yours, then tap the lane beside it. If one of yours is there, they trade places. Get your people out from in front of what’s coming, or into the lane where they’ll do some good.',
  },
  fare: {
    id: 'fare',
    mode: 'read',
    focus: 'hand',
    text: 'See the meter tag on that card? It costs clicks off the meter, not Breath. Spend them and you hit hard now. Keep them and they pay you at the end. Your call, honey. It always was.',
  },
  flood: {
    id: 'flood',
    mode: 'read',
    focus: 'flood',
    text: 'This is it, Birdie. The river’s under this street. Every other turn of his it comes up through one lane, left to right: everything of yours standing there goes under and takes two. The lane that’s next is lit. Drive them out of it.',
  },
  // Teo: Gus, in the pipes
  boiler: {
    id: 'boiler',
    mode: 'read',
    focus: 'boiler',
    text: 'Kid, that dial is the boiler. From five up she’s hot, and at the end of your turn she scalds every one of theirs standing in front. Cards with a flame on them burn heat instead of Breath. Watch the needle: at ten she blows, and everything on the table takes three. You too.',
  },
  sweep: {
    id: 'sweep',
    mode: 'read',
    focus: 'sweep',
    text: 'When they go down they leave something behind. Once a turn, hit Sweep and pick a lane: everything lying there goes in the boiler, two heat apiece. A clean floor and a hot boiler. That’s the whole job.',
  },
  heat: {
    id: 'heat',
    mode: 'read',
    focus: 'hand',
    text: 'See the flame on that card? It runs on heat, not Breath. Spend it and you hit hard, but she cools down. Keep her at five or better if you want the pipes working for you.',
  },
  redline: {
    id: 'redline',
    mode: 'read',
    focus: 'boiler',
    text: 'Easy, kid. She’s close to the red line. At ten she blows: three to everything on the table, theirs and yours, and two to you. Sometimes that’s exactly what you want. Make sure it’s what you want.',
  },
  harvest: {
    id: 'harvest',
    mode: 'read',
    focus: 'harvest',
    text: 'That’s her, kid. Every third turn she takes in the harvest: anything of yours with two Hold or less gets cut down. The tag under her name says when. Keep your people healthy, or keep them off her table.',
  },
  // the rest of the night
  map: {
    id: 'map',
    mode: 'read',
    text: 'Home is at the bottom of the map. Every stop costs time, and dawn is at the end of the line, and something is waiting there. Fights make you stronger. A diner puts your Nerve back. A botánica sells what you need. Choose.',
  },
  reward: {
    id: 'reward',
    mode: 'read',
    text: 'Pick one to raise. It goes in your deck for the rest of the night. Take the ones that hurt you. They’ll hurt them too.',
  },
  shop: {
    id: 'shop',
    mode: 'read',
    text: 'A botánica. Candles, oils, saints, dirt. Buy what you’ll use. And if a card in your deck is dead weight, pay to burn it. A thin deck finds what it needs.',
  },
  diner: {
    id: 'diner',
    mode: 'read',
    text: 'Eat something. Or sit with one of your cards and think about it a while, and it’ll come back stronger. You can’t do both. You never could.',
  },
  event: {
    id: 'event',
    mode: 'read',
    text: 'Not everything out at night wants to kill you. Some of it just wants to talk. Listen. Then be careful what you say yes to.',
  },
};
