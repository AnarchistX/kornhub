// Payphones and séances: the strange little stops between fights. Each choice says what it costs
// before you take it, unless the point is that you don't know.

export interface EventApi {
  rnd(): number;
  hurt(n: number): void;
  heal(n: number): void;
  cash(n: number): void;
  money(): number;
  addCard(def: string, up?: boolean): void;
  hasCard(def: string): boolean;
  upgradeCard(def: string): boolean;
  upgradeRandom(): string | null;
  pick(kind: 'remove' | 'upgrade'): void;
  fight(foe: string, bonusCash?: number): void;
  keepsake(id: string): boolean;
  hasKeepsake(id: string): boolean;
  /** Ja'Monte: a Major Arcana for his spread. */
  tarot(id: string): boolean;
  hasTarot(id: string): boolean;
}

export interface Choice {
  label: string;
  hint?: string; // what it costs or gives, when that's known
  can?: (a: EventApi) => boolean;
  do: (a: EventApi) => string; // what happens, in a sentence or two
}

export interface Ev {
  id: string;
  kind: 'phone' | 'seance';
  title: string;
  text: string;
  motif: string;
  choices: Choice[];
}

const E: Record<string, Ev> = {};
const add = (e: Ev) => (E[e.id] = e);
export const event = (id: string) => E[id];
export const allEvents = () => Object.values(E);

add({
  id: 'mother',
  kind: 'phone',
  title: 'Two Short, One Long',
  motif: 'phone',
  text: 'The payphone on the platform is ringing. You know the ring: two short, one long, the way your mother used to call the house. Your mother has been dead since 1986.',
  choices: [
    {
      label: 'Answer it.',
      hint: '−4 Nerve, a card from the river',
      do: (a) => {
        a.hurt(4);
        a.addCard(a.rnd() < 0.5 ? 'undertow' : 'river-hand');
        return 'She says your name the way she used to. She says she’s cold. She says the river’s in the walls now, Teddy, the river’s in all the walls. When you hang up your sleeve is wet to the elbow.';
      },
    },
    {
      label: 'Hang it up without listening.',
      hint: 'Coins',
      do: (a) => {
        a.cash(10);
        return 'The return slot coughs up coins. Old ones: Mercury dimes, a buffalo nickel, a 1919 penny gone green. Ten dollars, give or take. Nobody else on the platform looks up.';
      },
    },
    {
      label: 'Let it ring.',
      do: () => 'It rings until the train comes. It’s still ringing when the doors close. It rings, very faintly, inside your coat, where you don’t keep a phone.',
    },
  ],
});

add({
  id: 'hot-dog',
  kind: 'phone',
  title: 'No Ketchup',
  motif: 'hotdog',
  text: 'A hot dog stand is open at one in the morning, under a single bulb. The man behind the counter has been dead since 1959; you can tell because you can see the menu board through him. “Polish?” he says.',
  choices: [
    {
      label: 'A Polish with everything.',
      hint: '$4, +10 Nerve',
      can: (a) => a.money() >= 4,
      do: (a) => {
        a.cash(-4);
        a.heal(10);
        return 'Onions, mustard, sport peppers. It’s the best thing you’ve eaten all year. You try not to think about which year it was made in.';
      },
    },
    {
      label: 'Ask for ketchup.',
      hint: 'A fight',
      do: (a) => {
        a.fight('maxwell', 10);
        return 'He goes very still. The grill stops hissing. Somewhere down the block, every stall on Maxwell Street opens at once.';
      },
    },
    {
      label: 'Keep walking.',
      do: () => '“Your loss,” he says, to nobody, the way he’s said it every night since 1959.',
    },
  ],
});

add({
  id: 'brother-lyle',
  kind: 'phone',
  title: 'Resurrection Hour',
  motif: 'tv',
  text: 'Every TV in the laundromat window is showing the same man: Brother Lyle, sweating through a white suit, holding up a bottle of lake water. “YOU,” he says, and points through the glass. “Man in the trench coat. Call now.”',
  choices: [
    {
      label: 'Call the number.',
      hint: '$15, burn a card from your deck',
      can: (a) => a.money() >= 15,
      do: (a) => {
        a.cash(-15);
        a.pick('remove');
        return 'A woman takes your card number and says Brother Lyle will pray on it personally. Something in your deck goes quiet. You don’t remember which.';
      },
    },
    {
      label: 'Take a bottle from the display.',
      hint: '−2 Nerve, Blessed Lake Water',
      do: (a) => {
        a.hurt(2);
        a.addCard('lake-water');
        return 'The label says DO NOT DRINK. The water says nothing. Something in it says your name, once, very quietly.';
      },
    },
    {
      label: 'Unplug the sets.',
      do: () => 'You pull every plug in the place. Every set keeps playing. Brother Lyle smiles at you from all of them. You leave.',
    },
  ],
});

