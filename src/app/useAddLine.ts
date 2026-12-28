// One line everywhere: what he typed becomes a task (rules/addLine.ts), and what the app says to it.
import { useMemo } from 'react';
import type { Task } from '../data/db';
import { useSettings } from '../data/hooks';
import { now, today } from '../data/base';
import { clockOf, ruleOf, workOf } from '../data/settings';
import { addTask, deleteTask, takeUp } from '../data/tasksRepo';
import { addRow, type AddTo } from '../rules/addLine';
import { cleanCapture, listNow } from '../rules/capture';
import { parseQuickAdd, type QuickAdd } from '../rules/quickAdd';
import { taskView } from '../rules/route';
import { lastList } from './tasks/lastList';
import { dueLabel } from './taskLabels';
import { time12 } from '../rules/clock12';

export interface Added {
  say: string;
  undo: () => Promise<void>;
}

/** `list`: the last one he picked, or by his work hours (the pop-up asks for nothing). */
export function useAddLine(list: 'last' | 'hours' = 'last') {
  const settings = useSettings();
  return useMemo(() => {
    const rule = ruleOf(settings);
    const clock = clockOf(settings);
    const read = (text: string): QuickAdd => parseQuickAdd(text, now(), rule);
    return {
      read,
      /** Under "Take it up now". */
      says: (q: QuickAdd): string => `${q.minutes ?? clock} min on the clock. What is on now waits for you.`,
      /** Saves it and says where it went, with Undo; null: there was nothing to save. */
      add: async (text: string, to: AddTo): Promise<Added | null> => {
        const q = read(text);
        const title = cleanCapture(q.title);
        if (!title) return null;
        const day = await today();
        const row = addRow(q, to, day);
        const t: Task = await addTask({ title, list: list === 'hours' ? listNow(now(), workOf(settings)) : lastList(), estimate_min: q.minutes, steps: [], ...row });
        if (to === 'now') {
          const back = await takeUp(t, clock);
          return { say: 'It is on now', undo: async () => (await back(), await deleteTask(t.id)) };
        }
        return { say: addedTo(row, day), undo: () => deleteTask(t.id) };
      },
    };
  }, [settings, list]);
}
/** "Added to later today", "Added for tomorrow, 7:00 am". */
export function addedTo(row: ReturnType<typeof addRow>, today: string): string {
  if (row.plan_time) return `Added for ${row.plan_day === today ? 'today' : dueLabel(row.plan_day!, today).replace('Tomorrow', 'tomorrow')}, ${time12(row.plan_time)}`;
  if (row.plan_day && row.plan_day > today) return `Added for ${dueLabel(row.plan_day, today).replace('Tomorrow', 'tomorrow')}`;
  const view = taskView({ quadrant: row.quadrant, status: 'open', due_date: row.due_date, plan_day: row.plan_day }, today);
  return `Added to ${view === 'today' ? 'later today' : view === 'week' ? 'this week' : 'Someday'}`;
}
