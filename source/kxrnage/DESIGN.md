# KXRNAGE — design

Story and world: see `LORE.md`. This doc is how the game plays, and what the first playable
build (one night as Kaz) contains. Numbers are starting points for tuning.

## The loop

- **A night is a run.** Dusk to dawn (11 p.m. to 6 a.m.), about 40 minutes. You cross the city
  stop by stop on a transit map, choosing your route. Fights, a botánica (shop), an all-night
  diner (rest), payphones and séances (events), a rival reader (elite), and a boss at the end
  of the line. Die and the night is over; win and the story moves on.
- **Your deck is the night.** You start with a small deck. Every fight you win, you raise one
  of the dead you killed into it. By dawn your deck is the people you met on the way.
- **Between nights:** a story scene and the late-night channel (fake commercials, bumps), then
  unlocks (new cards in the pool, keepsakes, the next night).

## A fight

You against another reader (or the dead of a place, played by the same rules).

- **Nerve** is your life. It carries across the night; the diner restores some. The opponent's
  Nerve is per fight. Bring it to 0 to win.
- **The table** has three lanes. Each lane has a **front** and a **back** space on each side.
- **The dead** (units) have **Power** and **Hold**. Damage stays. At 0 Hold a unit dies and
  leaves a **corpse** in its lane; its card goes to its owner's discard pile.
- **Rites** (spells) do one thing and go to the discard pile.
- **Breath** pays for cards: 2 on your first turn, one more each turn, up to 5.
- **Corpses** are fuel. Each lane keeps a count, shared by both sides. A card with **Feed N**
  eats N corpses from the lane it's played into (rites: from any lanes).
- **Your turn:** gain Breath, draw 2 (you start with 5 in hand), play cards, end the turn.
  Then each of your **front** units strikes, left to right: its Power hits the enemy front unit
  in its lane, or the enemy reader if that space is empty. Back units don't strike; they wait
  and support. At the end of every turn, a back unit with an empty space in front steps up.
- **No retaliation:** each side's units strike at the end of their own turn.
- **Carry-through:** a strike that kills a unit carries its leftover damage through to the reader
  behind it. (Without this, both sides kept every front space filled and fights stalled.)
- **Their turn** is the same. The opponent holds a real hand you can't see, but you see their
  **tells**: the spaces they mean to fill next turn, and whether a rite is coming. Reading
  effects turn tells into the actual cards.
- Hand limit 8; deck reshuffles from the discard pile when empty.

### Keywords (first set)

- **Guard** — enemy strikes at your reader in the neighbouring lanes hit this unit instead.
- **Reach** — strikes from the back space too.
- **Pierce** — strikes past the front unit: hits the back unit, or the reader if there is none.
- **Restless** — the first time it dies, it gets back up with 1 Hold.
- **Drown** — a unit it damages can't strike on its next turn.
- **Mark** — a marked unit takes double damage from strikes.
- **Feed N** — eats N corpses when played.
- **Bought** — paid with cash ($) instead of Breath.

### Kaz, the broker

- **Cash ($)** is the night's money, for the botánica and for Kaz's Pentacles cards in fights.
  Spending it to win a fight means less to spend at the shop.
- **Commission:** +$1 whenever an enemy unit dies.
- **Leverage** (Margin and friends): Breath now, paid back next turn.
- **Buying the dead:** some cards take control of an enemy unit for cash.
- Starts with 40 Nerve, $25, and 10 cards.

## After a fight