add({
  id: 'pork-bellies',
  kind: 'phone',
  title: 'Bellies Are Up',
  motif: 'pager',
  text: 'Your pager goes off: BELLIES UP 911. You haven’t had a battery in it since Thanksgiving.',
  choices: [
    {
      label: 'Buy.',
      hint: '$15, could pay $35',
      can: (a) => a.money() >= 15,
      do: (a) => {
        a.cash(-15);
        if (a.rnd() < 0.6) {
          a.cash(35);
          return 'You call it in from a payphone that smells like the river. By the time you hang up you’re twenty dollars up. You don’t ask who filled the order.';
        }
        return 'Limit down before you’ve hung up. Somebody on the other end of the line laughs, wetly, and keeps your fifteen dollars.';
      },
    },
    {
      label: 'Sell short.',
      hint: '+$12, and a Debt',
      do: (a) => {
        a.cash(12);
        a.addCard('debt');
        return 'You sell what you don’t own. You’re good at that. The pager buzzes once more: INTEREST.';
      },
    },
    {
      label: 'Throw it in the river.',
      do: () => 'It beeps all the way down. It beeps after it hits the water. It’s still beeping when you’re two blocks away.',
    },
  ],
});

add({
  id: 'commuter',
  kind: 'phone',
  title: 'Is This Wacker?',
  motif: 'drowned',
  text: 'A man sits down next to you on the El. He’s soaked through in December, and his shoes squelch. “Is this the stop for Wacker?” he asks. “I’ve been trying to get to Wacker since April.”',
  choices: [
    {
      label: 'Tell him the truth: Wacker’s behind you.',
      hint: 'He comes with you',
      do: (a) => {
        a.addCard('the-soaked');
        return 'He nods, slowly, the way you nod at bad news you already knew. At the next stop he doesn’t get off. He gets in. Your deck is heavier by one wet card.';
      },
    },
    {
      label: 'Tell him yes, this is Wacker.',
      hint: '+$8',
      do: (a) => {
        a.cash(8);
        return 'He thanks you and steps off between stations. He leaves a damp five-dollar bill and three old quarters on the seat.';
      },
    },
    {
      label: 'Change cars.',
      do: () => 'The next car is empty. The seat where you sit down is wet.',
    },
  ],
});

add({
  id: 'voter',
  kind: 'phone',
  title: 'Fifty-First Ward',
  motif: 'ballot',
  text: 'A man in a car coat falls into step beside you and hands you a voter registration card. It has your name on it. WARD: 51. PRECINCT: 13. STATUS: DECEASED.',
  choices: [
    {
      label: 'Sign it.',
      hint: 'Two Ward Voters',
      do: (a) => {
        a.addCard('ward-voter');
        a.addCard('ward-voter');
        return '“Welcome to the 51st,” he says. “We take care of our own.” Two strangers start walking a block behind you, and keep it up.';
      },
    },
    {
      label: 'Ask what’s in it for you.',
      hint: '+$20, and a Debt',
      do: (a) => {
        a.cash(20);
        a.addCard('debt');
        return 'He counts out twenty dollars in old bills. “Consider it an advance,” he says. “The Ward always collects.”';
      },
    },
    {
      label: 'Tear it up.',
      hint: '−5 Nerve',
      do: (a) => {
        a.hurt(5);
        return 'Every streetlight on the block goes out at once. When they come back on he’s gone, and somebody has written your name on the sidewalk in chalk.';
      },
    },
  ],
});

// ---------------------------------------------------------------- séances

add({
  id: 'grandma',
  kind: 'seance',
  title: 'The Back Room',
  motif: 'candle',
  text: 'In the back room of a botánica, behind a curtain of plastic beads, a woman lights a seven-day candle and asks who you’d like to talk to. The room smells like Florida Water and wet plaster.',
  choices: [
    {
      label: 'Your grandmother.',
      hint: 'Her rosary, if she still has it',
      do: (a) => {
        if (a.keepsake('rosary')) return '“Teddy,” she says, in Polish, the way she said it when you were small and in trouble. When the candle gutters there’s a rosary on the table, still warm.';
        const up = a.upgradeRandom();
        return up ? `She’s already given you everything she had. She sits with your cards instead. Your ${up} feels steadier.` : 'She’s already given you everything she had. She just holds your hand until the candle goes out.';
      },
    },
    {
      label: 'Mr. Breen.',
      hint: 'Upgrade Mr. Breen',
      can: (a) => a.hasCard('mr-breen'),
      do: (a) => {
        a.upgradeCard('mr-breen');
        return '“Teddy,” he says. “About my account.” You tell him the truth for once. He takes it better than you deserve. Mr. Breen is upgraded.';
      },
    },
    {
      label: 'Whoever’s waiting.',
      hint: 'A fight, and +$20 after',
      do: (a) => {
        a.fight(a.rnd() < 0.5 ? 'river' : 'platform', 20);
        return 'The candle goes out. Somebody else lights it.';
      },
    },
  ],
});
add({
  id: 'priest',
  kind: 'seance',
  title: 'Confession',
  motif: 'saint',
  text: 'A side door of St. Bridget’s is open at three in the morning. There’s a priest in the confessional who has been dead since the parish closed, and he’s waiting. “It’s been a long time,” he says. It has.',
  choices: [
    {
      label: 'Confess.',
      hint: 'Burn a card from your deck, heal 6',
      do: (a) => {
        a.heal(6);
        a.pick('remove');
        return 'You tell him about 1987. He listens to the whole thing. When you come out, something you were carrying isn’t there anymore.';
      },
    },
    {
      label: 'Steal from the poor box.',
      hint: '+$25, a Haunting',
      do: (a) => {
        a.cash(25);
        a.addCard('haunting');
        return 'Twenty-five dollars in coins and one rosary bead. On the way out, the door of the confessional opens behind you, and stays open.';
      },
    },
    {
      label: 'Sit in the back pew a while.',
      hint: '+6 Nerve',
      do: (a) => {
        a.heal(6);
        return 'Nobody bothers you. For ten minutes nobody, living or dead, wants anything from you at all.';
      },
    },
  ],
});

