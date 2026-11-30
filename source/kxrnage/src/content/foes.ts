// Who you fight: the dead of each place, a rival reader each night, and what's waiting at the end
// of the line (the stockyards gate, the post office at 63rd and Wallace).
import type { Ctx, Fight, Rank } from '../engine/types';

export interface Foe {
  id: string;
  name: string;
  tier: 'fight' | 'elite' | 'boss';
  nerve: number;
  deck: string[]; // card ids; a trailing + means upgraded
  opening?: string[]; // cards it draws first
  lanes?: string[];
  breath?: number; // extra Breath every turn
  cash: [number, number];
  portrait: string; // art motif
  red?: string; // what's picked out in red in the portrait
  intro: string;
  /** What the dead say: when the fight starts, when they're losing, when you are. */
  lines: { start: string; hurt: string; low: string };
  start?: (c: Ctx) => void;
  endTurn?: (c: Ctx) => void;
  /** Its turns, decided in advance (the lesson): what it plays, and where, on its 1st, 2nd... turn. */
  script?: { def: string; lane?: number; rank?: Rank }[][];
  /** What the place itself is about to do, for the screen to warn about: a lane (if it's lane-shaped), whether it's this coming turn or later, a line for the side panel and a short tag. */
  hazard?: (f: Fight) => { lane?: number; soon: boolean; label: string; text: string; tag: string } | null;
}

const F: Record<string, Foe> = {};
const add = (f: Foe) => (F[f.id] = f);

export function foe(id: string): Foe {
  const f = F[id];
  if (!f) throw new Error(`no foe ${id}`);
  return f;
}
export const allFoes = () => Object.values(F);

add({
  id: 'basement',
  name: 'The Flooded Basement',
  tier: 'fight',
  nerve: 18,
  deck: ['drowned-temp', 'drowned-temp', 'drowned-temp', 'river-hand', 'river-hand', 'river-hand+', 'the-soaked', 'ward-voter', 'undertow'],
  lanes: ['the file room', 'the stairwell', 'the boiler'],
  cash: [12, 16],
  portrait: 'drowned',
  intro: 'The sub-basement flooded in April. The water went down. They didn’t.',
  lines: { start: 'Is it dark where you are? It’s dark down here.', hurt: 'The water’s in the walls, Teddy. It’s in all the walls.', low: 'Stay. It gets warm down here, after a while.' },
});
add({
  id: 'lower-wacker',
  name: 'Lower Wacker Drive',
  tier: 'fight',
  nerve: 20,
  deck: ['wacker-thing', 'tunnel-rat', 'tunnel-rat', 'tunnel-rat+', 'alley-shiv', 'alley-shiv', 'alley-shiv+', 'river-hand', 'hit-man'],
  lanes: ['the loading dock', 'the underpass', 'the river wall'],
  cash: [14, 18],
  portrait: 'eye',
  intro: 'The street under the street. The city keeps things down here.',
  lines: { start: 'Nobody comes down here on purpose.', hurt: 'We were here before the street was.', low: 'Lie down. The street will cover you. It covered us.' },
});
add({
  id: 'bond-pit',
  name: 'The Bond Pit, After Hours',
  tier: 'fight',
  nerve: 21,
  deck: ['floor-trader', 'floor-trader', 'floor-trader+', 'ward-voter', 'ward-voter', 'bagman', 'bagman', 'repo-man', 'cold-call'],
  lanes: ['the pit', 'the steps', 'the board'],
  cash: [16, 20],
  portrait: 'trader',
  intro: 'The bell rang at 2:00. Some of them never heard it.',
  lines: { start: 'BUY. BUY. BUY.', hurt: 'Margin call. MARGIN CALL.', low: 'Your position is being closed, Mr. Kaczmarek.' },
});
add({
  id: 'maxwell',
  name: 'Maxwell Street',
  tier: 'fight',
  nerve: 22,
  deck: ['hot-dog-man', 'alley-shiv', 'alley-shiv', 'tunnel-rat', 'tunnel-rat', 'furnace-boy', 'furnace-boy+', 'cinders', 'repo-man'],
  lanes: ['the stalls', 'the street', 'the alley'],
  cash: [14, 18],
  portrait: 'hotdog',
  intro: 'Everything’s for sale on Maxwell Street. Tonight the stalls are selling back.',
  lines: { start: 'Everything’s for sale. You too.', hurt: 'No refunds! No refunds!', low: 'Two for a dollar. Two of you.' },
});
add({
  id: 'platform',
  name: 'Roosevelt Platform',
  tier: 'fight',
  nerve: 23,
  deck: ['third-rail', 'third-rail', 'third-rail+', 'furnace-boy', 'furnace-boy', 'ash-widow', 'el-conductor', 'cinders', 'ward-voter'],
  lanes: ['the stairs', 'the platform', 'the tracks'],
  cash: [14, 18],
  portrait: 'burned',
  intro: 'The last train left at 1:12. The platform isn’t empty.',
  lines: { start: 'Mind the gap.', hurt: 'The third rail is the one that sings.', low: 'Last train. Last train. Last train.' },
});
add({
  id: 'bridgeport',
  name: 'Bridgeport, 3 a.m.',
  tier: 'fight',
  nerve: 23,
  deck: ['hit-man', 'hit-man', 'alley-shiv', 'alley-shiv', 'precinct-worker', 'ward-voter', 'ward-voter', 'the-soaked', 'goofer-dust', 'war-water'],
  lanes: ['the tavern', 'the corner', 'the parish'],
  cash: [16, 20],
  portrait: 'fedora',
  intro: 'Five mayors came from Bridgeport. So did the men who buried what the mayors didn’t want found.',
  lines: { start: 'You’re not from this parish.', hurt: 'We bury our own. We’ll bury you.', low: 'Nobody saw anything. Nobody ever does.' },
});
add({
  id: 'river',
  name: 'The River, Running Backwards',
  tier: 'fight',
  nerve: 22,
  deck: ['river-hand', 'river-hand', 'river-hand+', 'the-soaked', 'the-soaked', 'drowned-temp', 'drowned-temp', 'undertow', 'hit-man'],
  lanes: ['the bank', 'the bridge', 'the water'],
  cash: [14, 18],
  portrait: 'hand',
  intro: 'In 1900 the city turned the river around. Things put in it come back.',
  lines: { start: 'The river runs backwards. So will you.', hurt: 'Down. Down. Down.', low: 'Hold your breath. It helps, at first.' },
});

