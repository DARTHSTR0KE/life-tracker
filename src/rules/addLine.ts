// One line everywhere (docs/FEATURE-ROUND-4.md § 4): where what he typed goes.
import type { Quadrant } from './config';
import type { QuickAdd } from './quickAdd';

/** 'line': Enter, what the line says, else later today. */
export type AddTo = 'line' | 'now' | 'today' | 'week' | 'someday';
export interface AddRow {
  quadrant: Quadrant;
  plan_day: string | null;
  plan_time: string | null;
  due_date: string | null;
}
/**
 * The star is his alone: without it a new one for today is in "Also today", however long it is. A day
 * or time in the line wins over "This week" and "Someday"; "now" is now, whatever the line says.
 */
export function addRow(q: Pick<QuickAdd, 'day' | 'time' | 'by'>, to: AddTo, today: string, starred = false): AddRow {
  const due_date = q.by ? q.day : null;
  const day = q.by ? null : q.day;
  const forToday: Quadrant = starred ? 1 : 3;
  if (to === 'now') return { quadrant: forToday, plan_day: today, plan_time: null, due_date };
  if (day || q.time) {
    const on = day ?? today;
    return { quadrant: on > today ? (starred ? 1 : 2) : forToday, plan_day: on, plan_time: q.time, due_date };
  }
  if (to === 'someday' && !due_date) return { quadrant: 4, plan_day: null, plan_time: null, due_date };
  if (to === 'week' || to === 'someday' || (to === 'line' && due_date && due_date > today)) return { quadrant: 2, plan_day: null, plan_time: null, due_date };
  return { quadrant: forToday, plan_day: today, plan_time: null, due_date };
}
