// The season's racing program: what is run on each of the twelve race days. Races 1–4 are the
// undercard (maidens, claimers, allowances); races 5 and 6 are the stakes, and the Derby preps
// award points toward the Crown Derby on day 12.
import type { RaceClass, Surface } from '../engine/types';

export interface RacePlan {
  name?: string; // stakes races have names
  cls: RaceClass;
  ages: '3' | '3+' | '4+';
  fillies?: boolean;
  dist: number; // furlongs
  surface: Surface;
  points?: number[];
  field?: number; // target field size
  purse?: number;
}

const U = (cls: RaceClass, ages: RacePlan['ages'], dist: number, surface: Surface = 'dirt', fillies = false): RacePlan => ({ cls, ages, dist, surface, fillies });
const S = (name: string, cls: RaceClass, ages: RacePlan['ages'], dist: number, surface: Surface = 'dirt', extra: Partial<RacePlan> = {}): RacePlan => ({ name, cls, ages, dist, surface, ...extra });

export const PROGRAM: RacePlan[][] = [
  // 1 · Bellwater Park
  [U('maiden', '3', 6), U('claiming', '4+', 6.5), U('allowance', '3+', 8, 'turf'), U('claiming', '3+', 8.5, 'dirt', true), S('Fountain Stakes', 'stakes', '3+', 8.5, 'turf'), S('Bellwater Handicap', 'g2', '4+', 9)],
  // 2 · Sable Ridge
  [U('maiden', '3+', 7), U('claiming', '4+', 6), U('allowance', '3', 8), U('claiming', '3+', 9), S('Pinecrest Sprint', 'stakes', '3+', 6), S('Sable Ridge Mile', 'g3', '3', 8, 'dirt', { points: [10, 4, 2, 1] })],
  // 3 · Copper Mesa
  [U('maiden', '3', 6.5), U('claiming', '3+', 8), U('allowance', '4+', 7), U('allowance', '3+', 8.5, 'dirt', true), S('Saguaro Stakes', 'stakes', '3+', 8.5, 'dirt', { fillies: true }), S('Copper Mesa Derby', 'g2', '3', 9, 'dirt', { points: [20, 8, 4, 2] })],
  // 4 · Kingsmere
  [U('maiden', '3+', 8, 'turf'), U('claiming', '4+', 8.5, 'turf'), U('allowance', '3+', 9, 'turf', true), U('allowance', '3+', 10, 'turf'), S('Hedgerow Stakes', 'stakes', '3', 8, 'turf', { points: [10, 4, 2, 1] }), S('Kingsmere Cup', 'g1', '3+', 10, 'turf')],
  // 5 · Harbor Lights
  [U('maiden', '3', 6), U('claiming', '4+', 6.5), U('claiming', '3+', 8.5), U('allowance', '3', 8), S('Lighthouse Sprint', 'g3', '3+', 6), S('Harbor Lights Stakes', 'g2', '3', 8.5, 'dirt', { points: [20, 8, 4, 2] })],
  // 6 · Crown Point
  [U('maiden', '3+', 8), U('claiming', '4+', 7), U('allowance', '3+', 8, 'turf'), U('allowance', '4+', 9), S('Crown Turf Sprint', 'stakes', '3+', 5.5, 'turf'), S('Crown Prince Stakes', 'g2', '3', 9, 'dirt', { points: [30, 12, 6, 3] })],
  // 7 · Bellwater Park
  [U('maiden', '3', 7), U('claiming', '3+', 6), U('claiming', '4+', 9), U('allowance', '3+', 8.5, 'turf'), S('Lakeside Stakes', 'stakes', '3+', 9, 'turf', { fillies: true }), S('Bellwater Classic', 'g2', '3', 9, 'dirt', { points: [40, 16, 8, 4] })],
  // 8 · Sable Ridge
  [U('maiden', '3+', 6), U('claiming', '3+', 8.5), U('allowance', '3', 7), U('allowance', '3+', 9), S('Timberline Stakes', 'stakes', '3+', 8), S('Sable Ridge Gold Cup', 'g1', '4+', 10)],
  // 9 · Copper Mesa
  [U('maiden', '3', 8), U('claiming', '4+', 6), U('allowance', '3+', 6.5), U('claiming', '3+', 9), S('Mesa Mile', 'stakes', '3+', 8), S('Sun Bowl Stakes', 'g1', '3', 9, 'dirt', { points: [50, 20, 10, 5] })],
  // 10 · Kingsmere
  [U('maiden', '3+', 8.5, 'turf'), U('claiming', '3+', 9, 'turf'), U('allowance', '4+', 8, 'turf'), U('allowance', '3+', 11, 'turf'), S('Kingsmere Oaks', 'g2', '3', 9, 'turf', { fillies: true }), S('Kingsmere Turf Classic', 'g1', '3+', 12, 'turf')],
  // 11 · Harbor Lights
  [U('maiden', '3+', 6.5), U('claiming', '4+', 8), U('allowance', '3+', 6), U('allowance', '3', 8.5), S('Neon Mile', 'g3', '3+', 8), S('Harbor Lights Derby Trial', 'g1', '3', 9, 'dirt', { points: [100, 40, 20, 10] })],
  // 12 · Crown Point — Derby Day
  [U('maiden', '3', 7), U('allowance', '3+', 8.5), S('Crown Sprint', 'g1', '3+', 6), S('Crown Point Turf', 'g1', '3+', 10, 'turf'), S('Crown Mile', 'g1', '3+', 8), S('The Crown Derby', 'g1', '3', 10, 'dirt', { field: 14 })],
];

export const POST_TIMES: Record<string, string[]> = {
  morning: ['8:05', '8:35', '9:05', '9:35', '10:05', '10:40'],
  afternoon: ['1:00', '1:30', '2:00', '2:30', '3:05', '3:45'],
  golden: ['4:30', '5:00', '5:30', '6:00', '6:35', '7:10'],
  twilight: ['3:30', '4:05', '4:40', '5:20', '6:10', '7:02'],
  night: ['7:00', '7:30', '8:00', '8:30', '9:05', '9:45'],
};

export const CLASS_LABEL: Record<RaceClass, string> = {
  maiden: 'Maiden',
  claiming: 'Claiming',
  allowance: 'Allowance',
  stakes: 'Stakes',
  g3: 'Grade III',
  g2: 'Grade II',
  g1: 'Grade I',
};

export const BASE_PURSE: Record<RaceClass, number> = {
  maiden: 42000,
  claiming: 28000,
  allowance: 64000,
  stakes: 120000,
  g3: 200000,
  g2: 350000,
  g1: 600000,
};
