// A time he types: "9", "930", "9:30" or "21.15" (docs/FEATURE-ROUND-3.md § 4).
import { addDays, dayStart } from './day';
import { hmToMin, minToHm } from './route';

/** HH:MM, or null when it can't be read. */
export function readTime(text: string): string | null {
  const t = text.trim();
  const m = /^(\d{1,2})(?:\s*[:.,h ]\s*(\d{2}))?$/.exec(t) ?? /^(\d{1,2})(\d{2})$/.exec(t);
  if (!m) return null;
  const [h, min] = [Number(m[1]), Number(m[2] ?? 0)];
  return h < 24 && min < 60 ? minToHm(h * 60 + min) : null;
}
/** Nothing more can follow: it counts at once. "9" may still become "930". */
export const isWhole = (text: string): boolean => /^\d{1,2}[:.]\d{2}$|^\d{4}$/.test(text.trim());

/** The next quarter of an hour that is at least half an hour away; late in the evening that is tomorrow. */
export function ownStart(day: string, clockMin: number): { day: string; time: string } {
  const at = Math.ceil((clockMin + 30) / 15) * 15;
  return at < 24 * 60 ? { day, time: minToHm(at) } : { day: addDays(day, 1), time: minToHm(at - 24 * 60) };
}
/** A time that has passed today means tomorrow. */
export const dayFor = (time: string, day: string, clockMin: number): string => (time < minToHm(clockMin) ? addDays(day, 1) : day);
/** That time on that date, as a moment. */
export const momentAt = (day: string, time: string): Date => new Date(dayStart(day, 0).getTime() + hmToMin(time) * 60_000);
