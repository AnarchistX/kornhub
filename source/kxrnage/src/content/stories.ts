// Which scenes belong to which night: the opening, dawn, the late-night channel after, and the
// scenes that play partway through (Night 2: the call at 3 a.m.).
import { CHANNEL_NIGHT1, NIGHT1_DAWN, NIGHT1_INTRO, type Beat, type Spot } from './story';
import { CHANNEL_NIGHT2, KAZ_CALLS, NIGHT2_DAWN, NIGHT2_INTRO } from './story2';
import { CASE_FOURTEEN, CHANNEL_NIGHT3, NIGHT3_DAWN, NIGHT3_INTRO } from './story3';
import { CHANNEL_NIGHT4, KAZ_CAB, NIGHT4_DAWN, NIGHT4_INTRO } from './story4';
import { CHANNEL_NIGHT5, FORTY_FIFTH, NIGHT5_DAWN, NIGHT5_INTRO } from './story5';

export const STORIES: Record<string, { intro: Beat[]; dawn: Beat[]; channel: Spot[] }> = {
  night1: { intro: NIGHT1_INTRO, dawn: NIGHT1_DAWN, channel: CHANNEL_NIGHT1 },
  night2: { intro: NIGHT2_INTRO, dawn: NIGHT2_DAWN, channel: CHANNEL_NIGHT2 },
  night3: { intro: NIGHT3_INTRO, dawn: NIGHT3_DAWN, channel: CHANNEL_NIGHT3 },
  night4: { intro: NIGHT4_INTRO, dawn: NIGHT4_DAWN, channel: CHANNEL_NIGHT4 },
  night5: { intro: NIGHT5_INTRO, dawn: NIGHT5_DAWN, channel: CHANNEL_NIGHT5 },
};

export const INTERLUDES: Record<string, Beat[]> = { 'kaz-calls': KAZ_CALLS, 'case-fourteen': CASE_FOURTEEN, 'kaz-cab': KAZ_CAB, 'forty-fifth': FORTY_FIFTH };
