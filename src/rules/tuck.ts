// Old ones go to Someday by themselves (docs/FEATURE-ROUND-4.md § 3): in From before for five days
// without a touch. Nothing he starred, nothing with a day it is due, nothing that is held or from his calendar.
import { RULES } from './config';
import { addDays, dayKey, type DayRule } from './day';
import { leftoverSince, type TaskLike } from './tasks';

export interface TuckTask extends TaskLike {
  updated_at: string;
  hold_at?: string | null;
  calendar_event?: string | null;
}
export function toTuck<T extends TuckTask>(tasks: readonly T[], today: string, rule?: DayRule): T[] {
  const last = addDays(today, -RULES.tasks.tuckAfterDays);
  return tasks.filter((t) => {
    const since = leftoverSince(t, today);
    // It is there from the day after its own.
    return !!since && since < last && dayKey(t.updated_at, rule) <= last && t.quadrant !== 1 && !t.due_date && !t.hold_at && !t.calendar_event;
  });
}
/** Kept with the day (`day_facts`, kind `tucked`): what went, as it was, and whether he has seen it. */
export interface Tucked {
  tasks: { id: string; q: TaskLike['quadrant']; day: string | null; time: string | null }[];
  seen?: true;
}
export function readTucked(value: string | null): Tucked | null {
  try {
    const t = value ? (JSON.parse(value) as Tucked) : null;
    return t && Array.isArray(t.tasks) ? t : null;
  } catch {
    return null;
  }
}
