// Two kind rules for days off: a rest day that doesn't end the streak, and smaller targets after a
// break (docs/RULES.md "Streak"). Both count from the day they were switched on.
import { addDays } from './day';
import type { HabitTargets } from './habits';
import type { DayRecord } from './streak';

/** A day of the week (0 is Sunday), from this day on. */
export interface RestDay {
  day: number;
  from: string;
}
export const weekdayOf = (day: string): number => new Date(`${day}T00:00:00Z`).getUTCDay();
export const isRestDay = (day: string, rest: RestDay | null): boolean => !!rest && day >= rest.from && weekdayOf(day) === rest.day;

const OFF_DAYS = 3;
/** Are the targets half as big on this day: three missed days in a row before it, and no done day since. `from` null: switched off. */
export function startsSmall(records: readonly DayRecord[], day: string, from: string | null): boolean {
  if (!from) return false;
  const status = new Map(records.map((r) => [r.day, r.status]));
  const first = records.reduce<string | null>((a, r) => (a === null || r.day < a ? r.day : a), null);
  if (first === null) return false;
  let run = 0;
  for (let d = addDays(day, -1); d >= from && d >= first; d = addDays(d, -1)) {
    const st = status.get(d);
    if (st === 'done' || st === 'full') return false;
    // A freeze, a repair and a rest day were not missed. A day without a row was: the app was not opened.
    if (st === undefined || st === 'missed') run += 1;
    if (run >= OFF_DAYS) return true;
  }
  return false;
}

/** Half of each, rounded up. Extra pages still pay from the usual number, so the points stay the same. */
export const smallTargets = (t: HabitTargets): HabitTargets => ({ steps: Math.ceil(t.steps / 2), pages: Math.ceil(t.pages / 2), extraFrom: t.pages });
export const halfOf = (n: number): number => Math.ceil(n / 2);