// ---------------------------------------------------------------- rival

add({
  id: 'hennessy',
  name: 'Precinct Captain Hennessy',
  tier: 'elite',
  nerve: 34,
  breath: 1,
  deck: [
    'ward-voter',
    'ward-voter',
    'ward-voter+',
    'precinct-worker',
    'precinct-worker+',
    'floor-trader',
    'floor-trader+',
    'patronage',
    'patronage',
    'get-out-the-vote',
    'envelope',
    'hit-man',
    'war-water',
  ],
  opening: ['get-out-the-vote'],
  lanes: ['the polling place', 'the precinct', 'the bar'],
  cash: [30, 36],
  portrait: 'captain',
  intro: 'Fifty-first Ward. He’s been registering the dead since Truman. He’d like a word about your vote.',
  lines: { start: 'Mr. Kaczmarek. You’re not registered.', hurt: 'The Ward remembers its friends. You’re not one.', low: 'Sign here. Everyone signs, eventually. Even you.' },
});

// ---------------------------------------------------------------- boss

add({
  id: 'butcher',
  name: 'Hog Butcher for the World',
  tier: 'boss',
  nerve: 40,
  breath: 1,
  deck: ['stockyard-hog', 'stockyard-hog', 'stockyard-hog+', 'carcass', 'kill-floor-man', 'kill-floor-man', 'hook', 'render', 'the-butcher', 'furnace-boy', 'furnace-boy'],
  opening: ['stockyard-hog', 'carcass'],
  lanes: ['the pens', 'the kill floor', 'the gate'],
  cash: [0, 0],
  portrait: 'butcher',
  intro: 'The Union Stock Yards closed in 1971. Nobody told the kill floor.',
  lines: { start: 'HOG BUTCHER FOR THE WORLD.', hurt: 'Every part of the pig, Teddy. Every part but the squeal.', low: 'Your grandmother bought chops from me. Thick ones.' },
  start: (c) => {
    for (let l = 0; l < 3; l++) c.addCorpses(l, 1);
  },
  endTurn: (c) => {
    // the pens refill: wherever three corpses pile up, a hog gets up for him
    for (let l = 0; l < 3; l++) {
      if (c.f.lanes[l].corpses >= 3 && (!c.at(1, l, 0) || !c.at(1, l, 1))) {
        c.takeCorpses(l, 3);
        c.summon('stockyard-hog', 1, l);
        c.say('Three corpses in the pens. A hog gets up.');
      }
    }
  },
});

// ---------------------------------------------------------------- Night 2: 63rd Street

