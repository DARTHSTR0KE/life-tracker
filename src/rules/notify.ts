import { RULES } from './config';
import { addDays, dayKey, dayStart, timeInDay, type DayRule } from './day';
import { isWorkDay, settlesAt, until } from './myDay';
import { LEAVE_BEFORE, leaveTimes, type TimedPlan } from './planTime';
import { isQuietHours, parseHM, type NudgeStyleId, type WorkHours } from './panel';

/**
 * Pure planner for the phone's local notifications (Phase 4): the morning line, nudges, the
 * bedtime nudge and timed reminders (date days, movie nights, birthdays — used by Phase 7).
 *
 * Local notifications can't check anything when they fire, so the app rebuilds the whole
 * schedule from these functions on open, on resume and whenever data changes. Everything here is
 * deterministic: the same inputs always give the same times and ids, so rebuilding never moves a
 * nudge or goes over the daily cap.
 */

const MIN = 60_000;

export type NotificationKind = 'morning' | 'nudge' | 'bedtime' | 'reminder';

export interface PlannedNotification {
  /** Stable key, e.g. "nudge:2026-12-19:2" or "reminder:bday_x:2027-01-09:23:30". */
  key: string;
  /** Integer id for the Android notification (derived from the key). */
  id: number;
  kind: NotificationKind;
  /** When it fires (ms since epoch). */
  at: number;
  title: string;
  body: string;
  /** Hash route opened when it is tapped, e.g. "/tasks". */
  route: string;
}

/** Stable 31-bit positive id for a key (Android notification ids are ints). */
export function notificationId(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 1) || 1;
}

function make(key: string, kind: NotificationKind, at: number, title: string, body: string, route: string): PlannedNotification {
  return { key, id: notificationId(key), kind, at, title, body, route };
}

/** A clock time ("HH:MM", India time) on a calendar date ('YYYY-MM-DD') as ms. */
export function istAt(date: string, hm: string): number {
  // dayStart with rollover 0 is midnight India time on that date.
  return dayStart(date, 0).getTime() + parseHM(hm) * MIN;
}

/** The clock time of a moment, in minutes. */
const istMin = (ts: number) => Math.floor((ts - dayStart(istDate(ts), 0).getTime()) / MIN);

/** The calendar date (India time, midnight boundary) of a moment. */
export function istDate(ts: number): string {
  return dayKey(ts, 0);
}

// ---------------------------------------------------------------------------------------------
// Quiet hours

export interface QuietCheck {
  kind: NotificationKind;
  /** For reminders: a birthday reminder at 23:30 the evening before (wish at midnight). */
  birthdayEve?: boolean;
}

/**
 * May this notification ring at `at`? Quiet hours (default 22:30–07:30) block everything except:
 * - the bedtime nudge (its own rule in docs/RULES.md), and
 * - birthday reminders at 23:30 the evening before (docs/RULES.md "Special days").
 */
export function allowedInQuietHours(at: number, quiet: { start: string; end: string }, c: QuietCheck): boolean {
  if (!isQuietHours(at, quiet)) return true;
  if (c.kind === 'bedtime') return true;
  return c.kind === 'reminder' && c.birthdayEve === true;
}

// ---------------------------------------------------------------------------------------------
// Nudges

export type NudgeWindow = 'work' | 'evening';

export interface NudgeSlot {
  at: number;
  window: NudgeWindow;
  /** Index among the day's allowed slots (0 = first nudge of the day). */
  index: number;
}

/**
 * The fixed nudge times of one app day, before any condition: in work hours (for work tasks) and
 * in the evening from the end of work until quiet hours (for habits). The first slot of each
 * window is 60 min after it opens, then one every 90 min. Slots in quiet hours are dropped, and
 * only the first `maxPerDay[style]` slots of the day are kept. A day without work is all evening,
 * from waking up. `asleep` (sleep to wake) is where the evening ends, quiet hours or not.
 */
