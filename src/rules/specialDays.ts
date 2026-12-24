// Special days (docs/RULES.md "Special days"): pure helpers for the list, today's
// flags, "days together", the seed import and clearing a date day. Special days change no
// points, streaks or caps.
import { addDays, daysBetween, minuteOfDay } from './day';
import { occurrences, remindersFromSeed, type ReminderSpec, type SpecialDayLike, type SpecialKind } from './notify';
import type { SpecialDayFlags } from './appIcon';

export type SpecialGroup = 'partner' | 'family' | 'friend' | 'anniversary';

/** The fields the rules need (a SpecialDay row has them all). */
export interface SpecialDayData extends SpecialDayLike {
  group?: SpecialGroup | null;
  since_year?: number | null;
  time?: string | null;
  with_name?: string | null;
  film?: string | null;
  started_at?: string | null;
}

export const SPECIAL_KINDS: readonly SpecialKind[] = ['date_day', 'movie_night', 'birthday', 'anniversary', 'other'];

/** The app's own words for a day of the two of you, from before a title had no name in it. */
const OWN: Partial<Record<SpecialKind, { was: RegExp; now: string }>> = {
  date_day: { was: /^date (day|night)( with \{partner\})?$/i, now: 'Day out' },
  movie_night: { was: /^movie night( with \{partner\})?$/i, now: 'Movie night' },
};

/** "Coony's birthday" from "{partner}'s birthday". */
export const fillPartner = (s: string, partner: string) => s.replace(/\{partner\}/g, partner);

/** Years since the day started, on a given occurrence date (null when unknown or not yet 1). */
export function yearsOn(d: Pick<SpecialDayData, 'since_year'>, date: string): number | null {
  if (!d.since_year) return null;
  const n = Number(date.slice(0, 4)) - d.since_year;
  return n >= 1 ? n : null;
}

/**
 * The title shown for one occurrence. Anniversaries count the years:
 * "Anniversary: made it official" on 17 May 2027 → "1 year since we made it official".
 */
export function titleOn(d: SpecialDayData, date: string, partner: string): string {
  const own = OWN[d.kind];
  if (own?.was.test(d.title.trim())) return own.now;
  const title = fillPartner(d.title, partner);
  const n = d.kind === 'anniversary' ? yearsOn(d, date) : null;
  if (!n) return title;
  const years = `${n} ${n === 1 ? 'year' : 'years'}`;
  const m = /^Anniversary:\s*(.+)$/i.exec(title) ?? /^The day we\s+(.+)$/i.exec(title);
  return m ? `${years} since we ${m[1]}` : `${title}, ${years}`;
}

export interface Upcoming<T extends SpecialDayData = SpecialDayData> {
  day: T;
  /** The occurrence date. */
  date: string;
  /** 0 = today. */
  inDays: number;
  title: string;
}

