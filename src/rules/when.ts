// "When will you pick it up?": the times to choose from, by his hours (docs/SPEC.md "New task").
import { mins, until } from './myDay';
import { minToHm } from './route';

export interface TimeChip {
  label: 'Morning' | 'Afternoon' | 'Evening' | 'Late';
  time: string;
}
const HALF = 30;
/** Morning is this long after waking up, and Late this long before sleep. */
const AFTER_WAKING = 60;
const BEFORE_SLEEP = 90;
const AFTERNOON = 14 * 60;
const EVENING = 19 * 60;
/** Later than this would be the next date. */
const LATEST = 23 * 60;

/** `nowMin`: only what is still to come today. */
export function timeChips(my: { wake: string; sleep: string }, nowMin?: number): TimeChip[] {
  const wake = mins(my.wake);
  const sleep = wake + until(wake, mins(my.sleep));
  const all: [TimeChip['label'], number][] = [
    ['Morning', Math.ceil((wake + AFTER_WAKING) / HALF) * HALF],
    ['Afternoon', AFTERNOON],
    ['Evening', EVENING],
    ['Late', Math.min(LATEST, Math.floor((sleep - BEFORE_SLEEP) / HALF) * HALF)],
  ];
  return all.filter(([, m], k) => m >= wake && m < sleep && (k === all.length - 1 || m < all[k + 1][1]) && (nowMin === undefined || m > nowMin)).map(([label, m]) => ({ label, time: minToHm(m) }));
}
