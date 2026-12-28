// What stands on a day with a time, and the free time around it: for "Add a task", for closing the day,
// and for the watch (docs/FEATURE-WATCH-INPUT.md § 3).
import type { DayRule } from './day';
import { LUNCH } from './doing';
import type { Lunches } from './lunch';
import { isLunch } from './scene';
import { isWorkDay, mins, until, type MyDay } from './myDay';
import type { WorkHours } from './panel';
import { plansOfDay, planSpan, type TimedPlan } from './planTime';
import { minutesLeft, suggestTimes, type RouteTask } from './route';
import { onDate, type SpecialDayData } from './specialDays';
import type { StepLike } from './steps';

const FILM_MIN = 180;
export interface Busy {
  id: string;
  title: string;
  time: string;
  /** null: nobody said. */
  minutes: number | null;
}
export interface BusyInput {
  rule: DayRule;
  hours: MyDay;
  /** He has said his hours. */
  hasHours: boolean;
  lunch?: Lunches;
  /** "One hour nobody gets", 'HH:MM', on work days. */
  hour: string | null;
  tasks: readonly (RouteTask & { title: string })[];
  steps: readonly (StepLike & { est_min?: number | null })[];
  plans: readonly (TimedPlan & { id: string })[];
  calendar: readonly (TimedPlan & { id: string })[];
  specialDays: readonly (SpecialDayData & { id: string })[];
}

export function busyOn(i: BusyInput, day: string): Busy[] {
  const lunch = i.lunch?.(day);
  return [
    ...(lunch && !i.tasks.some((t) => t.plan_day === day && isLunch(t.title)) && ![...i.plans, ...i.calendar].some((p) => p.start_date === day && isLunch(p.title)) ? [{ id: LUNCH, title: 'Lunch', time: lunch.at, minutes: lunch.min }] : []),
    ...(i.hour && (!i.hasHours || isWorkDay(day, i.hours)) ? [{ id: '', title: '', time: i.hour, minutes: 60 }] : []),
    ...i.tasks.filter((t) => t.status === 'open' && t.plan_day === day && t.plan_time).map((t) => ({ id: t.id, title: t.title, time: t.plan_time!, minutes: minutesLeft(t, i.steps) })),
    ...[...plansOfDay(i.plans, day, i.rule), ...plansOfDay(i.calendar, day, i.rule)].filter((p) => p.time && planSpan(p, i.rule).first === day).map((p) => ({ id: p.id, title: p.title, time: p.time!, minutes: p.end_time ? until(mins(p.time!), mins(p.end_time)) : null })),
    ...onDate(i.specialDays, day).flatMap((s) => (s.time ? [{ id: s.id, title: s.title, time: s.time, minutes: s.kind === 'movie_night' ? FILM_MIN : null }] : [])),
  ];
}
/** The first free times that day for a few things in a row; null: it is full. */
export const gapsOn = (i: BusyInput, work: WorkHours, day: string, minutes: readonly (number | null)[], clockMin: number): (string | null)[] =>
  suggestTimes(minutes, busyOn(i, day), work, clockMin, { off: i.hasHours && !isWorkDay(day, i.hours) });