add({
  id: 'switchboard',
  name: 'Line Two',
  tier: 'fight',
  nerve: 16,
  deck: ['dial-tone', 'dial-tone', 'dial-tone+', 'prank-caller', 'prank-caller', 'busy-signal', 'busy-signal', 'standing-room', 'drowned-temp'],
  lanes: ['booth one', 'booth two', 'the break room'],
  cash: [10, 14],
  portrait: 'phone',
  intro: 'Every line on the board lit up at once. Nobody living is on any of them.',
  lines: { start: 'Hello? Is this Orion? I need to know if I’m dead.', hurt: 'Don’t you put me on hold. Don’t you put me on hold.', low: 'We’ll call back. We always call back.' },
});
add({
  id: 'owl-bus',
  name: 'The 63rd Street Owl',
  tier: 'fight',
  nerve: 18,
  deck: ['owl-driver', 'standing-room', 'standing-room', 'standing-room+', 'transfer', 'transfer', 'transfer', 'busy-signal', 'boxcar-man'],
  lanes: ['the front door', 'the aisle', 'the back door'],
  cash: [12, 16],
  portrait: 'bus',
  intro: 'The night bus stops for you. It’s full. Everybody on it paid their fare in the fifties.',
  lines: { start: 'Exact fare.', hurt: 'Step to the rear of the bus.', low: 'End of the line, young man. Everybody off.' },
});
add({
  id: 'currency',
  name: 'The Currency Exchange',
  tier: 'fight',
  nerve: 18,
  deck: ['check-casher', 'check-casher', 'check-casher+', 'money-order', 'money-order', 'payday', 'ward-voter', 'ward-voter', 'transfer'],
  lanes: ['window one', 'window two', 'the night drop'],
  cash: [16, 20],
  portrait: 'coin',
  intro: 'Open twenty-four hours, behind an inch of glass. The dead still need their checks cashed.',
  lines: { start: 'Next window.', hurt: 'Two forms of ID, baby. Two.', low: 'Fees are fees. Even for you.' },
});
add({
  id: 'rail-yard',
  name: 'The 59th Street Yards',
  tier: 'fight',
  nerve: 20,
  deck: ['switchman', 'switchman', 'boxcar-man', 'boxcar-man', 'boxcar-man+', 'third-rail', 'furnace-boy', 'furnace-boy', 'cinders'],
  lanes: ['the switch', 'the boxcar', 'the roundhouse'],
  cash: [14, 18],
  portrait: 'burned',
  intro: 'Englewood is where the railroads crossed. They still cross. Nobody’s driving.',
  lines: { start: 'Watch your feet, son.', hurt: 'She’s coming through. She’s always coming through.', low: 'Lie down on the rails. They’re still warm.' },
});
add({
  id: 'sears',
  name: 'The Englewood Sears',
  tier: 'fight',
  nerve: 22,
  deck: ['display-dummy', 'display-dummy', 'floorwalker', 'christmas-shopper', 'christmas-shopper', 'christmas-shopper', 'christmas-shopper+', 'money-order', 'floorwalker+'],
  lanes: ['housewares', 'the escalator', 'the catalog desk'],
  cash: [16, 20],
  portrait: 'mannequin',
  intro: 'Sears, Roebuck closed the store at 63rd and Halsted in 1976. The Christmas rush never heard.',
  lines: { start: 'May I help you find something?', hurt: 'No returns without a receipt.', low: 'We’ll hold it for you. We’ll hold you.' },
});
add({
  id: 'wake',
  name: 'Lacy & Sons',
  tier: 'fight',
  nerve: 20,
  deck: ['mourner', 'mourner', 'mourner+', 'pallbearer', 'pallbearer', 'pallbearer+', 'lonely-heart', 'drowned-temp', 'undertow'],
  lanes: ['the viewing room', 'the chapel', 'the hearse'],
  cash: [14, 18],
  portrait: 'grave',
  intro: 'Lacy & Sons has buried Englewood since 1946. Tonight the viewing room is full, and nobody came to view.',
  lines: { start: 'He looks so natural.', hurt: 'Hush, now. Have some respect.', low: 'There’s room in the family plot. There’s always room.' },
});

add({
  id: 'zora',
  name: 'Madame Zora',
  tier: 'elite',
  nerve: 30,
  breath: 1,
  deck: ['star-sign', 'star-sign', 'star-sign+', 'tea-leaves', 'tea-leaves', 'tea-leaves+', 'rising-sign', 'rising-sign', 'retrograde', 'retrograde', 'floorwalker', 'mourner'],
  opening: ['star-sign'],
  lanes: ['the parlor', 'the crystal ball', 'the back room'],
  cash: [28, 34],
  portrait: 'zora',
  intro: 'Madame Zora runs the Zodiac Line out of a storefront on 63rd: $4.99 a minute, first three free. She has heard about Orion. She does not care for the competition.',
  lines: { start: 'Baby, I was reading palms when your mama was in diapers.', hurt: 'Your aura is cheap. I can see it from here.', low: 'I see a long journey. You won’t like where it ends.' },
});

