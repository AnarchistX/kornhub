// Night 3, Dry Clothes: Lorraine Bell works the Halvorsen case from the river at Wells Street, through
// the Loop, the lockup at Eleventh and State and the county morgue, and back to the bridge before dawn.
import type { NightDef } from './night1';

export const NIGHT3: NightDef = {
  id: 'night3',
  n: 3,
  act: 1,
  date: 'Saturday, December 11, 1993',
  title: 'Dry Clothes',
  hero: 'lorraine',
  reader: 'Lorraine',
  start: -60,
  step: 45,
  nerve: 38,
  cash: 20,
  elite: 'moran',
  boss: 'collector',
  phones: ['dispatch', 'informant-call', 'reporter', 'widow'],
  seances: ['back-seat', 'holy-name'],
  evidence: true,
  interlude: { row: 5, story: 'case-fourteen' },
  rows: [
    { kinds: ['fight'], places: [{ name: 'The River at Wells Street', foe: 'bridge' }] },
    {
      kinds: ['fight', 'phone'],
      places: [
        { name: 'Lower Wacker Drive', foe: 'lower-wacker' },
        { name: 'Wacker and LaSalle', foe: 'bridge' },
      ],
    },
    {
      kinds: ['fight', 'fight', 'phone'],
      places: [
        { name: 'Halvorsen Pike & Co., LaSalle Street', foe: 'bucket-shop' },
        { name: 'The Board of Trade', foe: 'bond-pit' },
        { name: 'Quincy and Wells', foe: 'bucket-shop' },
      ],
    },
    {
      kinds: ['shop', 'fight', 'seance'],
      places: [
        { name: 'Eleventh and State', foe: 'lockup', shop: 'The Property Room' },
        { name: 'Printers Row', foe: 'lockup', shop: 'A Pawnshop on State Street' },
        { name: 'Holy Name Cathedral', foe: 'bridge', shop: 'The Property Room' },
      ],
    },
    {
      kinds: ['fight', 'diner', 'phone'],
      places: [
        { name: 'Illinois Bell, Washington Street', foe: 'bell', diner: 'The Third Shift Grill' },
        { name: 'Randolph Street', foe: 'bell', diner: 'The Randolph Street Diner' },
        { name: 'Clark and Lake', foe: 'lockup', diner: 'The Third Shift Grill' },
      ],
    },
    {
      kinds: ['elite', 'fight', 'phone'],
      places: [
        { name: 'The Squad Room, Eleventh and State', foe: 'moran' },
        { name: 'Wolf Point', foe: 'bridge' },
        { name: 'Lake Street', foe: 'bell' },
      ],
    },
    {
      kinds: ['fight', 'shop', 'seance'],
      places: [
        { name: 'The Cook County Morgue', foe: 'morgue', shop: 'A Pawnshop on Madison' },
        { name: 'Harrison Street', foe: 'morgue', shop: 'A Pawnshop on Madison' },
        { name: 'Under the Lake Street El', foe: 'lockup', shop: 'The Property Room' },
      ],
    },
    {
      kinds: ['diner', 'fight'],
      places: [
        { name: 'Ohio Street', foe: 'morgue', diner: 'The Ohio Street Diner' },
        { name: 'The Merchandise Mart', foe: 'bucket-shop', diner: 'The Ohio Street Diner' },
      ],
    },
    { kinds: ['boss'], places: [{ name: 'The Wells Street Bridge', foe: 'collector' }] },
  ],
};