// ---------------------------------------------------------------- Night 2: payphones on 63rd Street

add({
  id: 'orion-caller',
  kind: 'phone',
  title: 'Is This Orion?',
  motif: 'phone',
  text: 'The payphone outside the currency exchange is ringing. You pick up out of habit. “Is this Orion? They said Orion picks up.” A woman’s voice, wet and far away. She drowned in her basement in April of ’92. She wants to know if her son is eating.',
  choices: [
    {
      label: 'Tell her the truth.',
      hint: '−3 Nerve, Lonely Heart',
      do: (a) => {
        a.hurt(3);
        a.addCard('lonely-heart');
        return 'You tell her he isn’t. You tell her he’s thinner than he should be and sleeps in his clothes. She says thank you like you did her a favor. When you hang up there’s a card in your pocket that wasn’t there before.';
      },
    },
    {
      label: 'Tell her he’s fine.',
      hint: '+$8',
      do: (a) => {
        a.cash(8);
        return 'You tell her he eats like a horse. She’s so relieved she tips: eight dollars in old silver, warm from somewhere. You feel like a professional. You feel like garbage.';
      },
    },
  ],
});
add({
  id: 'zodiac-call',
  kind: 'phone',
  title: 'First Three Minutes Free',
  motif: 'zora',
  text: 'A payphone rings as you pass it. A woman with a voice like a cigarette ad says, “This is Madame Zora. I know who you are, Orion. Let’s talk business.”',
  choices: [
    {
      label: 'Hear her out.',
      hint: '+$15, a curse',
      do: (a) => {
        a.cash(15);
        a.addCard('haunting');
        return 'Fifteen dollars a night to send your dead her way. You say you’ll think about it. She says she already knows what you’ll say, and that she’s sending you something to remember her by. There’s a chill in your deck now.';
      },
    },
    {
      label: 'Read her back.',
      hint: '−2 Nerve, a Major Arcana for your spread',
      do: (a) => {
        a.hurt(2);
        const got = a.tarot('moon') || a.tarot('judgement');
        return got
          ? 'You tell her what you see: a girl from Gary, Indiana, a train ticket, a man she never told. The line goes very quiet. “Keep it,” she says, and hangs up. There’s a new card in your tarot, face up, like it’s been waiting.'
          : 'You tell her what you see. She tells you you’re wrong, which is how you know you’re right. She hangs up first.';
      },
    },
    {
      label: 'Hang up on her.',
      do: () => 'You hang up. It rings again right away. You let it ring. It rings for two blocks.',
    },
  ],
});
add({
  id: 'denise',
  kind: 'phone',
  title: 'Denise, From the Next Booth',
  motif: 'phone',
  text: 'Payphone. It’s Denise from the office, whispering. “Ja’Monte? The lines won’t stop. They’re all asking for you. What do I tell them?”',
  choices: [
    {
      label: 'Tell her to go home and lock the door.',
      hint: 'Heal 4',
      do: (a) => {
        a.heal(4);
        return 'She says okay. She says you’re crazy. She says be careful, and means it. You feel better for having said it.';
      },
    },
    {
      label: 'Tell her to take the calls and log the minutes.',
      hint: '+$12, −3 Nerve',
      do: (a) => {
        a.cash(12);
        a.hurt(3);
        return 'She does. Twelve dollars of commission shows up on your sheet by morning, and you can feel every one of those calls on the back of your neck.';
      },
    },
  ],
});
add({
  id: 'policy-wheel',
  kind: 'phone',
  title: 'The Numbers',
  motif: 'ticket',
  text: 'A payphone rings outside a candy store that closed in 1974. A man asks for your number. “Your dream number, son. Policy’s still running. The wheel never stopped.”',
  choices: [
    {
      label: 'Play 4-11-44.',
      hint: '$5 for a one-in-three shot at $30',
      can: (a) => a.money() >= 5,
      do: (a) => {
        a.cash(-5);
        if (a.rnd() < 1 / 3) {
          a.cash(30);
          return 'He calls back four minutes later. “Hit,” he says. Thirty dollars in a damp envelope is wedged in the coin return.';
        }
        return 'He calls back four minutes later. “Close,” he says, which is what they always say. Nana played that number for thirty years.';
      },
    },
    {
      label: 'Play the date Nana gave you.',
      hint: '−4 Nerve, a Major Arcana for your spread',
      do: (a) => {
        a.hurt(4);
        const got = a.tarot('death') || a.tarot('devil');
        return got
          ? 'You say 3-20. The man on the line goes quiet. Then he laughs, and keeps laughing, and the laughing turns into a dial tone. A new card turns up in your tarot. It isn’t a threat. It’s a receipt.'
          : 'You say 3-20. He laughs until the line goes dead.';
      },
    },
    {
      label: 'Hang up.',
      do: () => 'You hang up. Across the street a light goes off in a window that’s been bricked over since you were born.',
    },
  ],
});

