import { RULES, type Quadrant } from './config';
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
  sort_order: number;
  deleted_at?: string | null;
}

/**
 * Where the boxes sit on every 2×2 surface (board, picker, panel, widgets), reading order:
 * top-left Plan it (Q2), top-right Do first (Q1), bottom-left Park it (Q4), bottom-right Quick hit (Q3).
 * Important on top; urgent on the right. This overrides the mockups in design/.
 */
export const BOX_DISPLAY_ORDER: readonly Quadrant[] = [2, 1, 4, 3];

export function taskAward(task: Pick<TaskLike, 'id' | 'quadrant'>, day: string): AwardSlot {
  return { kind: 'task', refType: 'task', refId: task.id, day, ...RULES.tasks.byQuadrant[task.quadrant] };
}

export function stepAward(stepId: string, day: string): AwardSlot {
  return { kind: 'step', refType: 'task_step', refId: stepId, day, xp: RULES.tasks.stepXp, pts: 0 };
}

const live = (t: { deleted_at?: string | null }) => !t.deleted_at;

export function openInBox<T extends Omit<TaskLike, 'completed_day'>>(tasks: readonly T[], list: TaskList, quadrant: Quadrant): T[] {
  return tasks.filter((t) => live(t) && t.list === list && t.quadrant === quadrant && t.status === 'open');
}

/** Max 5 open tasks per box per list. */
export function canAddToBox(tasks: readonly TaskLike[], list: TaskList, quadrant: Quadrant, ignoreId?: string): boolean {
  return openInBox(tasks, list, quadrant).filter((t) => t.id !== ignoreId).length < RULES.tasks.capPerBox;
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
 * Clean desk (work) / clear home (personal): every task in that list due today or earlier,
 * outside Park it, is done — and at least one of them was finished today. Once per day.
 */
export function deskClearAward(tasks: readonly TaskLike[], list: TaskList, day: string): AwardSlot | null {
  const relevant = tasks.filter(
    (t) => live(t) && t.list === list && t.quadrant !== 4 && t.status !== 'parked' && t.due_date !== null && t.due_date <= day,
  );
  if (relevant.length === 0) return null;
  if (!relevant.every((t) => t.status === 'done')) return null;
  if (!relevant.some((t) => t.completed_day === day)) return null;
  const reward = list === 'work' ? RULES.tasks.cleanDesk : RULES.tasks.clearHome;
  return { kind: list === 'work' ? 'clean_desk' : 'clear_home', refType: 'list', refId: list, day, ...reward };
}