export function nudgeSlots(input: {
  day: string;
  style: NudgeStyleId;
  workHours: WorkHours;
  quiet: { start: string; end: string };
  rolloverMin?: DayRule;
}): NudgeSlot[] {
  const rollover = input.rolloverMin ?? RULES.defaultRolloverMin;
  const dayFrom = dayStart(input.day, rollover).getTime();
  const { workHours: work, quiet } = input;
  // His evening runs past midnight, until he sleeps.
  const dayTo = settlesAt(input.day, rollover, work.wake && work.sleep ? { wake: work.wake, sleep: work.sleep } : null);
  const asleep = work.wake && work.sleep ? { start: work.sleep, end: work.wake } : quiet;
  /** The next time a clock time comes round after a moment. */
  const after = (from: number, hm: string) => from + (until(istMin(from), parseHM(hm)) || 24 * 60) * MIN;
  const workStart = timeInDay(input.day, work.start, rollover);
  const workEnd = after(workStart, work.end);
  const off = !!work.days && !isWorkDay(input.day, { workDays: work.days });

  const gap = RULES.nudges.minGapMin * MIN;
  const first = RULES.notifications.nudgeFirstOffsetMin * MIN;
  const slots: Omit<NudgeSlot, 'index'>[] = [];
  const fill = (from: number, to: number, window: NudgeWindow) => {
    for (let t = from + first; t < to; t += gap) slots.push({ at: t, window });
  };
  if (off) {
    const wake = timeInDay(input.day, asleep.end, rollover);
    fill(wake, after(wake, asleep.start), 'evening');
  } else {
    fill(workStart, workEnd, 'work');
    fill(workEnd, after(workEnd, asleep.start), 'evening');
  }

  const kept: Omit<NudgeSlot, 'index'>[] = [];
  for (const s of slots.sort((a, b) => a.at - b.at)) {
    if (s.at < dayFrom || s.at >= dayTo) continue;
    if (isQuietHours(s.at, quiet) || isQuietHours(s.at, asleep)) continue;
    // Windows can meet (work end = evening start): keep the 90-minute gap across them.
    const last = kept[kept.length - 1];
    if (last && s.at - last.at < gap) continue;
    kept.push(s);
  }
  return kept.slice(0, RULES.nudges.maxPerDay[input.style]).map((s, index) => ({ ...s, index }));
}

// ---------------------------------------------------------------------------------------------
// The day's plan

export interface DayPlanInput {
  now: number;
  /** Today's app day. */
  day: string;
  rolloverMin: DayRule;
  style: NudgeStyleId;
  workHours: WorkHours;
  quiet: { start: string; end: string };
  /** When the bedtime reminder comes; null: not at all. */
  bedtime?: string | null;
  /** "Pause nudges" (or a started movie night) until this moment (ms), if any. */
  pausedUntil?: number | null;
  /** A date day: no nudges and no bedtime nudge all day (Phase 7). */
  quietDay?: boolean;
  /** Travelling, at a wedding or during a show: no nudges and no bedtime reminder in here. */
  noNudge?: readonly { from: number; to: number }[];
  /** The evening reminders ahead: no nudge within 90 minutes of one. They don't count as nudges. */
  evening?: readonly { at: number }[];
  /** Last night, while he is still up: its reminders go on, about its own habits. */
  night?: { day: string; habitsDone: number; nextHabit: string | null; quietDay?: boolean } | null;
  /** Habits done today (0–4). */
  habitsDone: number;
  /** Title of the top open work task, if any (work-hour nudges are about it). */
  topWorkTask: string | null;
  /** First open habit's label ("Push-ups"), if any (evening nudges are about it). */
  nextHabit: string | null;
  /** A game session timer is running. */
  gameRunning: boolean;
  /** Theme words for titles. */
  text: {
    appName: string;
    morning: string;
    /** Nudge line; {task} is replaced. */
    nudge: (index: number) => string;
    bedtime: string;
  };
}

const inWindow = (hm: string, w: { start: string; end: string }) => isQuietHours(istAt('2026-01-01', hm), w);

/** Clock time `hm` on the calendar date of app day `day`, or the next one if passed. */
function nextAt(now: number, hm: string): number {
  const today = istAt(istDate(now), hm);
  return today > now ? today : istAt(addDays(istDate(now), 1), hm);
}

/**
 * Morning line, nudges and bedtime from now until the end of the app day (and tomorrow's morning).
 * - Morning: 08:30 (next one), or when he wakes if that is later.
 * - Nudges: the day's fixed slots still ahead; a work slot only while a work task is open, an
 *   evening slot only while a habit is open; none while paused.
 * - Bedtime (30 minutes before sleep): only if habits are under 3 of 4 or a game session is running.
 */