// ---------------------------------------------------------------- Night 2: séances

add({
  id: 'sunday-plate',
  kind: 'seance',
  title: 'A Plate for the Dead',
  motif: 'candle',
  text: 'A kitchen window on 64th Street, lit. Somebody has set a place at the table: greens, cornbread, a chicken thigh, sweet tea, under foil. Nobody’s sitting there. Yet. The back door is open about an inch.',
  choices: [
    {
      label: 'Sit down and eat.',
      hint: 'Heal 10',
      do: (a) => {
        a.heal(10);
        return 'It’s still warm. Somebody’s grandmother made this, and she’d want you to have seconds. You don’t. You leave the plate cleaner than you found it.';
      },
    },
    {
      label: 'Leave money under the plate.',
      hint: '−$5, a Major Arcana for your spread',
      can: (a) => a.money() >= 5,
      do: (a) => {
        a.cash(-5);
        const got = a.tarot('world') || a.tarot('star') || a.tarot('moon');
        return got
          ? 'Nana always said you pay the dead what you owe them. You leave five, because you owe more. When you look back the plate is empty, and there’s a card under it.'
          : 'You leave five. When you look back the plate is empty. That’s all.';
      },
    },
    {
      label: 'Take the cornbread for the road.',
      hint: 'Upgrade a random card',
      do: (a) => {
        const n = a.upgradeRandom();
        return n ? `It’s still warm. You eat it walking. ${n} feels steadier for it.` : 'It’s still warm. You eat it walking.';
      },
    },
  ],
});
add({
  id: 'channel-62',
  kind: 'seance',
  title: 'Resurrection Hour',
  motif: 'tv',
  text: 'A television in a laundromat window is playing Brother Lyle’s Resurrection Hour at three in the morning. He stops mid-sermon and looks straight at you. “You. Yes, you, son. With the backpack. Call now.”',
  choices: [
    {
      label: 'Call the number.',
      hint: '−$15, Blessed Lake Water',
      can: (a) => a.money() >= 15,
      do: (a) => {
        a.cash(-15);
        a.addCard('lake-water');
        return 'An operator takes your order and tells you Brother Lyle will pray on it personally. A bottle is waiting in the dryer when you hang up. It’s already warm.';
      },
    },
    {
      label: 'Change the channel.',
      hint: 'Party Line',
      do: (a) => {
        a.addCard('party-line');
        return 'The next channel is an ad for Orion. It’s your voice, over a man in a turban who isn’t you. You laugh so hard something comes loose, and it’s in your hand when you stop.';
      },
    },
    {
      label: 'Unplug the TV.',
      hint: 'Heal 3',
      do: (a) => {
        a.heal(3);
        return 'Quiet. Real quiet, for the first time all night.';
      },
    },
  ],
});

// ---------------------------------------------------------------- Night 3: payphones and the radio

