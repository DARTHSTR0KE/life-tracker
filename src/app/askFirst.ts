import { said } from '../content/mentor';
import { addTask } from '../data/tasksRepo';
import { MENTOR } from '../rules/mentor';
import type { TaskList } from '../rules/tasks';

/** "Ask Meera about the deck": two minutes on the list, on the day of the task itself. */
export async function askFirst(t: { title: string; list: TaskList; day: string | null }, who: string): Promise<void> {
  const title = `Ask ${who.trim()} about ${said(t.title).slice(1, -1)}`;
  await addTask({ title, list: t.list, quadrant: 3, estimate_min: MENTOR.quick, due_date: null, steps: [], plan_day: t.day });
}
