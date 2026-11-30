// Night 2, Orion Sees All: Ja'Monte's overnight shift on the psychic line, and the walk home along
// 63rd Street, from Western Avenue to the post office at 63rd and Wallace. December 1993.
import type { NightDef } from './night1';
import { START_TAROT } from './tarot';
import { NIGHT2_CALLERS } from './callers';

export const NIGHT2: NightDef = {
  id: 'night2',
  n: 2,
  act: 1,
  date: 'Friday, December 10, 1993',
  title: 'Orion Sees All',
  hero: 'jamonte',
  reader: 'Ja’Monte',
  start: -60,
  step: 45,
  nerve: 36,
  cash: 10,
  elite: 'zora',
  boss: 'castle',
  phones: ['orion-caller', 'zodiac-call', 'denise', 'policy-wheel'],
  seances: ['sunday-plate', 'channel-62'],
  tarot: START_TAROT,
  callers: NIGHT2_CALLERS,
  sight: true,
  interlude: { row: 5, story: 'kaz-calls' },
  rows: [
    { kinds: ['fight'], places: [{ name: 'Orion Psychic Line, Western Avenue', foe: 'switchboard' }] },
    {
      kinds: ['fight', 'phone'],
      places: [
        { name: '63rd and Western', foe: 'owl-bus' },
        { name: 'Hoyne Avenue', foe: 'switchboard' },
      ],
    },
    {
      kinds: ['fight', 'fight', 'phone'],
      places: [
        { name: 'The Currency Exchange on Damen', foe: 'currency' },
        { name: 'Wood Street', foe: 'rail-yard' },
        { name: 'Marshfield Avenue', foe: 'owl-bus' },
      ],
    },
    {
      kinds: ['shop', 'fight', 'seance'],
      places: [
        { name: '63rd and Ashland', foe: 'currency', shop: 'Mr. Dee’s Spiritual Supply' },
        { name: 'Ashland/63rd Station', foe: 'rail-yard', shop: 'Station Spiritual Supply' },
        { name: 'Ogden Park', foe: 'owl-bus', shop: 'Mr. Dee’s Spiritual Supply' },
      ],
    },
    {
      kinds: ['fight', 'diner', 'phone'],
      places: [
        { name: 'Loomis Boulevard', foe: 'wake', diner: 'Lucille’s Chicken & Waffles' },
        { name: 'Throop Street', foe: 'currency', diner: 'The Throop Street Grill' },
        { name: 'Racine Avenue', foe: 'wake', diner: 'Lucille’s Chicken & Waffles' },
      ],
    },
    {
      kinds: ['elite', 'fight', 'phone'],
      places: [
        { name: 'The Zodiac Line, 63rd Street', foe: 'zora' },
        { name: 'Morgan Street', foe: 'owl-bus' },
        { name: 'Peoria Street', foe: 'rail-yard' },
      ],
    },
    {
      kinds: ['fight', 'shop', 'seance'],
      places: [
        { name: '63rd and Halsted', foe: 'sears', shop: 'Halsted Spiritual Supply' },
        { name: 'Union Avenue', foe: 'wake', shop: 'Union Avenue Candle Shop' },
        { name: 'Emerald Avenue', foe: 'sears', shop: 'Halsted Spiritual Supply' },
      ],
    },
    {
      kinds: ['diner', 'fight'],
      places: [
        { name: 'Lowe Avenue', foe: 'wake', diner: 'Ms. Bea’s 24-Hour Grill' },
        { name: 'The Englewood Sears', foe: 'sears', diner: 'Ms. Bea’s 24-Hour Grill' },
      ],
    },
    { kinds: ['boss'], places: [{ name: '63rd and Wallace', foe: 'castle' }] },
  ],
};
