// From his tasks, hours and appointments to what the mentor's rules read (rules/mentor.ts). Pure.
import type { Lunch } from './lunch';
import { dayStart, daysBetween, minuteOfDay, type DayRule } from './day';
import { MENTOR, pastOf, type MDay, type MEvent, type MTask, type Past } from './mentor';
import { isWorkDay, type MyDay } from './myDay';
import { planSpan, type TimedPlan } from './planTime';
import { minutesLeft } from './route';
import { nextTime } from './slips';
import type { StepLike } from './steps';
import { isLeftover, taskDay, type TaskLike } from './tasks';
import { taskMinutes } from './time';

const MIN = 60_000;
/** Due within so many days: it is on the mentor's list, whatever day it is planned for. */
const SOON = 5;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const weekday = (key: string) => WEEKDAYS[new Date(`${key}T12:00:00Z`).getUTCDay()];

export type MentorTask = TaskLike & { id: string; title: string; list: string; estimate_min: number | null; plan_day: string | null; wait: string | null; wait_who: string | null; hold_at: string | null; completed_at: string | null };
type SlipRow = { task_id: string; day: string; reason: string | null; easier: string | null; deleted_at?: string | null };
type Session = { task_id: string | null; started_at: string; planned_min: number; actual_min: number | null; deleted_at?: string | null };

/** On the mentor's list: today's, the ones from before, what is due soon, and what someone waits for. */
export function isForToday(t: MentorTask, today: string): boolean {
  if (t.status !== 'open' || t.deleted_at) return false;
  const day = taskDay(t);
  if (isLeftover(t, today) || day === today) return true;
  if (t.plan_day && t.plan_day > today) return false;
  const due = t.due_date ? daysBetween(today, t.due_date) : null;
  return (due !== null && due <= SOON) || (!!t.wait && t.wait !== 'nothing' && t.quadrant !== 4);
}

export function mentorTask(t: MentorTask, i: { today: string; steps: readonly (StepLike & { est_min?: number | null })[]; slips: readonly SlipRow[]; order: number; /** "Add a third": every guess counts this much more. */ more?: number }): MTask {
  const own = i.slips.filter((s) => s.task_id === t.id && !s.deleted_at);
  const moved = new Set(own.map((s) => s.day)).size;
  const due = t.due_date ? Math.max(0, daysBetween(i.today, t.due_date)) : null;
  return {
    id: t.id,
    title: t.title,
    est: minutesLeft(t, i.steps) ?? MENTOR.unknown,
    kind: t.list,
    due,
    ...(due !== null && t.due_date ? { dueOn: weekday(t.due_date) } : {}),
    mine: taskDay(t) === i.today,
    wait: (t.wait as MTask['wait']) ?? null,
    who: t.wait_who,
    // One from before that nobody closed the day on has moved once all the same.
    carried: Math.max(moved, isLeftover(t, i.today) ? 1 : 0),
    held: !!t.hold_at,
    more: nextTime(own).more * (i.more ?? 1),
    order: i.order,
  };
}

/** What finished tasks of each list really took against his guess. */
export const pastOfTasks = (tasks: readonly MentorTask[], sessions: readonly Session[], now: number): Past =>
  pastOf(tasks.filter((t) => t.status === 'done' && !t.deleted_at && t.estimate_min).map((t) => ({ kind: t.list, est: t.estimate_min, took: taskMinutes(sessions as never, t.id, now) || null })));

/** The day the mentor plans: his work hours, on a day off or after work the time that is left. */
export function mentorDay(i: { day: string; from: number; clockMin: number; hours: MyDay; hasHours: boolean; share: number; lunch: Lunch | null; events: readonly (TimedPlan & { title: string })[]; rule: DayRule; /** Minutes after an event that are not planned. */ after?: number | null }): MDay & { off: boolean } {
  const at = (t: string | number) => minuteOfDay(t, i.from);
  const now = at(i.clockMin);
  const { work, wake, sleep } = i.hours;
  const over = (t: string, than: number) => (at(t) <= than ? at(t) + 1440 : at(t));
  const start = at(work.start);
  const workEnd = over(work.end, start);
  const bed = over(sleep, at(wake));
  const off = i.hasHours && !isWorkDay(i.day, i.hours);
  const zero = dayStart(i.day, 0).getTime();
  const events: MEvent[] = i.events
    .map((p) => ({ p, s: planSpan(p, i.rule) }))
    .filter(({ s }) => s.timed && s.to - s.from < 20 * 60 * MIN)
    .map(({ p, s }) => ({ title: p.title, from: (s.from - zero) / MIN, to: (s.to - zero) / MIN, ...(s.leave < s.from ? { leave: (s.leave - zero) / MIN } : {}), ...(i.after ? { after: i.after } : {}) }))
    .filter((e) => e.to > 0 && e.from < bed)
    .sort((a, b) => a.from - b.from);
  const day = { share: i.share, lunch: i.lunch ? at(i.lunch.at) : null, lunchMin: i.lunch?.min, events, off };
  if (off) return { ...day, start: at(wake) + 60, end: Math.max(bed - 120, at(wake) + 120) };
  // Work is over, and he still wants to do something: until an hour before he sleeps.
  if (now >= workEnd - 15 && bed - 60 > workEnd) return { ...day, start: workEnd, end: bed - 60 };
  return { ...day, start, end: workEnd };
}