add({
  id: 'dispatch',
  kind: 'phone',
  title: 'Ten-One',
  motif: 'phone',
  text: 'The radio in the squad car crackles. “Any car. Ten-one, officer needs help, Twelfth and Michigan.” There has been nothing at Twelfth and Michigan since they tore down the old station in 1958. The voice is a patrolman who died there.',
  choices: [
    {
      label: 'Roll on it.',
      hint: 'A fight, +$12',
      do: (a) => {
        a.fight('lockup', 12);
        return 'You hit the lights. Twelfth and Michigan is a parking lot. In the middle of it, under one streetlight, the 1958 lockup is waiting with its doors open.';
      },
    },
    {
      label: 'Tell him help isn’t coming.',
      hint: '−3 Nerve, Beat Cop',
      do: (a) => {
        a.hurt(3);
        a.addCard('beat-cop');
        return 'You tell him it’s 1993. A long quiet on the radio. Then he asks if he can ride along. You tell him there’s room in the back.';
      },
    },
    {
      label: 'Turn the radio off.',
      do: () => 'You turn it off. It turns itself back on at the next light. You let it talk.',
    },
  ],
});
add({
  id: 'informant-call',
  kind: 'phone',
  title: 'Ricky',
  motif: 'phone',
  text: 'A payphone outside a closed pawnshop rings as you walk past. “Bell. It’s Ricky. Ricky Spano. I know, I know, I’m dead. I still got something for you.”',
  choices: [
    {
      label: 'Pay him.',
      hint: '−$10, upgrade a random card',
      can: (a) => a.money() >= 10,
      do: (a) => {
        a.cash(-10);
        const n = a.upgradeRandom();
        return `You leave ten dollars on the shelf under the phone. “Halvorsen owed money to people who don’t take money,” Ricky says. ${n ? `${n} feels sharper for knowing it.` : ''}`;
      },
    },
    {
      label: 'Lean on him.',
      hint: '−2 Nerve, Lineup',
      do: (a) => {
        a.hurt(2);
        a.addCard('lineup');
        return 'You tell him you know where he’s buried. He gives you three names and hangs up crying. You write them down. Two of them are dead too.';
      },
    },
    {
      label: 'Hang up.',
      do: () => 'You hang up. He calls back. You hang up again. Ricky never did know when to quit.',
    },
  ],
});
add({
  id: 'reporter',
  kind: 'phone',
  title: 'The Morning Paper',
  motif: 'phone',
  text: 'A payphone rings beside you on Randolph Street. A reporter from the morning paper, alive, eager, and nobody should know you’re here. “Detective Bell? Is it true Walter Halvorsen was found in dry clothes?”',
  choices: [
    {
      label: 'Off the record.',
      hint: '+$12, −2 Nerve',
      do: (a) => {
        a.cash(12);
        a.hurt(2);
        return 'You give her the dry suit and the dry cigarette, and nothing else. She sends a messenger with an envelope for “expenses.” The department will know by noon.';
      },
    },
    {
      label: 'Ask what she knows.',
      hint: 'Polygraph',
      do: (a) => {
        a.addCard('polygraph');
        return 'She knows Halvorsen Pike was under investigation in 1987 and the file vanished. She knows more than she should. You ask how. “A man in a red jacket called the newsroom,” she says.';
      },
    },
    {
      label: 'No comment.',
      do: () => 'No comment. She thanks you like you said something. Maybe you did.',
    },
  ],
});
add({
  id: 'widow',
  kind: 'phone',
  title: 'Mrs. Halvorsen',
  motif: 'phone',
  text: 'The widow calls the payphone on the bridge. She is alive. She is not surprised. “Walter said they’d come for him. He said it was in the contract. He said he signed it in 1987 to save the firm.”',
  choices: [
    {
      label: 'Ask about the contract.',
      hint: '−3 Nerve, Indictment',
      do: (a) => {
        a.hurt(3);
        a.addCard('indictment');
        return 'She reads it to you over the phone. It isn’t a loan agreement. It’s a futures contract, and the commodity is Walter. There are other names on the schedule. She reads those too.';
      },
    },
    {
      label: 'Tell her you’re sorry.',
      hint: 'Heal 4',
      do: (a) => {
        a.heal(4);
        return 'She says thank you. She says nobody else has said it. She says he was a hard man to be married to, and she misses him anyway.';
      },
    },
  ],
});

// ---------------------------------------------------------------- Night 3: séances

add({
  id: 'back-seat',
  kind: 'seance',
  title: 'The Back Seat',
  motif: 'ghost',
  text: 'You pull over under the El and turn off the engine. In the mirror, all nineteen of them are looking at you. The girl in the yellow coat, 1984, speaks first. She always speaks first.',
  choices: [
    {
      label: 'Listen to them.',
      hint: 'Heal 8',
      do: (a) => {
        a.heal(8);
        return 'They talk about the weather, mostly. About the Bears. About a song one of them can’t remember the name of. You sit there with them a while. It helps. It always helps.';
      },
    },
    {
      label: 'Ask them for help.',
      hint: 'One of the Nineteen, upgraded',
      do: (a) => {
        a.addCard('one-of-nineteen', true);
        return 'One of them gets out of the car and walks beside you. She says she’s tired of riding in the back.';
      },
    },
    {
      label: 'Tell them you’re close.',
      hint: '−2 Nerve, upgrade 2 random cards',
      do: (a) => {
        a.hurt(2);
        const x = a.upgradeRandom();
        const y = a.upgradeRandom();
        return `They don’t believe you. They never believe you. They lean forward anyway.${x || y ? ` ${[x, y].filter(Boolean).join(' and ')} come back stronger.` : ''}`;
      },
    },
  ],
});
add({
  id: 'holy-name',
  kind: 'seance',
  title: 'Holy Name',
  motif: 'candle',
  text: 'Holy Name Cathedral, two in the morning. In 1926 somebody shot a man on these steps; the holes in the cornerstone were patched, but you can still find them with your fingers. Inside, one confessional light is on.',
  choices: [
    {
      label: 'Confess.',
      hint: 'Burn a card from your deck',
      do: (a) => {
        a.pick('remove');
        return 'You tell the screen everything you never put in a report. Nobody answers. When you come out, something you were carrying is gone.';
      },
    },
    {
      label: 'Light a candle for the nineteen.',
      hint: '−$5, heal 6',
      can: (a) => a.money() >= 5,
      do: (a) => {
        a.cash(-5);
        a.heal(6);
        return 'Nineteen candles, five dollars. The box says a dollar each. You owe the church fourteen dollars. Add it to the list.';
      },
    },
    {
      label: 'Find the bullet holes.',
      hint: 'Service Revolver, upgraded',
      do: (a) => {
        a.addCard('service-revolver', true);
        return 'Your fingers find them in the dark. Ten of them, patched over. Your hand goes to your hip on its own. Some things a cop never forgets.';
      },
    },
  ],
});

