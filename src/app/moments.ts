import { getSettings, today } from '../data/base';
import { db } from '../data/db';
import { targetsOn } from '../data/targets';
import type { Outcome } from '../data/outcome';
import { habitCompletion, habitsDoneCount, type HabitState } from '../rules/habits';
import { newlyDone } from '../rules/moments';
import { formatDuration, todayNow } from '../rules/panel';
import { isLeftover } from '../rules/tasks';
import { taskMinutes } from '../rules/time';
import { useFeedback } from './feedback';

/**
 * Glue between actions and the character moments (Phase 4c). Each helper looks at what just
 * happened and, if it deserves one, shows the moment. Habit and page moments carry the same
 * Undo as the reward toast.
 */

/** Habit done → celebration sheet (cheer, confetti, 3 s, Undo). Returns true if it fired. */
export async function celebrateHabits(before: HabitState, after: HabitState, out: Outcome, undo?: () => Promise<unknown>): Promise<boolean> {
  const targets = await targetsOn(await today(), await getSettings());
  const fresh = newlyDone(before, after, targets);
  if (!fresh.length) return false;
  useFeedback.getState().showScene(
    'habit_done',
    { habit: fresh[fresh.length - 1], count: habitsDoneCount(after, targets), xp: out.xp, pts: out.pts },
    undo,
  );
  return true;
}

/** Task completed → slide-up card with the time spent and what's next. */
export async function celebrateTask(taskId: string, title: string, out: Outcome): Promise<void> {
  const day = await today();
  const [sessions, tasks, steps, settings] = await Promise.all([
    db.focus_sessions.filter((f) => !f.deleted_at).toArray(),
    db.tasks.filter((t) => !t.deleted_at).toArray(),
    db.task_steps.filter((s) => !s.deleted_at).toArray(),
    getSettings(),
  ]);
  const min = taskMinutes(sessions, taskId, Date.now());
  const next = todayNow(tasks.filter((t) => !isLeftover(t, day)), steps, settings.nowPin);
  useFeedback.getState().showScene('task_cleared', {
    task: title,
    t: min > 0 ? formatDuration(min) : '',
    pts: out.pts,
    xp: out.xp,
    next: next && next.task.id !== taskId ? next.task.title : '',
  });
}

/** Pages logged → companion with a book, a line and the XP badge (unless the read habit just completed). */
export async function celebratePages(n: number, before: HabitState | undefined, after: HabitState | undefined, out: Outcome, undo?: () => Promise<unknown>): Promise<void> {
  if (before && after && (await celebrateHabits(before, after, out, undo))) return;
  const readDone = after ? habitCompletion(after, await targetsOn(await today(), await getSettings())).read : false;
  useFeedback.getState().showScene('pages', { n, xp: out.xp, pts: out.pts, readDone: readDone ? 1 : 0 }, undo);
}