/** Every special day's next occurrence from today (within a year), soonest first. */
export function upcoming<T extends SpecialDayData>(days: readonly T[], today: string, partner: string): Upcoming<T>[] {
  const until = addDays(today, 366);
  const out: Upcoming<T>[] = [];
  for (const d of days) {
    if (d.deleted_at) continue;
    const date = occurrences(d, today, until)[0];
    if (!date) continue;
    out.push({ day: d, date, inDays: daysBetween(today, date), title: titleOn(d, date, partner) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

/** Days that fall on one date. */
export function onDate<T extends SpecialDayData>(days: readonly T[], date: string): T[] {
  return days.filter((d) => !d.deleted_at && occurrences(d, date, date).length > 0);
}

/** What today is, for Today's mode, the app icon and the widgets. */
export function flagsFor(days: readonly SpecialDayData[], date: string): SpecialDayFlags {
  const on = onDate(days, date);
  return {
    dateDay: on.some((d) => d.kind === 'date_day'),
    movieNight: on.some((d) => d.kind === 'movie_night'),
    partnerBirthday: on.some((d) => d.kind === 'birthday' && d.group === 'partner'),
    friendBirthday: on.some((d) => d.kind === 'birthday' && d.group !== 'partner'),
  };
}

/** The "made it official" anniversary (the one "days together" counts from). */
export function officialDay<T extends SpecialDayData>(days: readonly T[]): T | null {
  const ann = days.filter((d) => !d.deleted_at && d.kind === 'anniversary' && d.since_year && d.month && d.day);
  return ann.find((d) => /official/i.test(d.title)) ?? null;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "17 May", with its year when that is not this one: since when the days are counted. */
export function togetherSince(days: readonly SpecialDayData[], today: string): string | null {
  const d = officialDay(days);
  if (!d) return null;
  const at = new Date(Date.UTC(d.since_year!, d.month! - 1, d.day!));
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC', ...(String(d.since_year) === today.slice(0, 4) ? {} : { year: 'numeric' }) }).format(at);
}

/** Days since the "made it official" anniversary (17 May 2026 → 224 on 27 Dec 2026), or null. */
export function daysTogether(days: readonly SpecialDayData[], today: string): number | null {
  const d = officialDay(days);
  if (!d) return null;
  const start = `${d.since_year}-${pad(d.month!)}-${pad(d.day!)}`;
  const n = daysBetween(start, today);
  return n >= 0 ? n : null;
}

/** The next date day or movie night from today (today included), or null. */
export function nextCoupleDay<T extends SpecialDayData>(days: readonly T[], today: string, kind: 'date_day' | 'movie_night'): Upcoming<T> | null {
  return upcoming(days, today, '').find((u) => u.day.kind === kind) ?? null;
}

/** A movie night pauses reminders for 3 hours from "Start movie night". */
export const MOVIE_PAUSE_MIN = 180;

/** The latest "reminders paused until" from movie nights started on any device (ms), or null. */
export function movieNightPause(days: readonly SpecialDayData[], nowMs: number): number | null {
  let until: number | null = null;
  for (const d of days) {
    if (d.deleted_at || d.kind !== 'movie_night' || !d.started_at) continue;
    const end = Date.parse(d.started_at) + MOVIE_PAUSE_MIN * 60_000;
    if (end > nowMs && (until === null || end > until)) until = end;
  }
  return until;
}

// ---------------------------------------------------------------------------------------------
// Clearing a date day: the jobs for that day move to the next day (a normal task edit).

export interface DueTask {
  id: string;
  due_date: string | null;
  plan_day?: string | null;
  status: string;
  deleted_at?: string | null;
}

/** Open jobs planned for a date, or due on it when they have no day. */
export function jobsDueOn<T extends DueTask>(tasks: readonly T[], date: string): T[] {
  return tasks.filter((t) => !t.deleted_at && (t.plan_day ?? t.due_date) === date && t.status !== 'done');
}

/** Where cleared jobs go: the next day ("Move all to Monday" for a Sunday date day). */
export const clearedTo = (date: string) => addDays(date, 1);

// ---------------------------------------------------------------------------------------------
// The seed (seed/special-days.json), imported once on first run.

export interface SeedDay {
  id: string;
  kind: string;
  group?: string | null;
  month?: number | null;
  day?: number | null;
  date?: string | null;
  since_year?: number | null;
  repeat_yearly?: boolean;
  title: string;
  reminders?: Parameters<typeof remindersFromSeed>[0];
}

export interface SeedRowFields {
  seedKey: string;
  kind: SpecialKind;
  group: SpecialGroup | null;
  date: string | null;
  month: number | null;
  day: number | null;
  since_year: number | null;
  repeat_yearly: boolean;
  all_day: boolean;
  time: string | null;
  title: string;
  with_name: string | null;
  film: string | null;
  reminders: ReminderSpec[] | null;
  plan: [];
  plan_final: false;
  started_at: null;
  apart: false;
  who: null;
  travel_min: null;
}

const GROUPS: readonly string[] = ['partner', 'family', 'friend', 'anniversary'];

/** Rows for the seed's days (stable ids are made from `seedKey`). Unknown kinds become "other". */
export function seedRows(seed: { days: readonly SeedDay[] }): SeedRowFields[] {
  return seed.days.map((s) => ({
    seedKey: s.id,
    kind: (SPECIAL_KINDS as readonly string[]).includes(s.kind) ? (s.kind as SpecialKind) : 'other',
    group: s.group && GROUPS.includes(s.group) ? (s.group as SpecialGroup) : null,
    date: s.date ?? null,
    month: s.month ?? null,
    day: s.day ?? null,
    since_year: s.since_year ?? null,
    repeat_yearly: s.repeat_yearly ?? !s.date,
    all_day: true,
    time: null,
    title: s.title,
    with_name: null,
    film: null,
    reminders: remindersFromSeed(s.reminders),
    plan: [],
    plan_final: false,
    started_at: null,
    apart: false,
    who: null,
    travel_min: null,
  }));
}

/** The plan a new date day starts with (from the mockup); every stop can be changed. */
export function defaultPlan(newId: () => string) {
  return [
    { id: newId(), time: '11:00', title: 'Brunch', place: '' },
    { id: newId(), time: '14:30', title: 'Movie', place: '', tickets: false },
    { id: newId(), time: '18:00', title: 'Walk and coffee', place: '' },
    { id: newId(), time: '20:00', title: 'Dinner', place: '' },
  ];
}

/** The stop that is next (or under way) at a clock time "HH:MM": the last one started, else the first. */
export function currentStop<T extends { time: string | null }>(plan: readonly T[], hm: string, from = 0): number {
  const timed = plan.map((s, i) => [s.time, i] as const).filter(([t]) => t);
  let idx = -1;
  for (const [t, i] of timed) if (minuteOfDay(t!, from) <= minuteOfDay(hm, from)) idx = i;
  if (idx === -1) return plan.length ? 0 : -1;
  // A stop counts as current until the next one starts.
  return idx;
}

/** Sorted by time, untimed stops last. */
export function sortPlan<T extends { time: string | null }>(plan: readonly T[], from = 0): T[] {
  const at = (t: string | null) => (t ? minuteOfDay(t, from) : 9999);
  return [...plan].sort((a, b) => at(a.time) - at(b.time));
}

// ---------------------------------------------------------------------------------------------
// Words for the list and the add sheet (Indian English, 12-hour times as in the mockups).

export const KIND_LABEL: Record<SpecialKind, string> = {
  date_day: 'Day out',
  movie_night: 'Movie night',
  birthday: 'Birthday',
  anniversary: 'Anniversary',
  other: 'Other',
};

export const GROUP_LABEL: Record<SpecialGroup, string> = { partner: 'Partner', family: 'Family', friend: 'Friend', anniversary: 'Anniversary' };

/** The title a new day starts with ({partner} is filled in when shown). */
export const DEFAULT_TITLE: Record<SpecialKind, string> = {
  date_day: 'Day out',
  movie_night: 'Movie night',
  birthday: '',
  anniversary: 'Anniversary: ',
  other: '',
};

/** "18:00" → "6 pm", "23:30" → "11:30 pm", "12:00" → "12 pm". */
export function clock12(hm: string): string {
  const [h, m] = hm.split(':').map(Number);
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
}

/** One reminder in words: "Day before 6 pm", "Evening before 11:30 pm", "A week before". */
export function reminderWords(r: ReminderSpec): string {
  if (r.daysBefore === 0) return `On the day ${clock12(r.time)}`;
  if (r.daysBefore === 1) return `${r.time >= '20:00' ? 'Evening' : 'Day'} before ${clock12(r.time)}`;
  if (r.daysBefore === 7) return 'A week before';
  return `${r.daysBefore} days before`;
}

/** The list's second line: "Evening before 11:30 pm, on the day 9 am". */
export function reminderSummary(rs: readonly ReminderSpec[]): string {
  if (!rs.length) return 'No reminders';
  const sorted = [...rs].sort((a, b) => b.daysBefore - a.daysBefore || a.time.localeCompare(b.time));
  const parts = sorted.map(reminderWords);
  return parts.map((p, i) => (i ? p[0].toLowerCase() + p.slice(1) : p)).join(', ');
}
