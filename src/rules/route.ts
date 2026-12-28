// The day as a route: what is on it, in which order, and when to offer free gaps. Boxes, points
// and caps are untouched; this only decides what is shown where (docs/SPEC.md "Today", "Tasks").
import type { Quadrant } from './config';
import { RULES } from './config';
import { minuteOfDay } from './day';
import type { WorkHours } from './panel';
import { isLeftover, sortBoxTasks, type TaskLike } from './tasks';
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
/** "Also today" or "Matters today". */
export const isQuick = (t: { quadrant: Quadrant }): boolean => t.quadrant === 3;

/** Open tasks for today, in the order to do them: what matters, then quick ones. Leftovers are apart. */
export function todayTasks<T extends RouteTask>(tasks: readonly T[], today: string): T[] {
  const open = tasks.filter((t) => !t.deleted_at && t.status === 'open' && taskView(t, today) === 'today' && !isLeftover(t, today));
  const order: readonly Quadrant[] = [1, 2, 4, 3];
  return order.flatMap((q) => sortBoxTasks(open.filter((t) => t.quadrant === q)));
}

/** Minutes left on a task: its open steps when they all have times, else its estimate. */
export function minutesLeft(t: { id: string; estimate_min?: number | null }, steps: readonly (StepLike & { est_min?: number | null })[]): number | null {
  const open = orderedSteps(steps, t.id).filter((s) => !s.done);
  if (open.length && open.every((s) => s.est_min)) return open.reduce((n, s) => n + (s.est_min ?? 0), 0);
  return t.estimate_min ?? null;
}

