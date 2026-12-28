// A time he types: "9", "930", "9:30 pm", "3p" or "21.15" (docs/FEATURE-ROUND-4.md, "Twelve hours everywhere").
import { addDays, dayStart } from './day';
import { hmToMin, minToHm } from './route';
import { read12 } from './clock12';

/** Now, when he sleeps (over 1440 after midnight) and when he is up, in minutes of the day. */
export interface Up {
  now: number;
  to: number;
  wake: number;
}
/** HH:MM, or null when it can't be read: the next one that comes while he is up, else the first after he wakes. */
export function readTime(text: string, up: Up): string | null {
  const min = read12(text, up.now, up.to) ?? read12(text, up.wake, up.wake + 1440);
  return min === null ? null : minToHm(min % 1440);
}
/** Nothing more can follow: it counts at once. "9" may still become "930", "9:30" may still become "9:30 am". */
export const isWhole = (text: string): boolean => /\d\s*[ap]\.?m\.?$/i.test(text.trim());

/** The next quarter of an hour that is at least half an hour away; late in the evening that is tomorrow. */
export function ownStart(day: string, clockMin: number): { day: string; time: string } {
  const at = Math.ceil((clockMin + 30) / 15) * 15;
  return at < 24 * 60 ? { day, time: minToHm(at) } : { day: addDays(day, 1), time: minToHm(at - 24 * 60) };
}
/** A time that has passed today means tomorrow. */
export const dayFor = (time: string, day: string, clockMin: number): string => (time < minToHm(clockMin) ? addDays(day, 1) : day);
/** That time on that date, as a moment. */
export const momentAt = (day: string, time: string): Date => new Date(dayStart(day, 0).getTime() + hmToMin(time) * 60_000);
