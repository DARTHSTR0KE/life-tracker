// Plans: trips and events you put on a day ("Goa trip 22–24 Mar", "Concert 7:30 pm"). Pure
// helpers for Today, the day list, the month view and "Also add to my phone's calendar".
// Plans change no points, streaks or caps.
import { addDays, daysBetween } from './day';
import { clock12, nextCoupleDay, titleOn, type SpecialDayData } from './specialDays';

export interface PlanLike {
  id: string;
  title: string;
  /** 'YYYY-MM-DD' */
  start_date: string;
  /** Last day (inclusive) for a plan over several days, else null. */
  end_date: string | null;
  /** 'HH:MM' India time, or null for all day. */
  time: string | null;
  place: string | null;
  deleted_at?: string | null;
}

const lastDay = (p: PlanLike) => (p.end_date && p.end_date > p.start_date ? p.end_date : p.start_date);

/** Plans that cover a day (start to end, inclusive), by time. */
export function plansOn<T extends PlanLike>(plans: readonly T[], day: string): T[] {
  return plans
    .filter((p) => !p.deleted_at && p.start_date <= day && lastDay(p) >= day)
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title));
}

/** Plans not over yet: ones already running first, then by start day and time. */
export function upcomingPlans<T extends PlanLike>(plans: readonly T[], today: string): T[] {
  return plans
    .filter((p) => !p.deleted_at && lastDay(p) >= today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dm = (key: string) => ({ d: Number(key.slice(8, 10)), m: MONTHS[Number(key.slice(5, 7)) - 1] });

/** "22–24 Mar · 9 am · Goa", "30 Mar – 2 Apr", "22 Mar · 7:30 pm". */
export function planWhen(p: PlanLike): string {
  const a = dm(p.start_date);
  let when = `${a.d} ${a.m}`;
  if (p.end_date && p.end_date > p.start_date) {
    const b = dm(p.end_date);
    when = a.m === b.m && p.start_date.slice(0, 4) === p.end_date.slice(0, 4) ? `${a.d}–${b.d} ${a.m}` : `${a.d} ${a.m} – ${b.d} ${b.m}`;
  }
  return [when, p.time ? clock12(p.time) : null, p.place?.trim() || null].filter(Boolean).join(' · ');
}

/** The weeks of a month ('YYYY-MM'), Monday first; days outside the month are null. */
export function monthGrid(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const weekday = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  const cells: (string | null)[] = Array.from({ length: weekday }, () => null);
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

const IST = '+05:30';
const startMs = (p: PlanLike) => Date.parse(`${p.start_date}T${p.time ?? '00:00'}:00${IST}`);

/** What the phone's "new event" screen is filled in with. A time makes a 1-hour event. */
export function calendarEvent(p: PlanLike): { title: string; location: string; allDay: boolean; beginMs: number; endMs: number } {
  const allDay = !p.time;
  const beginMs = startMs(p);
  const endMs = allDay ? Date.parse(`${addDays(lastDay(p), 1)}T00:00:00${IST}`) : beginMs + 60 * 60_000;
  return { title: p.title.trim(), location: p.place?.trim() ?? '', allDay, beginMs, endMs };
}

const icsEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const icsDate = (key: string) => key.replace(/-/g, '');
const icsUtc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** An .ics file for one plan (Windows: open it to add to Outlook or Calendar). */
export function icsText(p: PlanLike, nowIso: string): string {
  const e = calendarEvent(p);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Life Tracker//Plans//EN',
    'BEGIN:VEVENT',
    `UID:${p.id}@life-tracker`,
    `DTSTAMP:${icsUtc(Date.parse(nowIso))}`,
    ...(e.allDay ? [`DTSTART;VALUE=DATE:${icsDate(p.start_date)}`, `DTEND;VALUE=DATE:${icsDate(addDays(lastDay(p), 1))}`] : [`DTSTART:${icsUtc(e.beginMs)}`, `DTEND:${icsUtc(e.endMs)}`]),
    `SUMMARY:${icsEscape(e.title)}`,
    ...(e.location ? [`LOCATION:${icsEscape(e.location)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n') + '\r\n';
}

/** The coming Sunday (today when today is a Sunday). */
export function nextSunday(today: string): string {
  const dow = new Date(`${today}T12:00:00Z`).getUTCDay(); // Sunday = 0
  return addDays(today, (7 - dow) % 7);
}

export type NextDateDayCard =
  | { kind: 'next'; id: string; title: string; date: string; inDays: number }
  | { kind: 'suggest'; date: string; inDays: number };

/** Today's "Next date day" card: the next one with a countdown, or a suggestion for next Sunday. */
export function nextDateDayCard<T extends SpecialDayData>(days: readonly T[], today: string, partner: string): NextDateDayCard {
  const next = nextCoupleDay(days, today, 'date_day');
  if (next) return { kind: 'next', id: next.day.id, title: titleOn(next.day, next.date, partner), date: next.date, inDays: next.inDays };
  const date = nextSunday(today);
  return { kind: 'suggest', date, inDays: daysBetween(today, date) };
}
