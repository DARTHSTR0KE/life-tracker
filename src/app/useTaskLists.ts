// The four boxes shown by time (docs/SPEC.md "Tasks"): shared by the phone tab and the laptop columns.
import { useMemo } from 'react';
import { useAllSteps, useSettings, useTasks, useTodayKey } from '../data/hooks';
import type { Task } from '../data/db';
import { byAdded } from '../rules/order';
import type { Quadrant } from '../rules/config';
import { dayKey } from '../rules/day';
import { isQuick, minutesLeft, taskView, todayTasks } from '../rules/route';
import type { TaskList } from '../rules/tasks';
import { ruleOf } from '../data/settings';

export type ListFilter = TaskList | 'all';
export const NEXT_FILTER: Record<ListFilter, ListFilter> = { all: 'work', work: 'personal', personal: 'all' };
export const FILTER_WORD: Record<ListFilter, string> = { all: 'All', work: 'Work', personal: 'Personal' };
const KEY = 'lt-task-filter';

export function loadFilter(): ListFilter {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'work' || v === 'personal' ? v : 'all';
  } catch {
    return 'all';
  }
}
export function saveFilter(v: ListFilter): void {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* fine: it starts on All */
  }
}

/** By their time first, then the order they were added. */
const byPlan = (a: Task, b: Task) => (a.plan_day ?? '9').localeCompare(b.plan_day ?? '9') || (a.plan_time ?? '9').localeCompare(b.plan_time ?? '9') || byAdded(a, b);

export function useTaskLists(filter: ListFilter) {
  const all = useTasks();
  const steps = useAllSteps();
  const day = useTodayKey();
  const rule = ruleOf(useSettings());
  return useMemo(() => {
    const tasks = all.filter((t) => filter === 'all' || t.list === filter);
    const today = todayTasks(tasks, day);
    const open = tasks.filter((t) => t.status === 'open');
    const done = tasks.filter((t) => t.status === 'done' && !!t.completed_at && dayKey(t.completed_at, rule) === day).sort((a, b) => a.completed_at!.localeCompare(b.completed_at!));
    return {
      day,
      all: tasks,
      steps,
      matters: today.filter((t) => !isQuick(t)),
      quick: today.filter(isQuick),
      week: open.filter((t) => taskView(t, day) === 'week').sort(byPlan),
      someday: open.filter((t) => taskView(t, day) === 'someday').sort(byPlan),
      parked: tasks.filter((t) => t.status === 'parked').sort((a, b) => a.created_at.localeCompare(b.created_at)),
      done: { matters: done.filter((t) => t.quadrant <= 2), quick: done.filter((t) => t.quadrant > 2) },
      inBox: (q: Quadrant) => open.filter((t) => t.quadrant === q).length,
      minutes: (list: readonly Task[]) => list.reduce((n, t) => n + (minutesLeft(t, steps) ?? 0), 0) || null,
    };
  }, [all, steps, day, rule, filter]);
}
export type TaskLists = ReturnType<typeof useTaskLists>;
