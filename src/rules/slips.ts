// Why something slipped (docs/FEATURE-RECORD-AND-CLEAR.md § 2). No points, no XP, no streak, never red.
import { taskDay, type TaskLike } from './tasks';

export const SLIP_REASONS = [
  { code: 'too_big', words: 'It was too big' },
  { code: 'no_start', words: 'I didn’t know where to start' },
  { code: 'came_up', words: 'Something came up' },
  { code: 'longer', words: 'It took longer' },
  { code: 'forgot', words: 'I forgot about it' },
  { code: 'no_mood', words: 'I didn’t feel like it' },
] as const;
export type SlipReason = (typeof SLIP_REASONS)[number]['code'];

export const SLIP_EASIER = [
  { code: 'smaller', words: 'Smaller steps' },
  { code: 'more_time', words: 'More time for it' },
  { code: 'ask_first', words: 'Someone to ask first' },
] as const;
export type SlipEasier = (typeof SLIP_EASIER)[number]['code'];

type SlipTask = Pick<TaskLike, 'quadrant' | 'status' | 'due_date' | 'plan_day' | 'created_at' | 'deleted_at'>;

/** The day it was meant for, when that is today or earlier and it is still open; else null: it can't slip. */
export function slipDay(t: SlipTask, today: string): string | null {
  const day = taskDay(t);
  return day && day <= today ? day : null;
}

/** 'someday' when it is out of sight; else its new day, or null when it has none. */
export function movedTo(t: SlipTask): string | null {
  return t.status === 'parked' || (t.quadrant === 4 && !t.plan_day && !t.due_date) ? 'someday' : (t.plan_day ?? t.due_date ?? null);
}

/** What a move does: it slipped from `day`, or null when it stays on its day (only later) or had none. */
export function slipOf(before: SlipTask, after: SlipTask, today: string): { day: string; moved_to: string | null } | null {
  const day = slipDay(before, today);
  if (!day || after.deleted_at || after.status === 'done') return null;
  return taskDay(after) === day ? null : { day, moved_to: movedTo(after) };
}

/** The how-manieth time, from the other days it slipped. */
export const nthSlip = (others: readonly { day: string; deleted_at?: string | null }[], day: string): number => others.filter((s) => !s.deleted_at && s.day !== day).length + 1;
/* ---- The question, and what the app does with the answer (docs/FEATURE-WHY-THINGS-SLIP.md § 1). ---- */

/** The day's row `why`: 'skip' ends it for the day, 'asked' means that the evening had its one question. */
export type WhyNote = 'asked' | 'skip' | null;
export const mayAsk = (note: string | null, evening: boolean): boolean => note !== 'skip' && !(evening && note === 'asked');

type Answered = Pick<SlipRow, 'day' | 'reason' | 'easier'>;
interface SlipRow {
  task_id: string;
  day: string;
  reason: string | null;
  easier: string | null;
  est_min: number | null;
  nth: number;
  updated_at: string;
  deleted_at?: string | null;
}

/** "What got in the way?" is asked the second time the same task slips; the first is only counted. */
export const ASK_FROM = 2;
/** The one to ask about in the evening: the biggest of those that slipped before and have no reason yet. */
export function biggest<T extends Pick<SlipRow, 'est_min' | 'nth' | 'reason' | 'deleted_at'>>(slips: readonly T[]): T | null {
  return slips.filter((s) => !s.deleted_at && !s.reason && s.nth >= ASK_FROM).sort((a, b) => (b.est_min ?? 0) - (a.est_min ?? 0) || b.nth - a.nth)[0] ?? null;
}

/** What the last answer about a task changes the next time it comes up. */
export interface NextTime {
  /** "What is the smallest part of it?" before the clock starts. */
  piece: boolean;
  /** It starts with ten minutes. */
  ten: boolean;
  /** His own time counts this much more. */
  more: number;
}
export const MORE = 1.15;
export function nextTime(slips: readonly (Answered & Pick<SlipRow, 'deleted_at'>)[]): NextTime {
  const last = slips.filter((s) => !s.deleted_at && (s.reason || s.easier)).sort((a, b) => b.day.localeCompare(a.day))[0];
  return {
    piece: last?.reason === 'too_big' || last?.reason === 'no_start' || last?.easier === 'smaller',
    ten: last?.reason === 'no_mood',
    more: last?.reason === 'longer' || last?.easier === 'more_time' ? MORE : 1,
  };
}
/** The answer counts for the next start only: once he has worked on it since, it starts as always. */
export const stillNext = (slips: readonly (Answered & Pick<SlipRow, 'deleted_at' | 'updated_at'>)[], started: readonly string[]): NextTime => {
  const n = nextTime(slips);
  const at = slips.filter((s) => !s.deleted_at && (s.reason || s.easier)).map((s) => s.updated_at).sort().at(-1);
  return at && started.some((x) => x > at) ? { ...n, piece: false, ten: false } : n;
};
/** The day after: "Something came up" is offered more visibly, and one more question comes after lunch. */
export function dayAfter(slips: readonly (Answered & Pick<SlipRow, 'deleted_at'>)[], yesterday: string): { cameUp: boolean; askMore: boolean } {
  const of = slips.filter((s) => !s.deleted_at && s.day === yesterday);
  return { cameUp: of.some((s) => s.reason === 'came_up'), askMore: of.some((s) => s.reason === 'forgot') };
}

/** From the second time on there is one more question. */
export const asksEasier = (s: { nth: number; easier: string | null }): boolean => s.nth >= ASK_FROM && !s.easier;
