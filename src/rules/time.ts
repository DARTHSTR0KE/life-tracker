import { RULES } from './config';
import { addDays, dayKey } from './day';

/**
 * Time tracking (Phase 4b). Every focus session is a row in focus_sessions: started_at, the
 * planned minutes (+10 min adds to them) and, once stopped, the actual minutes. These pure
 * functions turn sessions into time per task, per day and per week. A day is the app day
 * (it rolls over at 04:00 India time by default); weeks start on Monday.
 */

const MIN = 60_000;

export interface TimedSession {
  task_id: string | null;
  started_at: string;
  planned_min: number;
  actual_min: number | null;
  deleted_at?: string | null;
}

/**
 * Minutes to record when a session stops: the wall-clock time since it started, but a timer
 * left running counts at most `overrunMaxMin` past its planned end (a forgotten timer doesn't
 * turn into a 9-hour task).
 */
export function stoppedMinutes(s: Pick<TimedSession, 'started_at' | 'planned_min'>, now: Date | number): number {
  const t = typeof now === 'number' ? now : now.getTime();
  const elapsed = Math.max(0, Math.round((t - Date.parse(s.started_at)) / MIN));
  return Math.min(elapsed, s.planned_min + RULES.time.overrunMaxMin);
}

/** Minutes a session counts for: its actual minutes once stopped, else the time so far (capped the same way). */
export function sessionMinutes(s: TimedSession, now: Date | number): number {
  if (s.deleted_at) return 0;
  return s.actual_min ?? stoppedMinutes(s, now);
}

/** Total minutes per task id (sessions without a task are left out). */
export function minutesByTask(sessions: readonly TimedSession[], now: Date | number): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of sessions) {
    if (!s.task_id || s.deleted_at) continue;
    out.set(s.task_id, (out.get(s.task_id) ?? 0) + sessionMinutes(s, now));
  }
  return out;
}

/** Total minutes for one task. */
export function taskMinutes(sessions: readonly TimedSession[], taskId: string, now: Date | number): number {
  return minutesByTask(sessions, now).get(taskId) ?? 0;
}

/** The Monday that starts the week of an app day ("2026-12-21" is a Monday). */
export function weekStart(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  const back = (weekday - RULES.time.weekStartsOn + 7) % 7;
  return addDays(day, -back);
}

/** The seven app days of a week, Monday first. */
export function weekDays(day: string): string[] {
  const start = weekStart(day);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export type TimeRange = 'day' | 'week';

export interface TimeRow {
  /** null = focus without a task. */
  taskId: string | null;
  minutes: number;
  sessions: number;
}

export interface TimeReport {
  range: TimeRange;
  /** The app days covered, in order. */
  days: string[];
  total: number;
  /** Per task, most time first. */
  rows: TimeRow[];
  /** Minutes per app day in `days` (same order). */
  perDay: number[];
}

/**
 * Time in a day or a week, per task and per day. A session counts on the app day it started.
 * Sessions with no time (0 min) are left out.
 */
export function timeReport(input: {
  sessions: readonly TimedSession[];
  now: Date | number;
  range: TimeRange;
  /** Any app day in the range. */
  day: string;
  rolloverMin?: number;
}): TimeReport {
  const rollover = input.rolloverMin ?? RULES.defaultRolloverMin;
  const days = input.range === 'day' ? [input.day] : weekDays(input.day);
  const index = new Map(days.map((d, i) => [d, i]));
  const perDay = days.map(() => 0);
  const byTask = new Map<string | null, TimeRow>();
  for (const s of input.sessions) {
    if (s.deleted_at) continue;
    const i = index.get(dayKey(s.started_at, rollover));
    if (i === undefined) continue;
    const m = sessionMinutes(s, input.now);
    if (m <= 0) continue;
    perDay[i] += m;
    const row = byTask.get(s.task_id) ?? { taskId: s.task_id, minutes: 0, sessions: 0 };
    row.minutes += m;
    row.sessions += 1;
    byTask.set(s.task_id, row);
  }
  const rows = [...byTask.values()].sort((a, b) => b.minutes - a.minutes || String(a.taskId).localeCompare(String(b.taskId)));
  return { range: input.range, days, total: perDay.reduce((a, b) => a + b, 0), rows, perDay };
}