add({
  id: 'castle',
  name: 'The Castle at 63rd and Wallace',
  tier: 'boss',
  nerve: 48,
  breath: 1,
  deck: ['hotel-guest', 'hotel-guest', 'hotel-guest', 'hotel-guest+', 'druggist', 'druggist', 'the-vault', 'the-vault+', 'the-doctor', 'floorwalker', 'floorwalker', 'pallbearer+', 'mourner'],
  opening: ['hotel-guest', 'druggist'],
  lanes: ['the drugstore', 'the chute', 'the kiln'],
  cash: [0, 0],
  portrait: 'doctor',
  intro: 'In 1893 a doctor built a hotel on this corner for the World’s Fair. The guests checked in. In 1938 the city put a post office on the lot. The mail still comes. The guests are still checking in.',
  lines: { start: 'Welcome to the Fair, young man. Do you have a room?', hurt: 'Every room has a door. Not every door has a room.', low: 'Sign the register. Everyone signs the register.' },
  // the chute: whoever stands at the back of the middle lane goes down it, every other turn
  endTurn: (c) => {
    if (c.f.r[1].turns % 2 !== 0) return;
    const u = c.at(0, 1, 1);
    if (u) {
      c.say('The floor of the chute gives way. ' + (u.def === 'orion' ? 'Orion' : 'One of yours') + ' goes down to the basement.');
      c.destroy(u);
    } else c.say('The chute opens in the middle lane. Nobody’s standing on it. This time.');
  },
});

// ---------------------------------------------------------------- Night 3: the Halvorsen case

add({
  id: 'bridge',
  name: 'The River at Wells Street',
  tier: 'fight',
  nerve: 22,
  deck: ['floater', 'floater', 'floater+', 'bridge-tender', 'drowned-temp', 'drowned-temp', 'river-hand', 'undertow', 'the-soaked'],
  lanes: ['the bridge house', 'the open span', 'the river wall'],
  cash: [12, 16],
  portrait: 'drowned',
  intro: 'Walter Halvorsen came up under the Wells Street Bridge in a dry suit. He didn’t come up alone.',
  lines: { start: 'He was dry when they put him in. We were not.', hurt: 'The river runs backwards, detective. Everything comes back.', low: 'Stay. The current will carry you home. Eventually.' },
});
add({
  id: 'bucket-shop',
  name: 'Halvorsen Pike & Co.',
  tier: 'fight',
  nerve: 24,
  deck: ['cold-caller', 'cold-caller', 'cold-caller+', 'floor-trader', 'floor-trader', 'mr-breen', 'runner', 'shredder', 'shredder+'],
  lanes: ['the bullpen', 'Halvorsen’s office', 'the file room'],
  cash: [16, 20],
  portrait: 'trader',
  intro: 'Fourteenth floor, LaSalle Street. The crime scene tape is up. The phones are still ringing. Somebody shredded 1987 on Thursday night.',
  lines: { start: 'Halvorsen Pike, can you hold?', hurt: 'You don’t have a warrant for this floor, lady.', low: 'Everybody in this office signed something. Everybody.' },
});
add({
  id: 'morgue',
  name: 'The Cook County Morgue',
  tier: 'fight',
  nerve: 26,
  deck: ['john-doe', 'john-doe', 'john-doe+', 'cold-drawer', 'cold-drawer', 'autopsy', 'autopsy', 'floater', 'drowned-temp', 'mourner'],
  lanes: ['drawer fourteen', 'the cutting room', 'the loading dock'],
  cash: [14, 18],
  portrait: 'skeleton',
  intro: 'The night man at the morgue talks to the bodies. Tonight they’re answering all at once.',
  lines: { start: 'You’re here about the dry one. Get in line.', hurt: 'Don’t you touch my tag.', low: 'There’s a drawer with your name on it, Bell. There’s always a drawer.' },
});
add({
  id: 'lockup',
  name: 'The Lockup at Eleventh and State',
  tier: 'fight',
  nerve: 24,
  deck: ['drunk-tank', 'drunk-tank', 'drunk-tank+', 'jailhouse-lawyer', 'jailhouse-lawyer', 'alley-shiv', 'alley-shiv', 'tunnel-rat', 'hit-man'],
  lanes: ['the holding cell', 'the bullpen', 'the sally port'],
  cash: [14, 18],
  portrait: 'fedora',
  intro: 'Police headquarters, 1121 South State Street. The basement cells have been closed since 1974. Nobody told the prisoners.',
  lines: { start: 'I want my phone call.', hurt: 'Police brutality! Somebody write that down!', low: 'You can’t hold me. Nobody can hold me. I’m dead.' },
});
add({
  id: 'bell',
  name: 'Illinois Bell, Washington Street',
  tier: 'fight',
  nerve: 24,
  deck: ['night-operator', 'night-operator', 'night-operator+', 'dial-tone', 'dial-tone', 'busy-signal', 'busy-signal', 'prank-caller', 'prank-caller'],
  lanes: ['the switch room', 'the cable vault', 'the records office'],
  cash: [16, 20],
  portrait: 'phone',
  intro: 'The phone company keeps a record of every call. The dead keep the phone company.',
  lines: { start: 'Number, please.', hurt: 'Your party does not answer. Your party has not answered since 1952.', low: 'I’m sorry, the number you have reached is not in service. Neither are you.' },
});