// ---------------------------------------------------------------- Night 4: the radio and the fares

add({
  id: 'radio-marv',
  kind: 'phone',
  title: 'What’s Your Twenty?',
  motif: 'phone',
  text: 'The radio: “Eleven-eighty-seven, what’s your twenty?” It’s Marv. He’s been dead since the blizzard of ’79, and he still runs the board on the overnight.',
  choices: [
    {
      label: 'Take the pickup.',
      hint: 'A fight, +$12',
      do: (a) => {
        a.fight('hotel', 12);
        return '“Pickup at the Lorelei,” Marv says. “The doorman’s been whistling for an hour.” The Lorelei closed in 1971. The doorman is whistling anyway.';
      },
    },
    {
      label: 'Ask him to keep you company.',
      hint: 'Heal 6',
      do: (a) => {
        a.heal(6);
        return 'He talks you through the lights on Wacker like it’s 1971: the Cubs, the Sox, the mayor. You don’t feel alone. You aren’t.';
      },
    },
    {
      label: 'Ask him about the address.',
      hint: '−3 Nerve, Collect the Fare',
      do: (a) => {
        a.hurt(3);
        a.addCard('collect-the-fare');
        return '“The old market,” Marv says. “They buried it when they built the drive. The dead go down there to be weighed.” And then? The radio hisses. “Then they’re sold, honey. Charge them for the ride.”';
      },
    },
  ],
});
add({
  id: 'fare-orion',
  kind: 'phone',
  title: 'A Call for Orion',
  motif: 'phone',
  text: 'A dead man in a camel coat gets in at Clark and Division and asks if you’d mind stopping at a payphone. He has to call Orion. “He’ll tell me where I’m going,” he says. “He told my sister.”',
  choices: [
    {
      label: 'Stop at a payphone.',
      hint: 'Heal 5',
      do: (a) => {
        a.heal(5);
        return 'You wait with the meter off while he talks. Twenty-three minutes. When he gets back in he isn’t crying anymore. “Nineteen South Water Street,” he says. “Orion says it’s a market. Orion says not to go.”';
      },
    },
    {
      label: 'Tell him where he’s going.',
      hint: '+$8, −2 Nerve',
      do: (a) => {
        a.cash(8);
        a.hurt(2);
        return 'You tell him: South Water Street. He pays in Liberty dimes, eight dollars’ worth, and doesn’t look at you the rest of the way.';
      },
    },
    {
      label: 'Turn up the radio.',
      do: () => 'You turn up the radio. He gets out at a light. They always get out at a light.',
    },
  ],
});
add({
  id: 'medallion',
  kind: 'phone',
  title: 'The Medallion',
  motif: 'coin',
  text: 'At the cab stand on Rush Street a man in a car coat taps on your window. He’s holding out a city medallion, number 1187, the same as yours. “Yours is a copy, honey. This one’s the real one. Belonged to a driver who went in the river.”',
  choices: [
    {
      label: 'Buy it.',
      hint: '−$15, upgrade a random card',
      can: (a) => a.money() >= 15,
      do: (a) => {
        a.cash(-15);
        const n = a.upgradeRandom();
        return `Fifteen dollars. It’s cold and heavy and it fits the bracket on your dash like it was made for it.${n ? ` ${n} comes back stronger.` : ''}`;
      },
    },
    {
      label: 'Ask whose it was.',
      hint: '−2 Nerve, Night Dispatcher',
      do: (a) => {
        a.hurt(2);
        a.addCard('night-dispatcher');
        return '“Marv Shapiro’s,” he says. “He didn’t need it anymore.” Marv never drove a cab in his life. You take it anyway. The radio is very quiet the rest of the block.';
      },
    },
    {
      label: 'Roll the window up.',
      do: () => 'You roll the window up. He’s still standing at the stand when you pull away. He’s still standing there in the mirror three blocks later.',
    },
  ],
});
add({
  id: 'airport-fare',
  kind: 'phone',
  title: 'O’Hare',
  motif: 'ticket',
  text: 'The radio sends you to the Palmer House for an airport run. He’s waiting under the marquee in a gray flannel suit, with a ticket for Northwest Orient to Minneapolis, December 1958.',
  choices: [
    {
      label: 'Take him to O’Hare.',
      hint: '+$20, −4 Nerve',
      do: (a) => {
        a.cash(20);
        a.hurt(4);
        return 'Forty minutes up the Kennedy in the snow. At the terminal he pays you twenty dollars in 1958 money and walks through a wall where a gate used to be.';
      },
    },
    {
      label: 'Tell him he missed it.',
      hint: 'Airport Run',
      do: (a) => {
        a.addCard('airport-run');
        return 'You tell him the flight left thirty-five years ago. He sits there a long time. Then he hands you the ticket. “Somebody should use it.”';
      },
    },
    {
      label: 'Off duty.',
      do: () => 'You flip on the off-duty light. He waves at the next cab, and the next. Nobody stops for him. Nobody has stopped for him since 1958.',
    },
  ],
});