export type StopKind = 'task' | 'plan' | 'event' | 'date' | 'movie' | 'lunch';
export interface RouteEvent {
  id: string;
  kind: Exclude<StopKind, 'task'>;
  title: string;
  time: string | null;
  /** A second, quiet line ("Work calendar"). */
  note?: string;
  /** From the phone's calendar. */
  cal?: boolean;
  /** One that counts, and whether he was there. */
  meeting?: boolean;
  met?: boolean;
  /** After midnight, while he is still up: it is on the next date. */
  late?: boolean;
}
export interface RouteStop<T> extends Pick<RouteEvent, 'note' | 'cal' | 'late' | 'meeting' | 'met'> {
  id: string;
  kind: StopKind;
  title: string;
  time: string | null;
  task: T | null;
}
export interface DayRoute<T> {
  done: T[];
  now: T | null;
  /** Meetings he was at. */
  met: RouteStop<T>[];
  /** The ones still to come, or not ticked. */
  meetings: number;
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
  /** When the day started, in minutes: 00:30 comes after 23:00 when that is 180. */
  from?: number;
}): DayRoute<T> {
  const from = i.from ?? 0;
  const nowMin = i.nowMin === undefined ? undefined : minuteOfDay(i.nowMin, from);
  const open = todayTasks(i.tasks, i.today);
  // The running or pinned task is now wherever it is kept.
  const chosen = i.nowId ? (i.tasks.find((t) => t.id === i.nowId && t.status === 'open' && !t.deleted_at) ?? null) : null;
  const timeOf = (t: T) => (t.plan_day === i.today && t.plan_time ? minuteOfDay(t.plan_time, from) : null);
  const timed = open.filter((t) => timeOf(t) !== null).sort((a, b) => timeOf(a)! - timeOf(b)!);
  // Its time has come; else the first thing without a time; else the next one up.
  const now = chosen ?? timed.find((t) => nowMin !== undefined && timeOf(t)! <= nowMin) ?? open.find((t) => timeOf(t) === null) ?? timed[0] ?? null;
  const rest = open.filter((t) => t.id !== now?.id);
  const stops: RouteStop<T>[] = [
    ...rest.map((t) => ({ id: t.id, kind: 'task' as const, title: t.title, time: t.plan_day === i.today ? (t.plan_time ?? null) : null, task: t })),
    ...i.events.map((e) => ({ ...e, task: null })),
  ];
  const when = (s: RouteStop<T>) => (s.late ? 24 * 60 : 0) + minuteOfDay(s.time!, from);
  // A leftover you picked is what is now, but it is not one of today's.
  const all = now && !isLeftover(now, i.today) ? [now, ...rest] : rest;
  const mins = all.map((t) => minutesLeft(t, i.steps)).filter((m): m is number => !!m);
  return {
    done: [...i.doneToday],
    now,
    met: stops.filter((s) => s.met).sort((a, b) => when(a) - when(b)),
    meetings: stops.filter((s) => s.meeting && !s.met).length,
    later: stops.filter((s) => s.time && !s.met).sort((a, b) => when(a) - when(b)),
    whenever: stops.filter((s) => !s.time),
    left: all.length,
    leftMin: mins.length ? mins.reduce((a, b) => a + b, 0) : null,
  };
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

/** The part of a day new tasks go in, in minutes: work hours from now on; once work is over, or without any, until sleep. */
function windowOf(work: WorkHours, clockMin: number, day: { from?: number; off?: boolean }) {
  const at0 = (t: string | number) => minuteOfDay(t, day.from ?? 0);
  const nowMin = at0(clockMin);
  const start = at0(work.start);
  const end = at0(work.end) > start ? at0(work.end) : 24 * 60 + (day.from ?? 0);
  const sleep = !work.sleep ? 23 * 60 : at0(work.sleep) < at0(work.wake ?? '00:00') ? at0(work.sleep) + 24 * 60 : at0(work.sleep);
  const [from, to] = day.off ? [Math.max(at0(work.wake ?? '08:00'), nowMin), sleep] : nowMin >= end - 15 ? [nowMin, sleep] : [Math.max(start, nowMin), end];
  // It may run past midnight, but what starts after it has the next date.
  return { from, to, last: 24 * 60 + (day.from ?? 0), at0 };
}
/** The free gaps in that part of the day, at least `least` minutes long. `next`: what comes after it, if anything. */
export function freeGaps(busy: readonly { time: string; minutes: number | null; title: string }[], work: WorkHours, clockMin: number, day: { from?: number; off?: boolean } = {}, least = 15): { from: number; to: number; next: string | null }[] {
  const { from, to, last, at0 } = windowOf(work, clockMin, day);
  const out: { from: number; to: number; next: string | null }[] = [];
  let at = from;
  for (const b of busy.map((x) => ({ from: at0(x.time), to: at0(x.time) + (x.minutes ?? USUAL_MIN), title: x.title })).sort((a, b) => a.from - b.from)) {
    if (b.to <= at) continue;
    if (Math.min(b.from, to) - at >= least) out.push({ from: at, to: Math.min(b.from, to), next: b.from < to ? b.title : null });
    at = Math.max(at, b.to);
  }
  if (to - at >= least) out.push({ from: at, to, next: null });
  return out.filter((g) => g.from < last);
}

/**
 * Start times for a few tasks, in order, in the free gaps of the working day (from now on, on the
 * quarter hour). Once work is over, or on a day without any: the time until sleep. Null when
 * nothing fits. `day.from`: when the day started, `day.off`: no work today.
 */
export function suggestTimes(minutes: readonly (number | null)[], busy: readonly { time: string; minutes: number | null }[], work: WorkHours, clockMin: number, day: { from?: number; off?: boolean } = {}): (string | null)[] {
  const { from, to, last, at0 } = windowOf(work, clockMin, day);
  const taken = busy.map((b) => ({ from: at0(b.time), to: at0(b.time) + (b.minutes ?? USUAL_MIN) }));
  let at = Math.ceil(from / 15) * 15;
  return minutes.map((m) => {
    const len = m ?? USUAL_MIN;
    for (;;) {
      const clash = taken.find((b) => at < b.to && at + len > b.from);
      if (!clash) break;
      at = Math.ceil(clash.to / 15) * 15;
    }
    if (at + len > to || at >= last) return null;
    const time = minToHm(at);
    at = Math.ceil((at + len) / 15) * 15;
    return time;
  });
}

/** The hours drawn on the laptop's day line (08 to 22, or waking to sleep: 9 to 26), wider when something is earlier or later. */
export function hourRange(times: readonly string[], from = 8, to = 22, dayFrom = 0): [number, number] {
  const hours = times.map((t) => minuteOfDay(t, dayFrom) / 60);
  return [Math.min(from, ...hours.map(Math.floor)), Math.max(to, ...hours.map((h) => Math.min(24 + dayFrom / 60, Math.ceil(h + 0.01))))];
}

// ---------- quick checks on the day (secrets, the wrap up) ----------
/** Everything for today done, the last one before 18:00 (`finished` are clock minutes). */
export const clearedBySix = (left: number, finished: readonly number[]): boolean => left === 0 && finished.length > 0 && Math.max(...finished) < 18 * 60;
/** The wrap up is offered from here on. */
export const WRAP_UP_FROM = 21 * 60 + 30;
export const wrapUpTime = (clockMin: number, rolloverMin: number = RULES.defaultRolloverMin): boolean => clockMin >= WRAP_UP_FROM || clockMin < rolloverMin;