add({
  id: 'moran',
  name: 'Detective Sergeant Moran',
  tier: 'elite',
  nerve: 36,
  breath: 1,
  deck: ['beat-cop', 'beat-cop', 'beat-cop+', 'informant', 'informant', 'billy-club', 'billy-club', 'lose-the-file', 'lose-the-file+', 'ward-voter', 'precinct-worker', 'hit-man'],
  opening: ['informant'],
  lanes: ['the squad room', 'the interview room', 'the coffee machine'],
  cash: [28, 34],
  portrait: 'captain',
  intro: 'Her first partner, before Eddie. Moran reads the dead too; he just reads them for the Ward. The department wants Halvorsen to be a suicide by morning, and Moran is the department.',
  lines: { start: 'Lorraine. Go home. It’s a jumper.', hurt: 'You always did take it personal.', low: 'Nineteen open cases. Make it twenty. Who’s counting?' },
});

add({
  id: 'collector',
  name: 'The Collector',
  tier: 'boss',
  nerve: 56,
  breath: 1,
  deck: ['red-jacket', 'red-jacket', 'red-jacket', 'red-jacket+', 'contract', 'contract', 'the-collector', 'floor-trader', 'floor-trader', 'cold-caller', 'shredder', 'ward-voter'],
  opening: ['red-jacket', 'contract'],
  lanes: ['the bridge house', 'the open span', 'the river wall'],
  cash: [0, 0],
  portrait: 'redjacket',
  red: 'jacket',
  intro: 'A runner in a red trading jacket, at the rail of the Wells Street Bridge at five in the morning. There is nothing above the collar. He’s here for the next name on his list.',
  lines: { start: 'Walter defaulted, detective. Contracts are contracts.', hurt: 'You can’t arrest paper.', low: 'Everybody in this city is under contract. Read the fine print.' },
  // every turn he calls in his contracts: whatever of hers he's marked takes 2
  endTurn: (c) => {
    const marked = c.units(c.other()).filter((u) => u.marked);
    if (!marked.length) {
      c.say('He opens his ledger, finds nothing of yours under contract, and closes it.');
      return;
    }
    c.say('He calls in his contracts: everything of yours he’s marked takes 2.');
    marked.forEach((u) => c.damage(u, 2));
  },
});

// ---------------------------------------------------------------- Night 4: the night shift

