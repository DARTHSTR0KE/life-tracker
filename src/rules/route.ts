// The day as a route: what is on it, in which order, and when to offer free gaps. Boxes, points
// and caps are untouched; this only decides what is shown where (docs/SPEC.md "Today", "Tasks").
import type { Quadrant } from './config';
import { RULES } from './config';
import { sortBoxTasks, type TaskLike } from './tasks';
import { orderedSteps, type StepLike } from './steps';

export interface RouteTask extends TaskLike {
  title: string;
  estimate_min?: number | null;
  plan_day?: string | null;
  plan_time?: string | null;
}
export type TaskView = 'today' | 'week' | 'someday';

/**
 * Which tab an open task sits under. Do first and Quick hit are for today unless you gave them a
 * later day; anything planned for, or due by, today is for today too.
 */
export function taskView(t: Pick<RouteTask, 'quadrant' | 'status' | 'due_date' | 'plan_day'>, today: string): TaskView {
  if (t.status === 'parked') return 'someday';
  if (t.plan_day) return t.plan_day <= today ? 'today' : 'week';
  if (t.quadrant === 1 || t.quadrant === 3) return 'today';
  if (t.due_date && t.due_date <= today) return 'today';
  return t.quadrant === 2 ? 'week' : 'someday';
}
/** "Quick ones" or "Matters today". */
export const isQuick = (t: { quadrant: Quadrant }): boolean => t.quadrant === 3;

/** Open tasks for today, in the order to do them: what matters, then quick ones. */
export function todayTasks<T extends RouteTask>(tasks: readonly T[], today: string): T[] {
  const open = tasks.filter((t) => !t.deleted_at && t.status === 'open' && taskView(t, today) === 'today');
  const order: readonly Quadrant[] = [1, 2, 4, 3];
  return order.flatMap((q) => sortBoxTasks(open.filter((t) => t.quadrant === q)));
}

/** Minutes left on a task: its open steps when they all have times, else its estimate. */
export function minutesLeft(t: { id: string; estimate_min?: number | null }, steps: readonly (StepLike & { est_min?: number | null })[]): number | null {
  const open = orderedSteps(steps, t.id).filter((s) => !s.done);
  if (open.length && open.every((s) => s.est_min)) return open.reduce((n, s) => n + (s.est_min ?? 0), 0);
  return t.estimate_min ?? null;
}

export type StopKind = 'task' | 'plan' | 'date' | 'movie';
export interface RouteEvent {
  id: string;
  kind: Exclude<StopKind, 'task'>;
  title: string;
  time: string | null;
}
export interface RouteStop<T> {
  id: string;
  kind: StopKind;
  title: string;
  time: string | null;
  task: T | null;
}
export interface DayRoute<T> {
  done: T[];
  now: T | null;
  /** With a time, earliest first. */
  later: RouteStop<T>[];
  /** Without one. */
  whenever: RouteStop<T>[];
  left: number;
  /** Known minutes of what is left, or null. */
  leftMin: number | null;
}

export function dayRoute<T extends RouteTask>(i: {
  tasks: readonly T[];
  steps: readonly (StepLike & { est_min?: number | null })[];
  events: readonly RouteEvent[];
  today: string;
  /** The task that is now (running, pinned), if any. Else the first one on the route is now. */
  nowId: string | null;
  /** Tasks finished today. */
  doneToday: readonly T[];
  /** The clock, in minutes: a task planned for this time or earlier is now. */
  nowMin?: number;
}): DayRoute<T> {
  const open = todayTasks(i.tasks, i.today);
  // The running or pinned task is now wherever it is kept.
  const chosen = i.nowId ? (i.tasks.find((t) => t.id === i.nowId && t.status === 'open' && !t.deleted_at) ?? null) : null;
  const timeOf = (t: T) => (t.plan_day === i.today && t.plan_time ? hmToMin(t.plan_time) : null);
  const timed = open.filter((t) => timeOf(t) !== null).sort((a, b) => timeOf(a)! - timeOf(b)!);
  // Its time has come; else the first thing without a time; else the next one up.
  const now = chosen ?? timed.find((t) => i.nowMin !== undefined && timeOf(t)! <= i.nowMin) ?? open.find((t) => timeOf(t) === null) ?? timed[0] ?? null;
  const rest = open.filter((t) => t.id !== now?.id);
  const stops: RouteStop<T>[] = [
    ...rest.map((t) => ({ id: t.id, kind: 'task' as const, title: t.title, time: t.plan_day === i.today ? (t.plan_time ?? null) : null, task: t })),
    ...i.events.map((e) => ({ ...e, task: null })),
  ];
  const all = now ? [now, ...rest] : rest;
  const mins = all.map((t) => minutesLeft(t, i.steps)).filter((m): m is number => !!m);
  return {
    done: [...i.doneToday],
    now,
    later: stops.filter((s) => s.time).sort((a, b) => a.time!.localeCompare(b.time!)),
    whenever: stops.filter((s) => !s.time),
    left: all.length,
    leftMin: mins.length ? mins.reduce((a, b) => a + b, 0) : null,
  };
}