// ---------------------------------------------------------------- Night 4: séances

add({
  id: 'archer',
  kind: 'seance',
  title: 'Archer Avenue',
  motif: 'grave',
  text: 'Past the city line on Archer Avenue, by the cemetery gates, a girl in a white dress and dancing shoes has her thumb out. It’s ten degrees. She gets in without a word and asks you to take her home.',
  choices: [
    {
      label: 'Take her home.',
      hint: 'Heal 8',
      do: (a) => {
        a.heal(8);
        return 'She gives you an address on South Damen. You drive. At the cemetery gates she says “here,” and when you look, the back seat is empty and the window is down. You feel better than you have in years. You don’t know why.';
      },
    },
    {
      label: 'Ask her name.',
      hint: 'The Girl on Archer Avenue',
      do: (a) => {
        a.addCard('archer-avenue');
        return 'She tells you. Then she asks if she can ride with you a while, since you asked. Nobody ever asks.';
      },
    },
    {
      label: 'Tell her you know what she is.',
      hint: 'Burn a card from your deck',
      do: (a) => {
        a.pick('remove');
        return 'She says she knows what you are, too. When she gets out at the gates she takes something with her, something you were carrying. It was heavier than you knew.';
      },
    },
  ],
});
add({
  id: 'coin-jar',
  kind: 'seance',
  title: 'The Coin Jar',
  motif: 'coin',
  text: 'Under the driver’s seat is a pickle jar of every old coin the dead ever paid you: Indian Heads, Liberty dimes, a Columbian half-dollar from the World’s Fair. Tonight the jar is warm.',
  choices: [
    {
      label: 'Spend it.',
      hint: '+$15',
      do: (a) => {
        a.cash(15);
        return 'A coin dealer on Clark Street stays open all night for reasons he won’t discuss. He gives you fifteen dollars for the lot and won’t touch the Columbian half.';
      },
    },
    {
      label: 'Count it.',
      hint: 'Old Coins, upgraded',
      do: (a) => {
        a.addCard('old-coins', true);
        return 'You count it on the dash under the dome light, the way your father counted his tips. It comes to more than it did last week. It always does.';
      },
    },
    {
      label: 'Throw a coin in the river.',
      hint: 'Upgrade a card',
      do: (a) => {
        a.pick('upgrade');
        return 'For the ferryman. You throw the Columbian half off the Wells Street Bridge, and something under the ice says thank you.';
      },
    },
  ],
});

// ---------------------------------------------------------------- Night 5: the house phones

add({
  id: 'car-six',
  kind: 'phone',
  title: 'Car Six',
  motif: 'phone',
  text: 'The emergency phone in the elevator bank rings. Car six is stuck between twenty and twenty-one. There has been nobody in car six since the cable let go in 1961. Somebody is pressing the alarm anyway.',
  choices: [
    {
      label: 'Go up and open it.',
      hint: 'A fight, +$12',
      do: (a) => {
        a.fight('lobby', 12);
        return 'You crank the doors open with the hand key. Car six is full, shoulder to shoulder, everybody facing the front. They all get off on your floor.';
      },
    },
    {
      label: 'Talk them down.',
      hint: 'Heal 5',
      do: (a) => {
        a.heal(5);
        return 'You tell them the car is safe, the cable is new, the building is warm. They believe you. You almost believe you.';
      },
    },
    {
      label: 'Ask for the operator.',
      hint: '−2 Nerve, Elevator Operator, upgraded',
      do: (a) => {
        a.hurt(2);
        a.addCard('elevator-operator', true);
        return '“Going up,” she says, and the car starts to move, and keeps moving, past twenty-one, past forty-four. Then it stops at your floor and she steps out to work for you.';
      },
    },
  ],
});
add({
  id: 'margin-desk',
  kind: 'phone',
  title: 'The Night Desk',
  motif: 'phone',
  text: 'A phone on the trading floor rings at the clearing desk. A trader, very polite, very far away: his margin call came in on the twenty-ninth of October, 1929, and he’d like to cover it now, if somebody would be so kind.',
  choices: [
    {
      label: 'Take his money.',
      hint: '+$14, −3 Nerve',
      do: (a) => {
        a.cash(14);
        a.hurt(3);
        return 'Fourteen dollars in silver certificates come up the pneumatic tube from nowhere. You can hear him thanking you as you hang up. You can hear him falling as you hang up.';
      },
    },
    {
      label: 'Tell him the market closed.',
      hint: 'Upgrade a random card',
      do: (a) => {
        const n = a.upgradeRandom();
        return `“Closed,” he says. “Well. Thank you. Thank you for telling me.” The line goes quiet in a way that sounds like rest.${n ? ` ${n} comes back stronger.` : ''}`;
      },
    },
    {
      label: 'Let it ring.',
      do: () => 'You let it ring. It rings until the bell starts the market tomorrow. It has been ringing since 1929.',
    },
  ],
});
add({
  id: 'nilda',
  kind: 'phone',
  title: 'Nilda',
  motif: 'phone',
  text: 'The phone at the security desk rings and it’s his wife, who died in 1990, calling the way she always called, at two, to ask if he ate. “Teo. It’s cold. Is the building cold? Our apartment is cold.”',
  choices: [
    {
      label: 'Talk with her a while.',
      hint: 'Heal 8',
      do: (a) => {
        a.heal(8);
        return 'You tell her about the boiler. She tells you about her sister. Neither of you says anything about 1990. It’s the best twenty minutes of the night.';
      },
    },
    {
      label: 'Ask her what’s on the roof.',
      hint: '−3 Nerve, The Great Fire',
      do: (a) => {
        a.hurt(3);
        a.addCard('great-fire');
        return '“The lady, Teo. The tall one with no face. She’s turned around. She’s looking at the building now.” A pause. “Burn it out of her, mi amor. Burn it all out of her.”';
      },
    },
    {
      label: 'Tell her to go back to sleep.',
      do: () => 'She says she will. She says she’s proud of you. The dial tone sounds like her humming.',
    },
  ],
});
add({
  id: 'detective-call',
  kind: 'phone',
  title: 'A Detective',
  motif: 'phone',
  text: 'An outside line rings at the security desk at 2:30 in the morning. “This is Detective Bell, Chicago Police, homicide. Is this the night man at the Board of Trade? I have a ledger here with your building’s address in it. And your name.”',
  choices: [
    {
      label: 'Tell her everything.',
      hint: '−2 Nerve, upgrade 2 random cards',
      do: (a) => {
        a.hurt(2);
        const x = a.upgradeRandom();
        const y = a.upgradeRandom();
        return `You tell her about the boiler, the burned, the floor that isn’t there. She doesn’t laugh. She says she’ll be there at six.${x || y ? ` ${[x, y].filter(Boolean).join(' and ')} come back stronger.` : ''}`;
      },
    },
    {
      label: 'Ask what ledger.',
      hint: 'Heal 4',
      do: (a) => {
        a.heal(4);
        return '“A cab driver brought it in,” she says. “Somebody bought every dead fare in this city by the pound, for delivery in March. Your name is the last line.” You find you are sitting down.';
      },
    },
    {
      label: 'Hang up.',
      do: () => 'You hang up. It rings again. You let it. Somewhere across the city a detective writes your name down twice and underlines it.',
    },
  ],
});

