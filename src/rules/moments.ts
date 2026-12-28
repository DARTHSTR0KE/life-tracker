import { HABITS, habitCompletion, type HabitId, type HabitState, type HabitTargets } from './habits';

/** What Ro has a line for in the card for what just happened (docs/messages.json), and for a new badge. */
export type CharacterMoment = 'habit_done' | 'task_cleared' | 'pages' | 'achievement';

/** The card for what just happened closes itself after this long. */
export const TOAST_MS = 6000;
/** With an Undo on it, a little longer. */
export const UNDO_MS = 10_000;

/** Habits that became done with this change (they fire the celebration sheet). */
export function newlyDone(before: HabitState, after: HabitState, targets: HabitTargets): HabitId[] {
  const a = habitCompletion(before, targets);
  const b = habitCompletion(after, targets);
  return HABITS.filter((h) => b[h] && !a[h]);
}
