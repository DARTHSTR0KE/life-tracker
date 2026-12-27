import { getSettings, today } from '../data/base';
import type { Task } from '../data/db';
import { NOTHING, type Outcome } from '../data/outcome';
import { targetsOn } from '../data/targets';
import { completeTask, reopenTask } from '../data/tasksRepo';
import { habitCompletion, habitsDoneCount, type HabitState } from '../rules/habits';
import { newlyDone } from '../rules/moments';
import { useThemeStore } from '../theme/themeStore';
import { vocabulary } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { offerTreat } from './TreatAsk';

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

/** A task done, from anywhere: its reward, the card that says so, and a way back. */
export async function finishTask(t: Pick<Task, 'id' | 'title'>): Promise<void> {
  const out = await completeTask(t.id);
  const { report, showScene } = useFeedback.getState();
  const undo = () => openAgain(t);
  report(out, { undo });
  if (out !== NOTHING) showScene('task_cleared', { task: t.title, pts: out.pts, xp: out.xp }, undo);
  void offerTreat(t.id);
}
/** Undo, or a tap on the tick of something done today. It has an Undo of its own. */
export async function openAgain(t: Pick<Task, 'id' | 'title'>): Promise<void> {
  useFeedback.getState().report(await reopenTask(t.id), { text: vocabulary[useThemeStore.getState().theme].moments.openAgain, undo: () => finishTask(t) });
}

/** Pages read: their own card, unless that completed the reading for today. */
export async function celebratePages(n: number, before: HabitState | undefined, after: HabitState | undefined, out: Outcome, undo?: () => Promise<unknown>): Promise<void> {
  if (before && after && (await celebrateHabits(before, after, out, undo))) return;
  const readDone = after ? habitCompletion(after, await targetsOn(await today(), await getSettings())).read : false;
  useFeedback.getState().showScene('pages', { n, xp: out.xp, pts: out.pts, readDone: readDone ? 1 : 0 }, undo);
}
