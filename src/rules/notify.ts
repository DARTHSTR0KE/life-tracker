import { RULES } from './config';
import { addDays, dayKey, dayStart } from './day';
import { until } from './myDay';
import { isQuietHours, parseHM } from './panel';

/**
 * Reminders with a time of their own: bedtime, birthdays, date days, movie nights. The rest of the
 * phone's notes is in notes.ts, which also puts the buttons on these. Pure: the same inputs always give
 * the same times and keys, so planning them again never says anything twice.
 */

const MIN = 60_000;

export interface PlannedReminder {
  /** Stable key, e.g. "bedtime:2026-12-19" or "reminder:bday_x:2027-01-09:23:30". */
  key: string;
  kind: 'bedtime' | 'reminder';
  /** When it fires (ms since epoch). */
  at: number;
  title: string;
  body: string;
  /** Where a tap on it goes. */
  route: string;
  /** The special day it is about. */
  target?: string;
}

/** A clock time ("HH:MM", India time) on a calendar date ('YYYY-MM-DD') as ms. */
export function istAt(date: string, hm: string): number {
  // dayStart with rollover 0 is midnight India time on that date.
  return dayStart(date, 0).getTime() + parseHM(hm) * MIN;
}

/** The calendar date (India time, midnight boundary) of a moment. */
export function istDate(ts: number): string {
  return dayKey(ts, 0);
}

// ---------------------------------------------------------------------------------------------
// Quiet hours

export interface QuietCheck {
  kind: PlannedReminder['kind'];
  /** For reminders: a birthday reminder at 23:30 the evening before (wish at midnight). */
  birthdayEve?: boolean;
}

/**
 * May this notification ring at `at`? Quiet hours (default 22:30–07:30) block everything except:
 * - the bedtime reminder (its own rule in docs/RULES.md), and
 * - birthday reminders at 23:30 the evening before (docs/RULES.md "Special days").
 */
export function allowedInQuietHours(at: number, quiet: { start: string; end: string }, c: QuietCheck): boolean {
  if (!isQuietHours(at, quiet)) return true;
  if (c.kind === 'bedtime') return true;
  return c.kind === 'reminder' && c.birthdayEve === true;
}

// ---------------------------------------------------------------------------------------------
// Bedtime

export interface BedtimeInput {
  now: number;
  /** Today. */
  day: string;
  /** When it comes; null: not at all. */
  bedtime: string | null;
  /** Awake again: the evening belongs to the day he woke up in. */
  wake: string;
  /** A film that was started, "Pause nudges": nothing until then (ms). */
  pausedUntil?: number | null;
  /** A date day: none that evening. */
  quietDay?: boolean;
  /** Travelling, at a wedding or during a show: none in here. */
  busy?: readonly { from: number; to: number }[];
  /** Last night, while he is still up: about its own habits. */
  night?: { day: string; habitsDone: number; quietDay?: boolean } | null;
  /** Habits done today (0–4). */
  habitsDone: number;
  /** A game session timer is running. */
  gameRunning: boolean;
  title: string;
  body: string;
}
/** 30 minutes before he sleeps, only with habits under 3 of 4 or a game running. After midnight it is still that evening's. */
export function planBedtime(i: BedtimeInput): PlannedReminder | null {
  if (i.bedtime === null) return null;
  const evenings = [addDays(i.day, -1), i.day].map((d) => ({ d, at: istAt(d, i.wake) + until(parseHM(i.wake), parseHM(i.bedtime!)) * MIN }));
  const evening = evenings.find((e) => e.at > i.now);
  if (!evening) return null;
  const its = i.night?.day === evening.d ? i.night : i;
  if (its.habitsDone >= RULES.streak.doneThreshold && !i.gameRunning) return null;
  if (its.quietDay || i.busy?.some((s) => evening.at >= s.from && evening.at < s.to) || (i.pausedUntil && evening.at < i.pausedUntil)) return null;
  return { key: `bedtime:${evening.d}`, kind: 'bedtime', at: evening.at, title: i.title, body: i.body, route: '/goodnight' };
}

// ---------------------------------------------------------------------------------------------
// Special days

export type SpecialKind = 'date_day' | 'movie_night' | 'birthday' | 'anniversary' | 'other';