add({
  id: 'garage',
  name: 'The Wolf Point Cab Company',
  tier: 'fight',
  nerve: 22,
  deck: ['grease-monkey', 'grease-monkey', 'grease-monkey+', 'shop-steward', 'fare-beater', 'fare-beater', 'tow-truck', 'tow-truck', 'alley-shiv', 'tunnel-rat'],
  lanes: ['the gas pumps', 'the wash bay', 'the dispatch window'],
  cash: [12, 16],
  portrait: 'cab',
  intro: 'Lake Street, under the El. The garage has run nights since 1936. Tonight the cabs came back by themselves, meters running, nobody at the wheel.',
  lines: { start: 'You’re late for your shift, Hollis.', hurt: 'Union rules! Union rules!', low: 'Park it, Birdie. Park it for good.' },
});
add({
  id: 'navy-pier',
  name: 'Navy Pier, Under Renovation',
  tier: 'fight',
  nerve: 24,
  deck: ['drowned-sailor', 'drowned-sailor', 'drowned-sailor+', 'marathon-dancer', 'marathon-dancer', 'lake-ice', 'undertow', 'river-hand', 'drowned-temp'],
  lanes: ['the ballroom', 'the scaffolding', 'the ice'],
  cash: [14, 18],
  portrait: 'sailor',
  intro: 'The city is rebuilding the pier for the tourists. At two in the morning in December it’s plywood, scaffolding and a mile of black ice, and the Navy’s dead are still reporting for training.',
  lines: { start: 'Permission to come aboard, ma’am.', hurt: 'Man overboard! Man overboard!', low: 'The water’s only cold for the first minute. After that it’s home.' },
});
add({
  id: 'hotel',
  name: 'The Lorelei Hotel',
  tier: 'fight',
  nerve: 24,
  deck: ['doorman', 'doorman', 'flapper', 'flapper', 'flapper+', 'bellhop', 'bellhop', 'fare-beater', 'hit-man'],
  lanes: ['the cab stand', 'the revolving door', 'the ballroom'],
  cash: [16, 20],
  portrait: 'doorman',
  intro: 'Michigan Avenue. The Lorelei closed in 1971 and they’ve been trying to tear it down ever since. The doorman still whistles for a cab at two in the morning. Tonight one stopped.',
  lines: { start: 'Taxi! Taxi, please. The lady needs a taxi.', hurt: 'Mind the door. Mind the door!', low: 'There’s a room for you upstairs, miss. There’s always a room.' },
});
add({
  id: 's-curve',
  name: 'The S-Curve',
  tier: 'fight',
  nerve: 24,
  deck: ['wrong-way', 'wrong-way', 'wrong-way+', 'rubbernecker', 'rubbernecker', 'the-wreck', 'third-rail', 'drowned-temp', 'river-hand'],
  lanes: ['the outer drive', 'the curve', 'Oak Street Beach'],
  cash: [14, 18],
  portrait: 'cab',
  red: 'lights',
  intro: 'Lake Shore Drive at Oak Street. They straightened the S-curve in 1986. Nobody told the people who didn’t make it.',
  lines: { start: 'Slow down. Slow down. SLOW DOWN.', hurt: 'I had the right of way!', low: 'Everybody takes the curve too fast the first time.' },
});

add({
  id: 'hearse',
  name: 'Sal Pellegrino',
  tier: 'elite',
  nerve: 36,
  breath: 1,
  deck: ['body-in-the-trunk', 'body-in-the-trunk', 'body-in-the-trunk+', 'cement-shoes', 'cement-shoes', 'pinkie-ring', 'hit-man', 'hit-man', 'alley-shiv', 'alley-shiv', 'river-hand', 'drowned-temp'],
  opening: ['drowned-temp'],
  lanes: ['the funeral home', 'the hearse', 'the Clark Street dock'],
  cash: [28, 34],
  portrait: 'hearse',
  intro: 'He drives a 1959 Cadillac hearse for a funeral home on Taylor Street, and on the side he moves the dead for the Outfit, from where they fell to where nobody looks. Tonight he’s been delivering to your address. He doesn’t like the competition.',
  lines: { start: 'Birdie Hollis. You’re taking food out of my mouth.', hurt: 'You know who I work for?', low: 'There’s room in the back. There’s always room in the back.' },
});

/** The river under South Water Street comes up every other turn of his, one lane at a time, left to right. */
const floodLane = (turn: number) => (turn > 0 && turn % 2 === 0 ? (turn / 2 - 1) % 3 : -1);
add({
  id: 'south-water',
  name: 'The Commission Man',
  tier: 'boss',
  nerve: 46,
  breath: 1,
  deck: ['mudlark', 'mudlark', 'mudlark', 'mudlark+', 'market-porter', 'market-porter', 'no-bottom-here', 'no-bottom-here', 'commission-man', 'river-hand', 'drowned-temp', 'market-porter+'],
  opening: ['mudlark', 'no-bottom-here'],
  lanes: ['the onion stalls', 'South Water Street', 'the wharf'],
  cash: [0, 0],
  portrait: 'marketman',
  red: 'scale',
  intro: 'Behind a door in the river wall of Lower Wacker, the old street is still there: cobbles, gas lamps, commission houses with their awnings down, and a man in sleeve garters weighing something on a brass scale. It isn’t onions.',
  lines: { start: 'Nineteen South Water Street. You found it, Mrs. Hollis. They always do.', hurt: 'Ten percent. I only ever took ten percent.', low: 'Every load comes to market in the end. Even the driver.' },
  endTurn: (c) => {
    const lane = floodLane(c.f.r[1].turns);
    if (lane < 0) return;
    const hers = c.units(c.other()).filter((u) => u.lane === lane);
    c.say(`The river comes up through ${c.f.lanes[lane].name}.${hers.length ? ' Everything of yours standing in it goes under, and takes 2.' : ' Nothing of yours is standing in it.'}`);
    for (const u of hers) {
      c.drown(u);
      c.damage(u, 2);
    }
  },
  hazard: (f) => {
    const next = f.r[1].turns + 1; // his coming turn
    const now = floodLane(next);
    if (now >= 0) return { lane: now, soon: false, label: 'The river', text: `Comes up through ${f.lanes[now].name} at the end of their turn.`, tag: 'Floods on their turn' };
    const later = floodLane(next + 1);
    return later >= 0 ? { lane: later, soon: true, label: 'The river', text: `Rising under ${f.lanes[later].name}. It comes up the turn after next.`, tag: 'Water rising' } : null;
  },
});