- **Raise:** pick one enemy card that died in the fight and add it to your deck (or don't).
- **Cash:** about $15–25 (more from rivals).
- Rivals also drop a **keepsake** (a passive charm); bosses offer a **Major Arcana**.

## The night map

- A transit map in the style of an old CTA map: rows of stops from the start to the boss, two
  or three choices per row, connected by line segments. Each stop is a real place on the way.
- Stop types: **Fight**, **Rival** (elite), **Botánica** (buy cards and keepsakes, burn a card
  out of your deck), **Diner** (rest: heal 30%, or sit with a card: upgrade it), **Payphone**
  (event), **Séance** (an event or a fight), **Boss**.
- The clock moves about half an hour per stop; dawn is the boss.

## Night 1 — Last Train Home (the first playable build)

Kaz, December 1993. A client dies on the phone at 10:58 p.m., and the dead come up from the
basements of LaSalle Street. Kaz has to get home to Back of the Yards. The route runs from the
Board of Trade through Lower Wacker, Maxwell Street, the river and Bridgeport to the
stockyards gate, where the **Hog Butcher for the World** is waiting. (The phrase is Carl
Sandburg's, from *Chicago*, 1914.)

- About 9 stops: ~5 fights, a rival (Precinct Captain Hennessy of the Machine), a botánica,
  a diner, a payphone or two, the boss.
- Content for the slice: Kaz's 10-card starter deck, ~16 kinds of enemy dead (all raisable),
  ~20 cards for sale, 4 Major Arcana, ~8 keepsakes, ~6 events, intro and ending scenes, and a
  late-night commercial break after dawn.

## Look

- 80% print: cards are black engravings on bone paper with blood red as the only colour (SVG:
  hatching, stipple, anatomical motifs, ornate frames). Menus are Y2K/PS2-era: condensed type,
  thin rules, translucent panels, scanlines.
- 20% pixel: the city behind the table (skyline, the El, snow under sodium lights) as dark
  pixel art in parallax layers.
- 2.5D: the table is tilted in perspective; cards have depth and tilt toward the pointer; the
  backdrop moves with the pointer or the phone.
- All text in English. Swearing censored with asterisks.

## Sound

All synthesized in the browser: deep house in fights (Rhodes chords, warm kick, vinyl
crackle), smooth late-night music in menus, jungle for the boss, ambient on the map. Card,
strike, death and raise sounds.

## Tech

- Vite + React + TypeScript, like the other games. Built into the site's `/kxrnage/` folder.
- `src/engine`: seeded RNG, card definitions, the fight rules as pure functions that emit an
  event log (the screen animates the log), the opponent's AI (greedy with lookahead, planned
  a turn ahead to make the tells), the night map, the run state.
- `src/content`: cards, enemies, encounters, events, story text.
- `src/art`: the engraving kit and the pixel backdrops. `src/audio`: the synth.
- Saves in the browser: the night in progress (resume anywhere) and unlocks.
- `scripts/sim.ts` plays thousands of fights with a bot to tune difficulty.

## Status of the first build

- Playable from the title to dawn: intro, the map, fights, raising, botánica, diner, payphones,
  séances, the rival, the boss, the dawn scene and the late-night channel. Saves after every step.
- Balance (scripts/night.ts, a bot that only looks one play ahead): it wins about 4 nights in 10,
  reaches the boss about 9 times in 10, and beats the boss about half the time it gets there.
- Teaching is Grandma's notes (src/content/tips.ts): index cards in her hand that turn up the
  first time each thing matters. The first fight is guided: the table, then "put one of your dead
  in a front space" and "end your turn" hold back everything else until you do them. After that,
  at most one new note a turn (the tells and what they'll cost you come together). The other
  stops get a note on the first visit. They can be skipped, and brought back from How to Play.
- The opening scene explains the world before the first fight: the Flood, the buried city, what a
  reader is, the 1987 deal, raising, and what dying means. It was rewritten once, so a save keeps
  the version it has seen (`introV`) and plays a newer one again. "The story so far" replays it.

## Grandma's lesson (round 3)

- The first fight of the first night is a lesson (src/content/lesson.ts, the 'elevator' foe in
  foes.ts): both decks are dealt in a set order (`ordered`) and the opponent's turns are written in
  advance (`script`), so every note can talk about the exact cards on the table. It teaches, in
  order: reading a card (cost, power, hold, words, with the card held up and its parts named),
  Breath, what their card on the table will do, killing (power against hold, and you strike
  first), the strike markers, ending the turn, carry-through and corpses, Nerve, tells, blocking,
  rites, drowning, and then hands you the last turn with Ask Grandma. `npx tsx scripts/lesson.ts`
  plays it through and prints every step.
- It sits between "tell me what to do" and the night. It doesn't touch the run; finishing it marks
  the basic notes as read. Skippable; replayable from the title.
- Undo: every play this turn can be taken back until End turn (a copy of the table before each
  play). Not during the lesson's scripted steps.
- Ask Grandma: the bot's best play (ai.ts `advise`), with the reason worked out by previewing the
  turn with and without it: it finishes them, it saves you N, it puts down their X, it hits them
  for N more, or else the card's own words.
- The strike markers come from `preview` (ai.ts): a copy of the table plays out the rest of your
  turn and their next one, and every blow, wound and death is drawn on the card it belongs to.
- Engine fix found on the way: when the opponent played a card on its turn, the events before it
  (your strikes, kills, their card arriving) were thrown away, so the table jumped instead of
  playing out. Calls inside calls now leave their events for the outermost call to return.

## Dread (round 2)

- Every fight opens on a title card: where you are, the time, who's waiting, their Nerve.
- The dead talk: a line when the fight starts, one when they're losing, one when you are.
- The forecast: the opponent's turn is already decided, so the game works out what ending your
  turn now would do (ai.ts `forecast`) and shows it. The end of each Nerve bar flashes what it's
  about to lose, the side panel says it in words, and End turn warns "This kills you".
- At a third of your Nerve, or when ending the turn would kill you, the edges of the screen go
  red and pulse with a heartbeat you can hear.
- Dying shows your own card, Teddy Kaczmarek, held by whatever beat you.

## Reading cards

- Bigger hand on a desktop, and hovering any card (in the hand or on the table) shows it full size
  beside where it is, with every keyword spelled out. A card with a lot of text uses smaller type
  so nothing is cut off.
- On a phone or tablet the card you pick up grows (round 4): as far as the room above the hand
  allows, up to about 200px across, while most of your back row stays in sight (Fight.tsx `lift`).
  It takes taps itself, so tapping it puts it back (or plays a rite that needs no aim) and never
  falls through to End turn.
- Grown, it becomes a reading card (round 5): the engraving shrinks to the middle (56% wide), the
  italic flavor line steps aside unless it's all the card says, and the rules get the room: 9cqw,
  8.2 for long ones, 10 for short ones (CardFace's `brief` and `dense`). About 15-16px of rules on
  a phone, against 6 in the hand. Every card fits with room to spare (fullest box 80%, checked at
  80 and 98px wide).
- Read before you choose (round 5, CardRead.tsx): anywhere a card is a choice, a tap opens it big
  first, with its keywords spelled out, and the choice is made there: raise it (reward), buy it
  (the botánica; a card you can't afford can still be read), burn it, upgrade it (with what the
  upgrade changes listed: cost, power, hold, keywords, and the old words), or just read it (your
  deck, the fight's Read and a tap on the table). It's drawn on the page itself (a portal), so a
  screen that's animating can't trap it, and it sizes the card to the screen's height so the
  buttons always fit (about 15px rules on a phone, 17px on a desktop).
- Dev server only: `?nerve=999` (big Nerve), `?autoplay` (the bot plays your turns), `?channel`
  (the late-night channel), `?sheet` (every card on one page).
- Dev server only: `?nerve=999` (big Nerve), `?autoplay` (the bot plays your turns), `?channel`
  (the late-night channel), `?sheet` (every card on one page).

## The campaign (Act I)

- Nights are played in order (src/content/nights.ts); seeing one through to dawn unlocks the next.
  The save keeps which nights are done (`done`) and which openings you've seen (`intros`); a save
  from before there was a second night counts Night 1 as done if it ever survived one.
- The title offers the next night (or "Continue the night" while one is in progress). "The nights"
  lists every night: done ones can be replayed, the next is open, and the rest of Act I is shown
  greyed out as coming (Teo, Night 5).
- A night carries its own reader, rival, boss, payphones and séances, starting Nerve and cash,
  opening, dawn and late-night channel (src/content/stories.ts), and can have a scene partway
  through: Night 2 plays the 3 a.m. call the first time you reach that row.
- Dying replays the same night. The death screen shows whose card was taken.

## Night 2 — Orion Sees All (Ja'Monte)

Friday, December 10, 1993. Ja'Monte Washington works the overnight shift on the Orion psychic line
in a strip mall on Western Avenue. At 11:52 his grandmother, six years dead, calls line one: they're
coming up the lines tonight; go to your mother's; don't take the bus; don't go downtown on the
twentieth of March. The night is the walk home east along 63rd Street, past the currency exchange,
the rail yards, the old Englewood Sears and Lacy & Sons, to the post office at 63rd and Wallace,
built in 1938 on the lot where a doctor ran a hotel for the 1893 World's Fair. At 3 a.m. a payphone
rings for Orion: it's Kaz, drunk, asking when he'll die, and Ja'Monte gives him the same date his
grandmother gave him. At dawn, a letter postmarked 1893 is waiting: the Exchange wants to buy his gift.

### How Ja'Monte plays

- **Second sight:** his opponents' next turn is always shown as the actual cards (`sight`).
- **The reading:** he carries a tarot of the city's Major Arcana (starts with five: the Magician,
  the High Priestess, Wheel of Fortune, the Star, the Tower; five more to find: the Moon, Death,
  Judgement, the World, the Devil). Before every fight three are dealt into a spread; tap two to
  switch them. Each card means something different in each place: the Past happens at once, the
  Present every turn, the Future on his fourth turn (src/content/tarot.ts). The botánica sells a
  Major Arcana for the tarot instead of one for the deck, and some events give one.
- **The phone:** every other turn (or at once, with the High Priestess behind him) one of the dead
  calls (src/content/callers.ts). Pick up and their gift happens every turn they stay on the line;
  each turn costs Nerve (never the last of it) and the line pays $2. Hang up whenever you like.
  Orion on the table makes calls free; the High Priestess in the Present takes 1 off. A call you
  don't pick up stops ringing when your turn ends.
- **His deck:** Night Callers, a Lonely Heart, Collect Call (deal 2, $2 if it kills), Hold Music
  (drown), Cold Reading (draw 2 for a Nerve), Orion, and Accounting 201. His own shop cards (marked
  `who: 'jamonte'`) include Third Eye, Party Line, Speed Dial, Policy Slip, Church Handkerchief,
  Long Distance, the Numbers Runner, the Paperboy, the Block Club President, the Deacon and the
  Forty-Seventh Street Bluesman. Kaz's Pentacles tricks stay Kaz's.
- **Nana** teaches him, on the line, the way Grandma's index cards teach Kaz: the reading, the sight,
  the phone, and a warning about the boss.

### The night

- Fights: Line Two (the office), the 63rd Street Owl (the night bus), the Currency Exchange, the
  59th Street Yards, the Englewood Sears, Lacy & Sons. Rival: Madame Zora of the Zodiac Line.
  Boss: the Castle at 63rd and Wallace, whose Doctor gasses your whole side every turn and whose
  chute takes whoever stands at the back of the middle lane every other turn.
- Payphones: a drowned mother asking if her son eats; Madame Zora's offer; Denise from the office;
  the policy wheel. Séances: a plate set for the dead; Brother Lyle at 3 a.m.
- Balance (`npx tsx scripts/night.ts 200 night2`): the bot wins about 47% (Night 1: 38%), reaches
  the boss 95% of the time and beats it about half the time. Taking calls is worth about 6 points of
  win rate and pays about $16 a fight; `... night2 nocalls` plays without them.

## Night 3 — Dry Clothes (Lorraine)

Saturday, December 11, 1993. Walter Halvorsen, of Halvorsen Pike & Co. (Kaz's firm), comes up under
the Wells Street Bridge in a dry suit, dry shoes and a dry cigarette, with river water in his lungs.
Lorraine Bell, homicide, night watch, nineteen open cases (the nineteen ride in her back seat), has
until dawn before the department types "suicide." Her dead partner Eddie Ruiz rides in front and
teaches her. At 3 a.m. Case Fourteen (the boy from 66th Place, who called Orion the night before)
talks, and the phone company's records give her two names: Kaczmarek, and 1-900-ORION-93. At dawn
the man who put Halvorsen in the river, a runner in a red trading jacket with nothing above the
collar, comes apart into trading slips on the bridge; the jacket's lining lists HALVORSEN (crossed
out), KACZMAREK, and a blank. "Case twenty."

### How Lorraine plays

- **Evidence** (0 to 6, a folder by her cash): the case she builds each fight. She gets it from
  Interrogate, from One of the Nineteen entering, from Canvass the Block and Hard Questions, and
  whenever a marked enemy unit dies. Some of her cards cost Evidence (shown as a folder tag):
  Warrant (1 Breath, 3 Evidence: destroy a marked unit), Confession (take a marked unit),
  Indictment (spend it all, 2 damage to their reader for each). Some enemies take it away
  (the Shredder, the Jailhouse Lawyer, Moran's Lose the File).
- **Interrogate** (once a turn, 1 Breath): tap the button, then one of theirs (or tap one of theirs
  and use the action under the card). It's marked (double damage from strikes), their hand is
  shown for the turn, and she gains 1 Evidence. Keyboard: I.
- **Her deck:** three of the Nineteen, Case Fourteen, Eddie Ruiz (Guard), two Service Revolvers
  (2, or 4 to a marked unit), Hard Questions, a Warrant, Canvass the Block. The Property Room sells
  her Indictment, Lineup, Polygraph, the K-9 Unit, Beat Cops, the Crime Lab, the Night Coroner,
  Confession, Cold Case and Stakeout.
- Balance: interrogating is the heart of it (the bot wins 19% without it). With it, the bot wins
  about 42% (`npx tsx scripts/night.ts 300 night3`, or `... night3 x noask`), reaches the boss 95%
  of the time and beats it 44%.

### The night

- Fights: the River at Wells Street, Lower Wacker (from Night 1), Halvorsen Pike & Co. (Mr. Breen
  is still on hold), the Board of Trade (Night 1's bond pit), the Lockup at Eleventh and State,
  Illinois Bell, the Cook County Morgue. Rival: Detective Sergeant Moran, her first partner, who
  reads the dead for the Ward. Boss: the Collector, whose contracts mark everything of hers and
  who calls them in every turn (each marked unit of hers takes 2).
- Radio and payphones: a ten-one from a patrolman who died in 1958, Ricky the dead informant, a
  reporter from the morning paper, Mrs. Halvorsen. Séances: the back seat; Holy Name Cathedral.
- A morgue backdrop; the Loop, the river and the office backdrops from Night 1.

## Night 4 — No Such Address (Birdie)

Sunday, December 12, 1993. Birdie Hollis has driven nights for the Wolf Point Cab Company, out of a
garage under the Lake Street El, since 1962: one cab, medallion 1187. Since the Flood a third of her
fares are dead, and tonight every one of them asks for the same address, 19 South Water Street, a
street that was torn out in 1925 to build Wacker Drive. Marv Shapiro, the overnight dispatcher, dead
since the blizzard of '79, still runs the board and talks her through it on the radio. At 3 a.m. a
live fare flags her down in front of the Board of Trade, with a man in a red jacket watching from the
curb: Kaz, who knows from his grandmother what South Water Street is. "The market. That's where they
sell you." At dawn the Commission Man comes apart on his own scale, and his ledger names the buyer
(THE EXCHANGE, LASALLE STREET) and the date of delivery: March 20, 1994, the first day of spring, the
day the futures come due.

### How Birdie plays

- **The meter** (0 to 8, red numbers in a black window by her cash): +1 at the start of each of her
  turns, and some cards run it up (a Dead Fare entering, Old Coins, the Ferryman, the Night
  Dispatcher). Cards with a meter tag are paid for in clicks instead of Breath (Hit and Run: 3 clicks,
  deal 4; Airport Run: 2 clicks, draw 3). Whatever's left when a fight is won pays $2 a click
  (`METER_PAY`), noted on the reward screen. Collect the Fare spends the whole meter for 2 damage to
  their reader per click. Fare Beaters take clicks away.
- **Drive** (once a turn, free): tap Drive (or press D), one of hers, then a lit space in the lane
  beside it (same row). If one of hers is standing there, they trade places. Reading one of hers on
  the table also offers "Drive to..." buttons. Radio Call, Detour, Lake Shore Drive and the Girl on
  Archer Avenue give extra drives; Riding Shotgun hits the front unit of the lane it's driven into.
  A unit driven out of the front leaves the one behind it where it is until the end of the turn.
- **Riptide** (and their Tow Truck) drags a front unit to the back of its lane if the space behind it
  is empty: the lane's strike goes through to the reader this turn.
- **Her deck:** three Dead Fares, the Wet Man (Drown), Angie Russo, Cab 412 (Guard), two Riptides, Hit
  and Run, Radio Call, Old Coins. The garage's parts counter sells Detour, Riding Shotgun, Snow Chains,
  the Girl on Archer Avenue, the Night Dispatcher, Airport Run, Night Rate, Lake Shore Drive, the
  Ferryman and Collect the Fare.
- **Marv** teaches her on the radio ("Ten-four, Marv"): the meter, driving, the meter tag, and the
  flood. Ask Marv also suggests drives: every drive is tried on a copy through the end of her turn
  and their next one (`bestDrive` in src/engine/ai.ts), which is how the balance bot drives too.
- Balance (`npx tsx scripts/night.ts 300 night4`): the bot wins about 39%, reaches the boss 96% of the
  time and beats it about 40%. Driving is most of it: `... night4 x nodrive` wins 8%.

### The night

- Fights: the Wolf Point Cab Company (the cabs came back on their own), Lower Wacker and the river
  (from Night 1), Navy Pier under renovation (the Navy's drowned fliers, a marathon dancer from
  1932), the Lorelei Hotel on Michigan Avenue (the doorman, a girl from 1928), and the S-curve on Lake
  Shore Drive (straightened in 1986; nobody told the people who didn't make it). Rival: Sal
  Pellegrino, who drives a 1959 hearse for a funeral home on Taylor Street and moves the dead for the
  Outfit; his Cement Shoes destroy a drowned unit. Boss: the Commission Man at 19 South Water Street.
  Every other turn of his the river comes up through one lane, left to right: everything of hers
  standing in it is drowned and takes 2. The lane that's next is lit in blue on the table (and named
  in the side panel on wide screens), so she can drive out of it. The place itself names the lane
  through the foe's `hazard`.
- Radio and payphones: Marv asking her twenty, a dead man who wants to call Orion, a medallion
  for sale on Rush Street, an airport run for a flight that left in 1958. Séances: the girl on Archer
  Avenue; the coin jar under the driver's seat.
- A new backdrop: inside the cab (the windshield, the mirror with eyes in it, the dash, the meter
  reading 19.93). The rest of the night uses the El, the river, the Loop and Lower Wacker.

## Night 5 — The Boiler (Teo) · the end of Act I

Monday, December 13, 1993. Teo Marín has cleaned the Chicago Board of Trade building every night since
1968, from the boiler room to the roof. Gus Dombrowski, the building's stationary engineer until he lay
down beside boiler number two in the winter of 1979, still talks to him through the pipes. At 10:52
the boiler goes out, and the burned (the dead of the Fire of 1871) come up the stairs out of the freight
tunnels, looking for a fire. The night climbs the building floor by floor. At 3 a.m. the freight
elevator stops at a forty-fifth floor that isn't on the plans: a trading pit of faceless runners in red
jackets, and a board: LOTS FOR SPRING DELIVERY, MARCH 20, 1994: KACZMAREK, T. / WASHINGTON, J. /
BELL, L. / HOLLIS, B. / MARÍN, T. On the roof, Ceres, the faceless goddess of grain who has stood on the
building since 1930, has turned around to face it. At dawn she's back where she always was, and four
strangers are waiting in the lobby with the same address written down: Kaz, Ja'Monte, Lorraine and
Birdie. "We've got till March." End of Act I.

### How Teo plays

- **The boiler** (a dial by his cash: banked, hot from 5, the red line at 10): it starts each fight at
  3. From 5 up it's hot, and at the end of his turn it scalds every enemy front unit for 1. Cards with a
  flame are paid in heat instead of Breath (Backdraft: 3 heat, 3 to a unit and 1 to the units beside
  it; Blowdown; the Great Fire spends it all on their reader). At 10 the boiler **blows**: 3 to every
  unit on the table, his included, 2 to him, and the fire's out (back to 0). Sometimes that's the move.
- **Sweep** (once a turn, free; S): tap Sweep, then a lane with corpses in it: they go in the boiler,
  2 heat each (`HEAT_PER_CORPSE`). While sweeping, each lit lane says what it would add, or "She blows".
  Night Rounds gives another sweep; Mop and Bucket is a sweep on a card.
- **His deck:** three Coal Heavers (+1 heat when they enter), the Night Watchman (Guard), the Elevator
  Operator (Reach), two Pipe Wrenches (2, or 3 while she's hot), Night Rounds, Shovel Coal (+2 heat),
  Backdraft. The supply room sells the Fire Axe, the Steam Radiator, Mop and Bucket, the Sprinkler
  System (cools her down and heals), the Stationary Engineer, Fire Escape, Blowdown, the Water Tower,
  Mrs. O'Leary's Cow and the Great Fire.
- **Gus** teaches him from the pipes: the boiler, sweeping, the flame tag, the red line, the harvest.
  Ask Gus also suggests sweeps (each lane tried through the end of his turn and their next one, like
  Marv's drives).
- Balance (`npx tsx scripts/night.ts 600 night5`): the bot wins about 41%, reaches Ceres 99% of the time
  and beats her 42%; without sweeping (`... night5 x nosweep`) it wins about 39% at 300 nights, so the
  boiler itself is most of it and the broom is the edge.

### The night

- Fights, from the bottom up: the Boiler Room (the burned, Clinker cools the boiler), the Freight
  Tunnels, the Lobby after hours (Mrs. Wozniak, a Western Union boy from 1929), the Wheat Pit (the man
  who cornered wheat in 1898), and Night 1's Bond Pit. The building's dead play an extra Breath a turn.
  Rival: Superintendent Voss, who has run the building since 1961 and the forty-fifth floor since before
  that (his Fire Marshals cool the boiler, his Pink Slips fire whatever's weak). Boss: Ceres on the roof.
  Every third turn of hers the harvest comes: everything of his with 2 Hold or less is cut down. The
  countdown is a tag under her name and a line in the side panel (foes can now name a hazard that isn't
  lane-shaped).
- House phones: car six stuck between floors since 1961, a margin call from October 1929, Nilda (his
  wife, who died in 1990, calling at two to ask if he ate), and Detective Bell. Séances: the firebox;
  Old St. Patrick's.
- Two new backdrops: the boiler room (number two in the middle, its firebox flickering) and the roof
  (Ceres against the sky, the city far below).
- After Night 5, the nights list shows Act II, "Thaw", March 1994, as coming.

## Finishing Act I (polish)

- Phones: the tool buttons (Undo, Ask, and each reader's own: the phone, Interrogate, Drive, Sweep) have
  their own strip above the stats row instead of floating over the bottom of the table, where they hid
  most of your back row (on a 320px iPhone SE, nearly half of each back-row card). The table gives up
  about 24px for it. On screens 380px wide or less the stats row tightens (smaller Breath dots, the
  meter without its label, a smaller boiler dial, a tighter End turn) so End turn never runs off the edge.
- Every card's words fit at both the contact-sheet size and the hand size (two flavor lines trimmed).
- "The story so far" plays Night 1's opening and then a short recap of each night you've survived.
  With all five survived, the title says Act I is complete and Act II, Thaw, comes in the spring.

## Launch

KXRNAGE is listed on the kxrnage.com hub (after Gnomon): "Chicago, winter 1993. The dead are coming up
through the basements." The page is indexable and has what the other launched games have: a share image
(public/og.jpg, the title screen at 1200x630 with the line under the logo), home-screen icons drawn from
the favicon (apple-touch-icon, 192, 512) and a web app manifest.
