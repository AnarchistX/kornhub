// Every night of the story, in the order they're played. Finishing one unlocks the next.
import { NIGHT1, type NightDef } from './night1';
import { NIGHT2 } from './night2';

export const NIGHTS: NightDef[] = [NIGHT1, NIGHT2];

export const nightAfter = (id: string): NightDef | undefined => NIGHTS[NIGHTS.findIndex((n) => n.id === id) + 1];
