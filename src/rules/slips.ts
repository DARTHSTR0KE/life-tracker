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
/** From the second time on there is one more question. */
export const asksEasier = (s: { nth: number; easier: string | null }): boolean => s.nth >= 2 && !s.easier;