// ---------------------------------------------------------------- Night 5: séances

add({
  id: 'firebox',
  kind: 'seance',
  title: 'The Firebox',
  motif: 'flame',
  text: 'Boiler two, at three in the morning, with the door open. In the fire you can see the city as it was the night of October 8, 1871: wooden sidewalks, wooden streets, a wind out of the southwest, and a lantern in a barn on DeKoven Street.',
  choices: [
    {
      label: 'Feed it something of yours.',
      hint: 'Burn a card from your deck',
      do: (a) => {
        a.pick('remove');
        return 'You give the fire something you were carrying. It takes it and roars, and for a second the whole boiler room smells like 1871: pine and prairie and smoke.';
      },
    },
    {
      label: 'Warm your hands.',
      hint: 'Heal 6',
      do: (a) => {
        a.heal(6);
        return 'You hold your hands to it the way you did your first night in 1968, when Gus showed you the burners and told you a building is a living thing. It’s still true.';
      },
    },
    {
      label: 'Look closer.',
      hint: '−2 Nerve, upgrade 2 random cards',
      do: (a) => {
        a.hurt(2);
        const x = a.upgradeRandom();
        const y = a.upgradeRandom();
        return `You look until your eyes water. In the fire, a woman in a nightgown is leading a cow out of a barn. She looks right at you.${x || y ? ` ${[x, y].filter(Boolean).join(' and ')} come back stronger.` : ''}`;
      },
    },
  ],
});
add({
  id: 'old-st-pats',
  kind: 'seance',
  title: 'Old St. Patrick’s',
  motif: 'candle',
  text: 'Adams and Des Plaines, at a quarter to four. Old St. Patrick’s is the oldest church in Chicago: the Fire of 1871 came within a few blocks and turned away. The side door is open. It’s always open, for the night shift.',
  choices: [
    {
      label: 'Light a candle for Nilda.',
      hint: '−$5, heal 6',
      can: (a) => a.money() >= 5,
      do: (a) => {
        a.cash(-5);
        a.heal(6);
        return 'Five dollars, one candle. You stay until it’s burning on its own. She liked this church. She said the windows looked like the inside of a kaleidoscope.';
      },
    },
    {
      label: 'Ask for water against the fire.',
      hint: 'Sprinkler System, upgraded',
      do: (a) => {
        a.addCard('sprinkler', true);
        return 'You fill your thermos at the font. It seems wrong. It seems right. It’s still cold when you get back to LaSalle Street, and it stays cold.';
      },
    },
    {
      label: 'Pray.',
      hint: 'Upgrade a card',
      do: (a) => {
        a.pick('upgrade');
        return 'You haven’t since 1990. You aren’t sure you remember how. You do it anyway, and something you carry comes back stronger for it.';
      },
    },
  ],
});