export interface ReminderSpec {
  /** 0 = on the day, 1 = the day before, 7 = a week before. */
  daysBefore: number;
  /** "HH:MM" India time. */
  time: string;
  /** Only fire while the day's plan isn't final (date day, day before 21:00). */
  onlyIfPlanNotFinal?: boolean;
  /** Short note for the body ("finalise the plan and clear the day"). */
  note?: string;
}

export interface SpecialDayLike {
  id: string;
  kind: SpecialKind;
  /** One-off date ('YYYY-MM-DD'), or month + day for yearly ones. */
  date?: string | null;
  month?: number | null;
  day?: number | null;
  repeat_yearly?: boolean;
  /** Title; "{partner}" is replaced by the partner's name. */
  title: string;
  reminders?: ReminderSpec[] | null;
  /** 'partner': one more reminder for that birthday. */
  group?: 'partner' | 'family' | 'friend' | 'anniversary' | null;
  plan_final?: boolean;
  deleted_at?: string | null;
}

/** Default reminders per kind (docs/RULES.md "Special days"). Every day can override them. */
export const DEFAULT_REMINDERS: Record<SpecialKind, ReminderSpec[]> = {
  date_day: [
    { daysBefore: 1, time: '18:00', note: 'Finalise the plan and clear the day.' },
    { daysBefore: 1, time: '21:00', onlyIfPlanNotFinal: true, note: "The plan isn't final yet." },
    { daysBefore: 0, time: '09:00' },
  ],
  movie_night: [
    { daysBefore: 1, time: '20:00', note: 'Pick a film together.' },
    { daysBefore: 0, time: '17:00', note: 'Share the link.' },
  ],
  birthday: [
    { daysBefore: 1, time: '23:30' },
    { daysBefore: 0, time: '09:00' },
  ],
  anniversary: [
    { daysBefore: 7, time: RULES.notifications.defaultReminderTime },
    { daysBefore: 0, time: '09:00' },
  ],
  other: [{ daysBefore: 0, time: '09:00' }],
};