export function planDay(i: DayPlanInput): PlannedNotification[] {
  const out: PlannedNotification[] = [];
  const asleep = i.workHours.wake && i.workHours.sleep ? { start: i.workHours.sleep, end: i.workHours.wake } : i.quiet;
  const busy = (at: number) => !!i.noNudge?.some((s) => at >= s.from && at < s.to);
  const usual = RULES.notifications.morning;
  const morningAt = nextAt(i.now, inWindow(usual, asleep) ? asleep.end : usual);
  if (allowedInQuietHours(morningAt, i.quiet, { kind: 'morning' })) {
    out.push(make(`morning:${istDate(morningAt)}`, 'morning', morningAt, i.text.appName, i.text.morning, '/'));
  }

  for (const d of [...(i.night ? [i.night] : []), i]) {
    if (d.quietDay) continue;
    for (const s of nudgeSlots({ day: d.day, style: i.style, workHours: i.workHours, quiet: i.quiet, rolloverMin: i.rolloverMin })) {
      if (s.at <= i.now || busy(s.at) || (i.pausedUntil && s.at < i.pausedUntil)) continue;
      if (i.evening?.some((e) => Math.abs(e.at - s.at) < RULES.nudges.minGapMin * MIN)) continue;
      const subject = s.window === 'work' ? i.topWorkTask : d.nextHabit;
      if (!subject) continue;
      const body = i.text.nudge(s.index).replace(/\{task\}/g, subject);
      out.push(make(`nudge:${d.day}:${s.index}`, 'nudge', s.at, i.text.appName, body, s.window === 'work' ? '/tasks' : '/'));
    }
  }

  // The evening belongs to the day he woke up in, also when bedtime is after midnight.
  const bedtime = i.bedtime === undefined ? RULES.notifications.bedtime : i.bedtime;
  const evenings = bedtime === null ? [] : [addDays(i.day, -1), i.day].map((d) => ({ d, at: istAt(d, asleep.end) + until(parseHM(asleep.end), parseHM(bedtime)) * MIN }));
  const evening = evenings.find((e) => e.at > i.now) ?? { d: i.day, at: 0 };
  const bedtimeAt = evening.at;
  const its = i.night?.day === evening.d ? i.night : i;
  const needsBedtime = its.habitsDone < RULES.streak.doneThreshold || i.gameRunning;
  const bedtimePaused = its.quietDay || busy(bedtimeAt) || (i.pausedUntil != null && bedtimeAt < i.pausedUntil);
  if (needsBedtime && !bedtimePaused && bedtimeAt > i.now) {
    out.push(make(`bedtime:${evening.d}`, 'bedtime', bedtimeAt, i.text.appName, i.text.bedtime, '/'));
  }
  return out.sort((a, b) => a.at - b.at);
}

/** "Leave home at 11:30", 30 minutes before. He set the time himself, so it also rings while he sleeps. */
export function planLeaving(plans: readonly TimedPlan[], now: number, rule?: DayRule): PlannedNotification[] {
  return leaveTimes(plans, now, RULES.notifications.planAheadDays, rule).map(({ plan, at }) =>
    make(`plan:${plan.id}:${plan.start_date}`, 'reminder', at, plan.title.trim(), `Leave home at ${plan.leave_at}. That is in ${LEAVE_BEFORE} minutes.`, '/'),
  );
}

// ---------------------------------------------------------------------------------------------
// Timed reminders (special days, Phase 7 plumbing)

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

export interface ReminderText {
  partnerName: string;
  /** "Tomorrow", "In 7 days", "Today" lines. */
  when: (daysBefore: number) => string;
  /** The title for one occurrence (anniversaries count years); default fills {partner}. */
  title?: (d: SpecialDayLike, date: string) => string;
}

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
  /** A started movie night pauses reminders until then (ms); the birthday-eve one still rings. */
  pausedUntil?: number | null;
}): PlannedNotification[] {
  const ahead = input.aheadDays ?? RULES.notifications.planAheadDays;
  const today = istDate(input.now);
  // Reminders can be up to a few days before the day itself: look a little further for the days.
  const maxBefore = Math.max(0, ...input.days.flatMap((d) => (d.reminders ?? DEFAULT_REMINDERS[d.kind]).map((r) => r.daysBefore)));
  const until = addDays(today, ahead + maxBefore);
  const horizon = istAt(addDays(today, ahead), '23:59');
  const out: PlannedNotification[] = [];
  for (const d of input.days) {
    if (d.deleted_at) continue;
    for (const date of occurrences(d, today, until)) {
      const title = input.text.title ? input.text.title(d, date) : d.title.replace(/\{partner\}/g, input.text.partnerName);
      for (const r of d.reminders ?? DEFAULT_REMINDERS[d.kind]) {
        if (r.onlyIfPlanNotFinal && d.plan_final) continue;
        const on = addDays(date, -r.daysBefore);
        // Before he is up: when quiet hours end that morning, not never.
        const early = inWindow(r.time, input.quiet) && parseHM(r.time) < parseHM(input.quiet.end);
        const at = istAt(on, early ? input.quiet.end : r.time);
        if (at <= input.now || at > horizon) continue;
        const birthdayEve = d.kind === 'birthday' && r.daysBefore === 1 && r.time === RULES.notifications.birthdayEveTime;
        if (!allowedInQuietHours(at, input.quiet, { kind: 'reminder', birthdayEve })) continue;
        if (input.pausedUntil && at < input.pausedUntil && !birthdayEve) continue;
        const body = [input.text.when(r.daysBefore), r.note].filter(Boolean).join(' ');
        // A date day's day-before reminders open its plan screen.
        const route = d.kind === 'date_day' && r.daysBefore >= 1 ? `/special/${d.id}/plan` : d.kind === 'date_day' || d.kind === 'movie_night' ? '/' : '/special';
        out.push(make(`reminder:${d.id}:${date}:${r.daysBefore}:${r.time}`, 'reminder', at, title, body, route));
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
