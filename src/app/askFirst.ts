import { said } from '../content/mentor';
import { addNote, addTask, BoxFullError } from '../data/tasksRepo';
import { MENTOR } from '../rules/mentor';
import type { TaskList } from '../rules/tasks';

/** "Ask Meera about the deck": two minutes on the list, on the day of the task itself. */
export async function askFirst(t: { title: string; list: TaskList; day: string | null }, who: string): Promise<void> {
  const title = `Ask ${who.trim()} about ${said(t.title).slice(1, -1)}`;
  for (const quadrant of [3, 1, 2] as const) {
    try {
      await addTask({ title, list: t.list, quadrant, estimate_min: MENTOR.quick, due_date: null, steps: [], plan_day: t.day });
      return;
    } catch (e) {
      if (!(e instanceof BoxFullError)) throw e;
    }
  }
  await addNote(title);
}
