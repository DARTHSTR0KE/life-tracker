// Times as he reads them (docs/FEATURE-ROUND-4.md): "3:30 pm". Kept as HH:MM, only said and typed like this.

import { istClock } from './day';

const half = (min: number) => (((min % 1440) + 1440) % 1440 < 720 ? 'am' : 'pm');
const bare = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
};
/** Minutes of a day: 930 is "3:30 pm", 1470 (tonight) "12:30 am". */
export const say12 = (min: number): string => `${bare(min)} ${half(min)}`;
/** "3 pm" above a line of hours. */
export const hour12 = (min: number): string => `${bare(min).split(':')[0]} ${half(min)}`;
/** "3:30 to 4:15 pm", "11:30 am to 12:15 pm". */
export const span12 = (from: number, to: number): string => (half(from) === half(to) ? `${bare(from)} to ${say12(to)}` : `${say12(from)} to ${say12(to)}`);

/** "15:30", as it is kept, is "3:30 pm". */
export const time12 = (hm: string): string => say12(Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5)));
/** The clock at a moment. */
export const at12 = (at: Date | number | string): string => {
  const c = istClock(at);
  return say12(c.hour * 60 + c.minute);
};

/**
 * What he types: "330", "3:30", "3.30pm", "3p", "15:30". Without am or pm it is the next one that comes
 * after `now` and before he sleeps (`to`, minutes of the day, over 1440 after midnight). Null: not a time.
 */
export function read12(text: string, now: number, to: number): number | null {
  const m = /^(\d{1,2})(?:\s*[:.]?\s*(\d{2}))?\s*(a|p|am|pm|a\.m\.|p\.m\.)?$/i.exec(text.trim());
  if (!m) return null;
  const [h, min] = [Number(m[1]), Number(m[2] ?? 0)];
  if (min > 59 || h > 23) return null;
  const said = m[3]?.[0].toLowerCase();
  if (said && (h > 12 || h === 0)) return null;
  const first = said ? (h % 12) * 60 + min + (said === 'p' ? 720 : 0) : h * 60 + min;
  const all = said || h > 12 || h === 0 ? [first] : [(h % 12) * 60 + min, (h % 12) * 60 + min + 720];
  const next = all.flatMap((x) => [x, x + 1440]).sort((a, b) => a - b).find((x) => x >= now && x < to);
  return next ?? null;
}
