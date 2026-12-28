// What a day was like, written down for the yearly wrap (docs/FEATURE-RECORD-AND-CLEAR.md § 1).
import { addDays, dayStart } from './day';
import { lateUntil, mins, wakingDay, type MyDay } from './myDay';

export type FactKind = 'world' | 'pushups' | 'plank_s' | 'asleep' | 'asleep_from' | 'heart' | 'asks' | 'why' | 'rest' | 'alone' | 'pack' | 'longer' | 'talk' | 'year' | 'moment' | 'film' | 'forgot' | 'ask_later' | 'lunch' | 'snooze' | 'recall' | 'tucked' | 'freeze' | `met:${string}` | `notme:${string}`;
/** A plain tick on the plank. */
export const PLANK_S = 60;

/** The evening a sleep ends: until he wakes up it is still the day before. 01:20 on the 5th is the 4th's. */
export const nightOf = (ts: Date | number, my: Pick<MyDay, 'wake'>): string => wakingDay(ts, my);

/** The longest of the day counts. */
export const longerPlank = (was: string | null | undefined, s: number): string => String(Math.max(Number(was) || 0, Math.round(s)));

const HOUR = 3_600_000;
/** Asleep before this is a nap: 20:00, or six hours before he usually sleeps when that is earlier. */
const EVENING_H = 20;
const NIGHT_MIN = 3 * HOUR;
/** Up for less than this in the night: the same sleep. */
const AWAKE_MAX = 2 * HOUR;

/** When the night that follows `day` began, from what a watch recorded; null when it recorded none. */
export function sleepStart(sessions: readonly { start: number; end: number }[], day: string, my: Pick<MyDay, 'wake' | 'sleep'>): number | null {
  const midnight = dayStart(day, 0).getTime();
  const usual = lateUntil(my) ? 24 * 60 + mins(my.sleep) : mins(my.sleep);
  const from = midnight + Math.min(EVENING_H * 60, usual - 6 * 60) * 60_000;
  const to = dayStart(addDays(day, 1), 0).getTime() + mins(my.wake) * 60_000;
  const night = sessions.filter((s) => s.start >= from && s.start < to && s.end > s.start).sort((a, b) => a.start - b.start);
  type Run = { start: number; end: number; slept: number };
  let best = null as Run | null;
  let run = null as Run | null;
  for (const s of night) {
    if (run && s.start - run.end <= AWAKE_MAX) run = { start: run.start, end: Math.max(run.end, s.end), slept: run.slept + Math.max(0, s.end - Math.max(s.start, run.end)) };
    else run = { start: s.start, end: s.end, slept: s.end - s.start };
    if (run.slept >= NIGHT_MIN && (!best || run.slept > best.slept)) best = run;
  }
  return best?.start ?? null;
}
