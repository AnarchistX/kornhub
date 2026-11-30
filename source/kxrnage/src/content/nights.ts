// Every night of the story, in the order they're played. Finishing one unlocks the next.
import { NIGHT1, type NightDef } from './night1';
import { NIGHT2 } from './night2';
import { NIGHT3 } from './night3';
import { NIGHT4 } from './night4';
import { NIGHT5 } from './night5';

export const NIGHTS: NightDef[] = [NIGHT1, NIGHT2, NIGHT3, NIGHT4, NIGHT5];

export const nightAfter = (id: string): NightDef | undefined => NIGHTS[NIGHTS.findIndex((n) => n.id === id) + 1];
