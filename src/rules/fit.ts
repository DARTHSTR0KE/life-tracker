// "It fits at 16:40": where a new task lands between what is already on that day.
import { hmToMin, minToHm } from './route';

export interface DayStop {
  id: string;
  /** HH:MM, on the same date. */
  time: string;
  title: string;
  minutes: number | null;
}
/** Without a length a thing is taken as half an hour, like in suggestTimes. */
const USUAL_MIN = 30;
const endOf = (s: Pick<DayStop, 'time' | 'minutes'>) => hmToMin(s.time) + (s.minutes ?? USUAL_MIN);
const byTime = (a: DayStop, b: DayStop) => a.time.localeCompare(b.time);

/** The few rows shown around the new one: what comes just before it and what follows. */
export function fitRows(stops: readonly DayStop[], mine: DayStop, n = 5): DayStop[] {
  const all = [...stops.filter((s) => s.id !== mine.id), mine].sort(byTime);
  const at = all.indexOf(mine);
  const from = Math.max(0, Math.min(at - 1, all.length - n));
  return all.slice(from, from + n);
}

/** Why there, in one line: "Right after Lunch.", "Before Dinner.", "Nothing else is on then." */
export function fitLine(stops: readonly DayStop[], mine: DayStop): string {
  const others = stops.filter((s) => s.id !== mine.id).sort(byTime);
  const start = hmToMin(mine.time);
  const end = endOf(mine);
  const same = others.find((s) => hmToMin(s.time) < end && endOf(s) > start);
  if (same) return `At the same time as ${same.title}.`;
  const before = others.filter((s) => endOf(s) <= start).at(-1);
  if (before && start - endOf(before) <= 15) return `Right after ${before.title}.`;
  const after = others.find((s) => hmToMin(s.time) >= end);
  if (after) return `Before ${after.title}.`;
  return before ? `After ${before.title}.` : 'Nothing else is on then.';
}

export const FIT_STEP = 5;
/** Moved by some minutes, in steps of five, between now and the end of the date. */
export function nudge(time: string, by: number, fromMin = 0): string {
  const at = Math.round((hmToMin(time) + by) / FIT_STEP) * FIT_STEP;
  return minToHm(Math.min(24 * 60 - FIT_STEP, Math.max(Math.ceil(fromMin / FIT_STEP) * FIT_STEP, at)));
}