// ---------------------------------------------------------------- Night 5: the Board of Trade

add({
  id: 'boiler-room',
  name: 'The Boiler Room',
  tier: 'fight',
  nerve: 22,
  breath: 1,
  deck: ['ash-walker', 'ash-walker', 'ash-walker+', 'furnace-boy', 'furnace-boy', 'third-rail', 'clinker', 'clinker', 'cinders'],
  lanes: ['boiler one', 'boiler two', 'the coal bin'],
  cash: [12, 16],
  portrait: 'burned',
  intro: 'Three floors under LaSalle Street. Boiler two has gone cold for the first time since 1930, and the burned are coming up out of the tunnels to stand around it.',
  lines: { start: 'It’s cold, Teo. Why is it cold?', hurt: 'Light it. Light it. LIGHT IT.', low: 'We were warm once. All at once.' },
});
add({
  id: 'tunnels',
  name: 'The Freight Tunnels',
  tier: 'fight',
  nerve: 24,
  breath: 1,
  deck: ['motorman', 'motorman', 'motorman+', 'ash-walker', 'ash-walker', 'tunnel-rat', 'tunnel-rat', 'drowned-temp', 'river-hand', 'undertow'],
  lanes: ['the coal spur', 'the main line', 'the river breach'],
  cash: [14, 18],
  portrait: 'conductor',
  intro: 'Sixty miles of narrow-gauge tunnel under the Loop, forty feet down. The river came in through here last April. The burned came in behind it.',
  lines: { start: 'All aboard. All aboard for nowhere.', hurt: 'Mind the third rail. There isn’t one. Mind it anyway.', low: 'End of the line, mister. Everybody walks from here.' },
});
add({
  id: 'lobby',
  name: 'The Lobby, After Hours',
  tier: 'fight',
  nerve: 24,
  breath: 1,
  deck: ['cleaning-woman', 'cleaning-woman', 'messenger', 'messenger', 'messenger+', 'bellhop', 'bellhop', 'doorman', 'ward-voter', 'war-water'],
  lanes: ['the LaSalle Street doors', 'the elevator bank', 'the security desk'],
  cash: [16, 20],
  portrait: 'widow',
  intro: 'Marble, brass, and a ceiling forty feet up. The night guard went home sick at eleven. The lobby is full anyway.',
  lines: { start: 'You missed a spot, Marín.', hurt: 'I had this floor for thirty-six years. Thirty-six!', low: 'Somebody will have to mop you up, too.' },
});
add({
  id: 'wheat-pit',
  name: 'The Wheat Pit',
  tier: 'fight',
  nerve: 25,
  breath: 1,
  deck: ['wheat-corner', 'floor-trader', 'floor-trader', 'floor-trader+', 'runner', 'runner', 'cold-caller', 'cold-caller', 'margin'],
  lanes: ['the top step', 'the pit', 'the quote board'],
  cash: [16, 20],
  portrait: 'trader',
  intro: 'An octagon of steps on the trading floor, where wheat has been bought and sold by hand since 1930. The closing bell rang at 1:15 this afternoon. They didn’t hear it.',
  lines: { start: 'WHEAT. WHO’S SELLING WHEAT.', hurt: 'Limit down! Limit down!', low: 'Everybody gets cornered in the end, janitor.' },
});

