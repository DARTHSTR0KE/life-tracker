import { RULES, type Quadrant } from './config';
import { dayKey } from './day';
import type { AwardSlot } from './types';

export type TaskList = 'work' | 'personal';
export type TaskStatus = 'open' | 'done' | 'parked';

export interface TaskLike {
  id: string;
  list: TaskList;
  quadrant: Quadrant;
  status: TaskStatus;
  due_date: string | null;
  completed_at: string | null;
  completed_day?: string | null;
  plan_day?: string | null;
  created_at?: string;
  sort_order: number;
  deleted_at?: string | null;
}

/** What a task gives. In "Also today" a longer one gives more. */
export function taskPoints(t: { quadrant: Quadrant; estimate_min?: number | null }): number {
  const { byQuadrant, also } = RULES.tasks;
  return t.quadrant === 3 && (t.estimate_min ?? 0) > also.shortMin ? also.longer : byQuadrant[t.quadrant];
}

export function taskAward(task: Pick<TaskLike, 'id' | 'quadrant'> & { estimate_min?: number | null }, day: string): AwardSlot {
  return { kind: 'task', refType: 'task', refId: task.id, day, pts: taskPoints(task) };
}

export function stepAward(stepId: string, day: string): AwardSlot {
  return { kind: 'step', refType: 'task_step', refId: stepId, day, pts: RULES.tasks.step };
}

const live = (t: { deleted_at?: string | null }) => !t.deleted_at;

/**
 * The day an open task is meant for: the one it was planned for, else the one it has to be done by,
 * else, for something in Today without either, the day it was added. Null: it has none.
 */
export function taskDay(t: Pick<TaskLike, 'quadrant' | 'status' | 'due_date' | 'plan_day' | 'created_at' | 'deleted_at'>): string | null {
  if (!live(t) || t.status !== 'open') return null;
  return t.plan_day ?? t.due_date ?? ((t.quadrant === 1 || t.quadrant === 3) && t.created_at ? dayKey(t.created_at) : null);
}

/**
 * Left over from an earlier day: since which day, or null. Leftovers are in "From before" and count in none of today's numbers (docs/RULES.md).
 */
export function leftoverSince(t: Pick<TaskLike, 'quadrant' | 'status' | 'due_date' | 'plan_day' | 'created_at' | 'deleted_at'>, today: string): string | null {
  const day = taskDay(t);
  return day && day < today ? day : null;
}
export const isLeftover = (t: Parameters<typeof leftoverSince>[0], today: string): boolean => leftoverSince(t, today) !== null;

/** All of them, the oldest first. */
export function leftovers<T extends TaskLike>(tasks: readonly T[], today: string): T[] {
  const since = (t: T) => leftoverSince(t, today)!;
  return tasks.filter((t) => isLeftover(t, today)).sort((a, b) => since(a).localeCompare(since(b)) || a.sort_order - b.sort_order);
}

/** Overdue and due-soon first (never penalised, just on top), then manual order. */
export function sortBoxTasks<T extends TaskLike>(tasks: readonly T[]): T[] {
  return [...tasks].sort((a, b) => {
    if (a.due_date && b.due_date && a.due_date !== b.due_date) return a.due_date.localeCompare(b.due_date);
    if (a.due_date && !b.due_date) return -1;
    if (!a.due_date && b.due_date) return 1;
    return a.sort_order - b.sort_order;
  });
}

/**
 * Clean desk (work) / clear home (personal): every task in that list for today or earlier (due, or planned),
 * outside Park it, is done — and at least one of them was finished today. Once per day.
 */
export function deskClearAward(tasks: readonly TaskLike[], list: TaskList, day: string): AwardSlot | null {
  const relevant = tasks.filter(
    (t) => live(t) && t.list === list && t.quadrant !== 4 && t.status !== 'parked' && ((!!t.due_date && t.due_date <= day) || (!!t.plan_day && t.plan_day <= day)),
  );
  if (relevant.length === 0) return null;
  if (!relevant.every((t) => t.status === 'done')) return null;
  if (!relevant.some((t) => t.completed_day === day)) return null;
  const reward = list === 'work' ? RULES.tasks.cleanDesk : RULES.tasks.clearHome;
  return { kind: list === 'work' ? 'clean_desk' : 'clear_home', refType: 'list', refId: list, day, ...reward };
}
