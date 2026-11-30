// Night 1, Last Train Home: from the Board of Trade to the stockyards gate, December 1993.

export type NodeKind = 'fight' | 'elite' | 'shop' | 'diner' | 'phone' | 'seance' | 'boss';

export interface Place {
  name: string;
  foe?: string; // who you meet if it's a fight
  shop?: string; // the botánica's name if it's a shop
  diner?: string;
}

export interface NightDef {
  id: string;
  n: number; // Night 1, Night 2...
  act: number;
  date: string; // as the caption would put it
  title: string;
  hero: string; // the reader's card id
  reader: string; // what the story calls them
  start: number; // minutes after midnight the night starts (negative: before midnight)
  step: number; // minutes per stop
  nerve: number;
  cash: number;
  elite: string; // the rival reader (foe id)
  boss: string; // what's waiting at the end of the line (foe id)
  phones: string[]; // payphone events this night can ring with
  seances: string[];
  /** Ja'Monte: the Major Arcana he starts the night holding, and who calls him mid-fight. */
  tarot?: string[];
  callers?: string[];
  sight?: boolean;
  /** Lorraine: she builds a case (Evidence) and interrogates. */
  evidence?: boolean;
  /** Birdie: the meter runs every fight, and she can drive. */
  meter?: boolean;
  /** Teo: the boiler is lit every fight, and he can sweep. */
  boiler?: boolean;
  /** A scene that plays the first time you reach a row (Night 2: the call at 3 a.m.). */
  interlude?: { row: number; story: string };
  rows: { kinds: NodeKind[]; places: Place[] }[];
}

export const NIGHT1: NightDef = {
  id: 'night1',
  n: 1,
  act: 1,
  date: 'Thursday, December 9, 1993',
  title: 'Last Train Home',
  hero: 'kaz',
  reader: 'Kaz',
  start: -30,
  step: 50,
  nerve: 40,
  cash: 25,
  elite: 'hennessy',
  boss: 'butcher',
  phones: ['mother', 'hot-dog', 'brother-lyle', 'pork-bellies', 'commuter', 'voter'],
  seances: ['grandma', 'priest'],
  rows: [
    { kinds: ['fight'], places: [{ name: 'The Board of Trade', foe: 'basement' }] },
    {
      kinds: ['fight', 'phone'],
      places: [{ name: 'Lower Wacker Drive', foe: 'lower-wacker' }, { name: 'Quincy/Wells', foe: 'bond-pit' }],
    },
    {
      kinds: ['shop', 'fight', 'phone'],
      places: [
        { name: 'Union Station', foe: 'river' },
        { name: 'Maxwell Street', foe: 'maxwell', shop: 'Botánica on Maxwell' },
        { name: 'Canal Street', foe: 'bond-pit', shop: 'Canal Street Botánica' },
      ],
    },
    {
      kinds: ['fight', 'diner', 'seance'],
      places: [
        { name: 'Roosevelt', foe: 'platform', diner: 'Roosevelt Coffee Shop' },
        { name: 'Halsted Street', foe: 'maxwell', diner: 'The All-Nite on Halsted' },
        { name: 'Chinatown', foe: 'platform', diner: 'Cermak Noodle House' },
      ],
    },
    {
      kinds: ['elite', 'fight', 'phone'],
      places: [
        { name: 'Bridgeport', foe: 'bridgeport' },
        { name: 'The River at Ashland', foe: 'river' },
        { name: '31st Street', foe: 'bridgeport' },
      ],
    },
    {
      kinds: ['fight', 'shop', 'seance'],
      places: [
        { name: 'Archer Avenue', foe: 'bridgeport', shop: 'Archer Avenue Botánica' },
        { name: 'Comiskey Park', foe: 'platform', shop: 'Botánica Santa Bárbara' },
        { name: 'Ashland/Archer', foe: 'river', shop: 'Botánica on Ashland' },
      ],
    },
    {
      kinds: ['diner', 'fight'],
      places: [
        { name: '47th Street', foe: 'bridgeport', diner: 'Stockyards Grill' },
        { name: 'Back of the Yards', foe: 'river', diner: 'Lou’s, Open 24 Hours' },
      ],
    },
    { kinds: ['boss'], places: [{ name: 'The Stock Yards Gate', foe: 'butcher' }] },
  ],
};
