// Random cute moments with the couple on Today (docs/FEATURE-CHARACTERS-V2.md "The couple",
// design/characters-v2/PairMoments.dc.html). Pure: the app passes in what it knows.
//
// - Only once a partner is set, and only with the switch on in Settings.
// - At most one a day at random; up to three on date days and movie nights.
// - Never during quiet hours or while a reminder is showing.
// - About 4 seconds, tap to skip. Reduce motion shows a still picture instead (the app's job).
import { istClock } from './day';
import { isQuietHours } from './panel';

export type CuteMoment = 'highfive' | 'selfie' | 'dance' | 'flower' | 'peekaboo' | 'twirl';

export const CUTE_MOMENT_MS = 4000;
/** Moments start after 10:00 and are spread over the day until 21:30. */
const FROM_MIN = 10 * 60;
const UNTIL_MIN = 21 * 60 + 30;

export interface CuteMomentInput {
  day: string;
  now: Date | number;
  enabled: boolean;
  partnerSet: boolean;
  dateDay: boolean;
  movieNight: boolean;
  quiet: { start: string; end: string };
  /** A notification card or moment is on screen. */
  reminderShowing: boolean;
  /** Moments already shown today on this device. */
  shownToday: number;
  /** Habits done today (high five needs 3). */
  habitsDone: number;
}

function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** How many moments the day may have. */
export const maxMoments = (i: Pick<CuteMomentInput, 'dateDay' | 'movieNight'>) => (i.dateDay || i.movieNight ? 3 : 1);

/** The minute of the day the n-th moment becomes due (stable per day, the same on every device). */
export function slotMinute(day: string, n: number, count: number): number {
  const span = Math.floor((UNTIL_MIN - FROM_MIN) / count);
  return FROM_MIN + n * span + (hash(`${day}#${n}`) % span);
}

/** Which moments fit the time of day (and the day). */
export function eligibleMoments(i: Pick<CuteMomentInput, 'dateDay' | 'habitsDone'>, minute: number): CuteMoment[] {
  const out: CuteMoment[] = ['flower', 'peekaboo'];
  if (i.habitsDone >= 3) out.push('highfive');
  if (minute >= 12 * 60 && minute < 17 * 60) out.push('selfie');
  if (minute >= 18 * 60) out.push('dance');
  if (i.dateDay) out.push('twirl');
  return out;
}

/** The moment to play now, or null. */
export function cuteMomentNow(i: CuteMomentInput): CuteMoment | null {
  if (!i.enabled || !i.partnerSet || i.reminderShowing) return null;
  if (isQuietHours(i.now, i.quiet)) return null;
  const count = maxMoments(i);
  if (i.shownToday >= count) return null;
  const c = istClock(i.now);
  const minute = c.hour * 60 + c.minute;
  if (minute < slotMinute(i.day, i.shownToday, count) || minute > UNTIL_MIN + 60) return null;
  const pool = eligibleMoments(i, minute);
  return pool[hash(`${i.day}*${i.shownToday}`) % pool.length];
}
