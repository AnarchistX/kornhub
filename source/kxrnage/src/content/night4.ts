// Night 4, No Such Address: Birdie Hollis drives the overnight out of the garage under the Lake Street
// El, along the lake, down Michigan Avenue and Taylor Street, to an address that was paved over in 1925.
import type { NightDef } from './night1';

export const NIGHT4: NightDef = {
  id: 'night4',
  n: 4,
  act: 1,
  date: 'Sunday, December 12, 1993',
  title: 'No Such Address',
  hero: 'birdie',
  reader: 'Birdie',
  start: -75,
  step: 48,
  nerve: 38,
  cash: 15,
  elite: 'hearse',
  boss: 'south-water',
  phones: ['radio-marv', 'fare-orion', 'medallion', 'airport-fare'],
  seances: ['archer', 'coin-jar'],
  meter: true,
  interlude: { row: 5, story: 'kaz-cab' },
  rows: [
    { kinds: ['fight'], places: [{ name: 'The Cab Company, Lake Street', foe: 'garage' }] },
    {
      kinds: ['fight', 'phone'],
      places: [
        { name: 'Lower Wacker Drive', foe: 'lower-wacker' },
        { name: 'The Clark Street Bridge', foe: 'river' },
      ],
    },
    {
      kinds: ['fight', 'fight', 'phone'],
      places: [
        { name: 'Navy Pier', foe: 'navy-pier' },
        { name: 'The Lorelei Hotel, Michigan Avenue', foe: 'hotel' },
        { name: 'Grand Avenue', foe: 'navy-pier' },
      ],
    },
    {
      kinds: ['shop', 'fight', 'seance'],
      places: [
        { name: 'Clark and Division', foe: 'hotel', shop: 'A Botánica on Clark Street' },
        { name: 'Rush Street', foe: 'hotel', shop: 'The Garage Parts Counter' },
        { name: 'Archer Avenue', foe: 'river', shop: 'A Botánica on Clark Street' },
      ],
    },
    {
      kinds: ['fight', 'diner', 'phone'],
      places: [
        { name: 'The S-Curve, Lake Shore Drive', foe: 's-curve', diner: 'The Clark Street Grill' },
        { name: 'Oak Street Beach', foe: 's-curve', diner: 'The Lincoln Avenue Diner' },
        { name: 'The Gold Coast', foe: 'hotel', diner: 'The Clark Street Grill' },
      ],
    },
    {
      kinds: ['elite', 'fight', 'phone'],
      places: [
        { name: 'Taylor Street', foe: 'hearse' },
        { name: 'Halsted Street', foe: 'garage' },
        { name: 'Union Station', foe: 'lower-wacker' },
      ],
    },
    {
      kinds: ['fight', 'shop', 'seance'],
      places: [
        { name: 'The Clark Street Dock', foe: 'river', shop: 'The Garage Parts Counter' },
        { name: 'Wacker and Wells', foe: 's-curve', shop: 'A Botánica on Clark Street' },
        { name: 'Under the Lake Street El', foe: 'garage', shop: 'The Garage Parts Counter' },
      ],
    },
    {
      kinds: ['diner', 'fight'],
      places: [
        { name: 'Lower Michigan Avenue', foe: 'lower-wacker', diner: 'A Grill on Lower Michigan' },
        { name: 'Wacker and LaSalle', foe: 'navy-pier', diner: 'A Grill on Lower Michigan' },
      ],
    },
    { kinds: ['boss'], places: [{ name: '19 South Water Street', foe: 'south-water' }] },
  ],
};