/** "about 2 hours", "about 45 min": rounded, never exact. */
export function aboutTime(min: number | null): string {
  if (!min) return '';
  if (min < 55) return `about ${Math.max(5, Math.round(min / 5) * 5)} min`;
  const half = Math.round(min / 30) / 2;
  return `about ${Number.isInteger(half) ? half : `${Math.floor(half)}½`} hour${half === 1 ? '' : 's'}`;
}

/** "15 min", "1 hr 30", "2 hr": how long a list takes. */
export function lengthLabel(min: number | null): string {
  if (!min) return '';
  if (min < 60) return `${min} min`;
  return min % 60 ? `${Math.floor(min / 60)} hr ${min % 60}` : `${min / 60} hr`;
}

// ---------- Plan the day ----------
export const hmToMin = (hm: string): number => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
export const minToHm = (m: number): string => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** A task or event with no length is taken as this long when looking for a gap. */
const USUAL_MIN = 30;

/**
 * Start times for a few tasks, in order, in the free gaps of the working day (from now on, on the
 * quarter hour). Once work is over: the evening. Null when nothing fits.
 */
export function suggestTimes(minutes: readonly (number | null)[], busy: readonly { time: string; minutes: number | null }[], work: { start: string; end: string }, nowMin: number): (string | null)[] {
  const taken = busy.map((b) => ({ from: hmToMin(b.time), to: hmToMin(b.time) + (b.minutes ?? USUAL_MIN) }));
  const start = hmToMin(work.start);
  const end = hmToMin(work.end) > start ? hmToMin(work.end) : 24 * 60;
  const over = nowMin >= end - 15;
  const [from, to] = over ? [nowMin, 23 * 60] : [Math.max(start, nowMin), end];
  let at = Math.ceil(from / 15) * 15;
  return minutes.map((m) => {
    const len = m ?? USUAL_MIN;
    for (;;) {
      const clash = taken.find((b) => at < b.to && at + len > b.from);
      if (!clash) break;
      at = Math.ceil(clash.to / 15) * 15;
    }
    if (at + len > to) return null;
    const time = minToHm(at);
    at = Math.ceil((at + len) / 15) * 15;
    return time;
  });
}

/** The hours drawn on the laptop's day line: 08 to 22, wider when something is earlier or later. */
export function hourRange(times: readonly string[], from = 8, to = 22): [number, number] {
  const hours = times.map((t) => hmToMin(t) / 60);
  return [Math.min(from, ...hours.map(Math.floor)), Math.max(to, ...hours.map((h) => Math.min(24, Math.ceil(h + 0.01))))];
}

/** Rows for things on the day line so that close ones stack instead of overlapping. */
export function stackRows(positions: readonly { x: number; w: number }[], gap = 8): number[] {
  const ends: number[] = [];
  return positions.map(({ x, w }) => {
    let row = ends.findIndex((e) => e + gap <= x);
    if (row < 0) row = ends.length;
    ends[row] = x + w;
    return row;
  });
}

// ---------- quick checks on the day (secrets, the wrap up) ----------
/** Everything for today done, the last one before 18:00 (`finished` are clock minutes). */
export const clearedBySix = (left: number, finished: readonly number[]): boolean => left === 0 && finished.length > 0 && Math.max(...finished) < 18 * 60;
/** The wrap up is offered from here on. */
export const WRAP_UP_FROM = 21 * 60 + 30;
export const wrapUpTime = (clockMin: number, rolloverMin: number = RULES.defaultRolloverMin): boolean => clockMin >= WRAP_UP_FROM || clockMin < rolloverMin;