/** Seed format (seed/special-days.json): { days_before: [7], evening_before: "23:30", on_day: "08:00" }. */
export function remindersFromSeed(seed: {
  days_before?: number[];
  evening_before?: string;
  on_day?: string;
  day_before?: string[];
} | null | undefined): ReminderSpec[] | null {
  if (!seed) return null;
  const out: ReminderSpec[] = [];
  for (const d of seed.days_before ?? []) out.push({ daysBefore: d, time: RULES.notifications.defaultReminderTime });
  for (const line of seed.day_before ?? []) {
    const m = /^(\d{1,2}:\d{2})\s*(.*)$/.exec(line.trim());
    if (m) out.push({ daysBefore: 1, time: m[1], note: m[2] || undefined, onlyIfPlanNotFinal: /(not|n't) final/i.test(m[2]) || undefined });
  }
  if (seed.evening_before) out.push({ daysBefore: 1, time: seed.evening_before });
  if (seed.on_day) {
    const m = /^(\d{1,2}:\d{2})\s*(.*)$/.exec(seed.on_day.trim());
    if (m) out.push({ daysBefore: 0, time: m[1], note: m[2] || undefined });
  }
  return out;
}

/** The dates ('YYYY-MM-DD') a special day falls on between two calendar dates (inclusive). */
export function occurrences(d: SpecialDayLike, from: string, to: string): string[] {
  if (d.date && !d.repeat_yearly) return d.date >= from && d.date <= to ? [d.date] : [];
  const month = d.month ?? (d.date ? Number(d.date.slice(5, 7)) : null);
  const dom = d.day ?? (d.date ? Number(d.date.slice(8, 10)) : null);
  if (!month || !dom) return [];
  const out: string[] = [];
  const pad = (n: number) => String(n).padStart(2, '0');
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
    // 29 Feb in a non-leap year falls on 28 Feb.
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const day = month === 2 && dom === 29 && !leap ? 28 : dom;
    const date = `${y}-${pad(month)}-${pad(day)}`;
    if (date >= from && date <= to) out.push(date);
  }
  return out;
}

/** Three weeks before the partner's birthday there is still time for a present. */
const PRESENT: ReminderSpec = { daysBefore: 21, time: RULES.notifications.defaultReminderTime, note: 'Any ideas for a present?' };
/** What a day reminds him of: his own choice, or the usual for its kind. */
export function remindersOf(d: SpecialDayLike): ReminderSpec[] {
  const own = d.reminders ?? DEFAULT_REMINDERS[d.kind];
  return d.kind === 'birthday' && d.group === 'partner' && own.length && !own.some((r) => r.daysBefore === PRESENT.daysBefore) ? [PRESENT, ...own] : own;
}

const inWindow = (hm: string, w: { start: string; end: string }) => isQuietHours(istAt('2026-01-01', hm), w);

export interface ReminderText {
  partnerName: string;
  /** "Tomorrow", "In 7 days", "Today" lines. */
  when: (daysBefore: number) => string;
  /** The title for one occurrence (anniversaries count years); default fills {partner}. */
  title?: (d: SpecialDayLike, date: string) => string;
}

const dayWord = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);
/**
 * Reminders of the given special days that fire after `now` and within `aheadDays`. Quiet hours
 * apply (one from the early morning waits until they end), except a birthday's 23:30 reminder the evening before. "Only if the plan isn't final"
 * reminders are left out once the plan is final.
 */
export function planReminders(input: {
  now: number;
  days: readonly SpecialDayLike[];
  quiet: { start: string; end: string };
  text: ReminderText;
  aheadDays?: number;
  /** Days with a time to leave: what he has to know the evening before is said with that time (notes.ts). */
  leaves?: ReadonlySet<string>;
  /** Days nothing may name while "Only my own things" is on: they still ring, and say only that. */
  hushed?: (day: SpecialDayLike) => boolean;
  /** A started movie night pauses reminders until then (ms); the birthday-eve one still rings. */
  pausedUntil?: number | null;
}): PlannedReminder[] {
  const ahead = input.aheadDays ?? RULES.notifications.planAheadDays;
  const today = istDate(input.now);
  // Reminders can be up to a few days before the day itself: look a little further for the days.
  const maxBefore = Math.max(0, ...input.days.flatMap((d) => remindersOf(d).map((r) => r.daysBefore)));
  const until = addDays(today, ahead + maxBefore);
  const horizon = istAt(addDays(today, ahead), '23:59');
  const out: PlannedReminder[] = [];
  for (const d of input.days) {
    if (d.deleted_at) continue;
    for (const date of occurrences(d, today, until)) {
      const title = input.text.title ? input.text.title(d, date) : d.title.replace(/\{partner\}/g, input.text.partnerName);
      for (const r of remindersOf(d)) {
        if (r.onlyIfPlanNotFinal && d.plan_final) continue;
        if (r.daysBefore === 1 && !r.onlyIfPlanNotFinal && d.kind === 'date_day' && input.leaves?.has(d.id)) continue;
        const on = addDays(date, -r.daysBefore);
        // Before he is up: when quiet hours end that morning, not never.
        const early = inWindow(r.time, input.quiet) && parseHM(r.time) < parseHM(input.quiet.end);
        const at = istAt(on, early ? input.quiet.end : r.time);
        if (at <= input.now || at > horizon) continue;
        const birthdayEve = d.kind === 'birthday' && r.daysBefore === 1 && r.time === RULES.notifications.birthdayEveTime;
        if (!allowedInQuietHours(at, input.quiet, { kind: 'reminder', birthdayEve })) continue;
        if (input.pausedUntil && at < input.pausedUntil && !birthdayEve) continue;
        const body = [input.text.when(r.daysBefore), r.note].filter(Boolean).join(' ');
        const plan = d.kind === 'date_day' || d.kind === 'movie_night';
        const route = r.daysBefore === PRESENT.daysBefore ? '/us/notes' : !plan ? `/us/days/${d.id}` : r.daysBefore >= 1 ? `/us/plan/${d.id}` : '/';
        const key = `reminder:${d.id}:${date}:${r.daysBefore}:${r.time}`;
        out.push(input.hushed?.(d) ? { key, kind: 'reminder', at, title: `Something you saved is ${dayWord(r.daysBefore)}`, body: 'Open the app to see it.', route: `/saved/${d.id}`, target: d.id } : { key, kind: 'reminder', at, title, body, route, target: d.id });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
