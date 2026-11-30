// Night 5, The Boiler: Teo Marín climbs the Board of Trade building from the boiler room to the roof,
// floor by floor, the night the boiler goes out. The last night of Act I.
import type { NightDef } from './night1';

export const NIGHT5: NightDef = {
  id: 'night5',
  n: 5,
  act: 1,
  date: 'Monday, December 13, 1993',
  title: 'The Boiler',
  hero: 'teo',
  reader: 'Teo',
  start: -60,
  step: 45,
  nerve: 38,
  cash: 15,
  elite: 'voss',
  boss: 'ceres',
  phones: ['car-six', 'margin-desk', 'nilda', 'detective-call'],
  seances: ['firebox', 'old-st-pats'],
  boiler: true,
  interlude: { row: 5, story: 'forty-fifth' },
  rows: [
    { kinds: ['fight'], places: [{ name: 'The Boiler Room', foe: 'boiler-room' }] },
    {
      kinds: ['fight', 'phone'],
      places: [
        { name: 'The Freight Tunnels', foe: 'tunnels' },
        { name: 'The Sub-Basement', foe: 'boiler-room' },
      ],
    },
    {
      kinds: ['fight', 'fight', 'phone'],
      places: [
        { name: 'The Lobby', foe: 'lobby' },
        { name: 'The Loading Dock on Van Buren', foe: 'tunnels' },
        { name: 'The Security Desk', foe: 'lobby' },
      ],
    },
    {
      kinds: ['shop', 'fight', 'seance'],
      places: [
        { name: 'The Supply Room, Fourth Floor', foe: 'lobby', shop: 'The Supply Room' },
        { name: 'The Trading Floor', foe: 'wheat-pit', shop: 'The Supply Room' },
        { name: 'Old St. Patrick’s', foe: 'boiler-room', shop: 'A Botánica on Halsted Street' },
      ],
    },
    {
      kinds: ['fight', 'diner', 'phone'],
      places: [
        { name: 'The Bond Pit', foe: 'bond-pit', diner: 'The Night Cafeteria' },
        { name: 'The Visitors’ Gallery', foe: 'wheat-pit', diner: 'The Night Cafeteria' },
        { name: 'The Twelfth Floor', foe: 'lobby', diner: 'A Lunch Counter on Jackson' },
      ],
    },
    {
      kinds: ['elite', 'fight', 'phone'],
      places: [
        { name: 'The Superintendent’s Office', foe: 'voss' },
        { name: 'The Twentieth Floor', foe: 'lobby' },
        { name: 'The Freight Elevator', foe: 'tunnels' },
      ],
    },
    {
      kinds: ['fight', 'shop', 'seance'],
      places: [
        { name: 'The Thirtieth Floor', foe: 'wheat-pit', shop: 'The Lost and Found' },
        { name: 'The Elevator Machine Room', foe: 'boiler-room', shop: 'The Lost and Found' },
        { name: 'The Boardroom', foe: 'bond-pit', shop: 'The Supply Room' },
      ],
    },
    {
      kinds: ['diner', 'fight'],
      places: [
        { name: 'The Executive Dining Room', foe: 'wheat-pit', diner: 'The Executive Dining Room' },
        { name: 'The Forty-Fourth Floor', foe: 'lobby', diner: 'The Night Cafeteria' },
      ],
    },
    { kinds: ['boss'], places: [{ name: 'The Roof', foe: 'ceres' }] },
  ],
};