add({
  id: 'voss',
  name: 'Superintendent Voss',
  tier: 'elite',
  nerve: 40,
  breath: 1,
  deck: ['night-guard', 'night-guard', 'night-guard+', 'fire-marshal', 'fire-marshal', 'time-clock', 'time-clock', 'pink-slip', 'hit-man', 'alley-shiv', 'alley-shiv', 'precinct-worker'],
  opening: ['fire-marshal'],
  lanes: ['the time clock', 'his office', 'the freight elevator'],
  cash: [28, 34],
  portrait: 'captain',
  intro: 'He has run the Board of Trade building since 1961, and the forty-fifth floor since before that. He signs Teo’s paycheck. He reads the dead too; he reads them for the Exchange.',
  lines: { start: 'Marín. You’re off your floor.', hurt: 'Twenty-five years, and this is how you thank me.', low: 'You’re fired, Marín. Effective forever.' },
});

/** Every third turn of hers the harvest comes: whatever of his has 2 Hold or less is cut down. */
const harvestTurn = (turn: number) => turn > 0 && turn % 3 === 0;
add({
  id: 'ceres',
  name: 'Ceres',
  tier: 'boss',
  nerve: 45,
  breath: 1,
  deck: ['red-jacket', 'red-jacket', 'red-jacket', 'red-jacket+', 'sheaf', 'sheaf', 'scythe', 'scythe', 'goddess', 'floor-trader', 'floor-trader', 'contract'],
  opening: ['red-jacket', 'scythe'],
  lanes: ['the north parapet', 'the pedestal', 'the south parapet'],
  cash: [0, 0],
  portrait: 'ceres',
  intro: 'Six hundred feet over LaSalle Street, on top of the Board of Trade, stands the goddess of grain: thirty-one feet of aluminum with no face, put up in 1930 and never once looked at closely. Tonight she has turned around to face the building.',
  lines: { start: 'Everything planted comes up in the spring, Teodoro.', hurt: 'You cannot burn a harvest that has not been sown.', low: 'I take delivery on the twentieth of March. I will take you with the rest.' },
  endTurn: (c) => {
    if (!harvestTurn(c.f.r[1].turns)) return;
    const cut = c.units(c.other()).filter((u) => u.hold <= 2);
    c.say(cut.length ? 'The harvest comes: everything of yours with 2 Hold or less is cut down.' : 'The harvest comes, and finds nothing of yours ripe.');
    cut.forEach((u) => c.destroy(u));
  },
  hazard: (f) => {
    const next = f.r[1].turns + 1; // her coming turn
    const k = [0, 1, 2].find((d) => harvestTurn(next + d)) ?? 0;
    const ripe = f.lanes.reduce((a, l) => a + l.units[0].filter((u) => u && u.hold <= 2).length, 0);
    const now = ripe ? ` Right now that’s ${ripe} of yours.` : ' Right now nothing of yours is that low.';
    if (k === 0) return { soon: false, label: 'The harvest', text: `At the end of her turn, everything of yours with 2 Hold or less is cut down.${now}`, tag: 'Harvest on her turn' };
    return { soon: true, label: 'The harvest', text: `In ${k + 1} turns, everything of yours with 2 Hold or less is cut down.${now}`, tag: `Harvest in ${k + 1} turns` };
  },
});

// ---------------------------------------------------------------- the lesson

/**
 * The first fight, before the map: what came up in the elevator. Its turns are written in
 * advance so Grandma can talk you through every one of them.
 */
add({
  id: 'elevator',
  name: 'The Elevator',
  tier: 'fight',
  nerve: 8,
  // dealt, not shuffled: the first five are its opening hand, then two a turn
  deck: ['drowned-temp', 'river-hand', 'ward-voter', 'the-soaked', 'drowned-temp', 'ward-voter', 'river-hand', 'drowned-temp', 'ward-voter'].reverse(),
  lanes: ['the copy room', 'the hallway', 'the elevator'],
  cash: [0, 0],
  portrait: 'drowned',
  intro: 'It came up from the sub-basement. The doors open on the fourteenth floor, and something steps out, dripping.',
  lines: { start: 'Going down?', hurt: 'Somebody hold the door.', low: 'Fourteen floors is a long way down, Teddy.' },
  start: (c) => {
    c.summon('ward-voter', 1, 1, 0);
  },
  script: [[{ def: 'drowned-temp', lane: 0, rank: 0 }], [{ def: 'river-hand', lane: 2, rank: 0 }, { def: 'ward-voter', lane: 1, rank: 0 }], [{ def: 'the-soaked', lane: 0, rank: 0 }]],
});

/** The ordinary fights of the first night, roughly easiest to hardest. */
export const NIGHT1_FIGHTS = ['basement', 'lower-wacker', 'bond-pit', 'maxwell', 'platform', 'river', 'bridgeport'];
