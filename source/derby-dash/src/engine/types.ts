// The data model: horses, people, venues, races, results, bets and the season.

export type Surface = 'dirt' | 'turf';
export type Going = 'fast' | 'good' | 'sloppy' | 'muddy' | 'firm' | 'soft';
export type Weather = 'clear' | 'cloudy' | 'rain' | 'fog';
export type Style = 'front' | 'press' | 'stalk' | 'close';
export type Sex = 'colt' | 'filly' | 'gelding' | 'mare' | 'horse';
export type RaceClass = 'maiden' | 'claiming' | 'allowance' | 'stakes' | 'g3' | 'g2' | 'g1';
export type CoatPattern = 'plain' | 'dapple' | 'roan' | 'pinto' | 'appaloosa';
export type SilksPattern = 'solid' | 'hoops' | 'stripes' | 'sash' | 'diamonds' | 'chevrons' | 'quarters' | 'spots' | 'sleeves' | 'braces';

export interface Look {
  coat: string; // body colour
  shade: string; // shadow side
  mane: string; // mane and tail
  points: string; // lower legs (black points on bays, same as coat otherwise)
  pattern: CoatPattern;
  patternColor: string; // white patches, spots or dapples
  face: 'none' | 'star' | 'blaze' | 'stripe';
  socks: number; // bitmask of white socks (1 = near fore, 2 = off fore, 4 = near hind, 8 = off hind)
  silks: string; // jacket
  trim: string; // pattern colour
  silksPattern: SilksPattern;
  cap: string;
  star?: number; // the owner's painting used as the portrait (1..18)
}

export interface Ability {
  cruise: number; // sustainable speed, m/s
  kick: number; // extra speed in the stretch, m/s
  early: number; // 0..1: gate speed and desire to lead
  stamina: number; // 0..1
  consistency: number; // 0..1, 1 = runs to form every time
  dirt: number; // -1..1 surface aptitude
  turf: number;
  wet: number; // -1..1 on sloppy/muddy/soft going
  dist: number; // best distance, furlongs
  gate: number; // 0..1 break reliability
}

/** One line of a horse's past performances. */
export interface PP {
  season: number;
  day: number; // race day in its season (negative: before the first season)
  venue: string;
  race: string;
  cls: RaceClass;
  dist: number;
  surface: Surface;
  going: Going;
  post: number;
  field: number;
  finish: number;
  beaten: number; // lengths behind the winner
  calls: number[]; // running positions at the calls (start, 1st, 2nd, stretch, finish)
  fig: number; // Dash Figure
  odds: number; // final odds to 1
  time: number; // final time, seconds
  top3: string[]; // names of the first three
  comment: string;
  jockey: string;
}

export interface Horse {
  id: string;
  name: string;
  age: number;
  sex: Sex;
  look: Look;
  owner: string;
  trainer: string;
  jockey: string;
  ab: Ability;
  fitness: number; // -1..1 form cycle (hidden)
  lastDay: number; // last race day run (absolute day index), -99 if never
  points: number; // Derby points this season
  earnings: number;
  history: PP[];
  retired?: boolean;
  debut?: number; // season it joined
}

export interface Person {
  id: string;
  name: string;
  skill: number; // -1..1
  note: string; // one line of colour for the program
}

export type TimeOfDay = 'morning' | 'afternoon' | 'golden' | 'twilight' | 'night';

export interface Venue {
  id: string;
  name: string;
  short: string; // three letters, for past performances
  tagline: string;
  tod: TimeOfDay;
  surfaces: Surface[];
  ovalM: number; // dirt oval length in metres
  turfM: number; // turf oval length
  stretchM: number; // home straight
  rain: number; // chance of rain on a race day
  fog: number;
  cloud: number;
}

export interface Entry {
  horse: string;
  post: number; // 1-based, also the saddlecloth number
  jockey: string;
  ml: number; // morning line, odds to 1
}

export interface RaceSpec {
  id: string; // `${season}-${day}-${num}`
  season: number;
  day: number; // 0-based race day of the season
  num: number; // race number on the card, 1-based
  venue: string;
  name: string;
  cls: RaceClass;
  ages: '3' | '3+' | '4+';
  fillies: boolean;
  dist: number; // furlongs
  surface: Surface;
  going: Going;
  weather: Weather;
  purse: number;
  points: number[]; // Derby points for 1st..4th (empty if none)
  entries: Entry[];
  seed: number;
  post: string; // post time, e.g. "1:15"
}

export interface Finish {
  horse: string;
  post: number;
  pos: number;
  time: number;
  beaten: number;
  calls: number[];
  fig: number;
  comment: string;
}

export type BetType = 'win' | 'place' | 'show' | 'exacta' | 'trifecta';

export interface Ticket {
  id: string;
  race: string;
  type: BetType;
  picks: number[][]; // per leg, the saddlecloth numbers; win/place/show: [[n]]; exacta: [[a,b,...],[...]] etc.
  box: boolean;
  base: number; // dollars per combination
  combos: number;
  cost: number;
  payout?: number; // set when the race is official
}

export interface Payouts {
  win: { post: number; pays: number }[]; // $2 payouts (dead heats can list two)
  place: { post: number; pays: number }[];
  show: { post: number; pays: number }[];
  exacta: { combo: number[]; pays: number } | null;
  trifecta: { combo: number[]; pays: number } | null;
}

export interface RaceResult {
  race: string;
  order: Finish[];
  photo: boolean;
  fractions: number[]; // leader's times at 2f, 4f, 6f... and the final time
  odds: Record<number, number>; // final win odds by post
  payouts: Payouts;
}
