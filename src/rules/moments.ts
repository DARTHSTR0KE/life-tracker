import { addDays } from './day';
import { HABITS, habitCompletion, type HabitId, type HabitState, type HabitTargets } from './habits';
import { isQuietHours } from './panel';
import type { DayStatus } from './streak';

/**
 * Ro's moments: which one fires, which lines it speaks and how long it stays.
 * Every moment can be skipped with a tap; none of them ever blames.
 */
export type CharacterMoment = 'greeting' | 'habit_done' | 'task_cleared' | 'break' | 'pages' | 'achievement' | 'quiet' | 'welcome_back';

/** Which group of lines in docs/messages.json each moment speaks from. */
export const MOMENT_LINES: Record<CharacterMoment, string> = {
  greeting: 'morning',
  habit_done: 'habit_done',
  task_cleared: 'task_cleared',
  break: 'break',
  pages: 'pages',
  achievement: 'achievement',
  quiet: 'quiet',
  welcome_back: 'welcome_back',
};

/** The card for what just happened closes itself after this long. */
export const TOAST_MS = 6000;

export interface OpeningInput {
  /** App day of the last open (null on a first install). */
  lastOpenDay: string | null;
  today: string;
  now: Date | number | string;
  quiet: { start: string; end: string };
  /** How yesterday closed, if it has closed. */
  yesterday: DayStatus | null;
}

/**
 * The moment to show when Today opens:
 * quiet hours → the sleeping companion (every open, it's a state);
 * first open of the day after a missed day → welcome back;
 * first open of the day → morning greeting; otherwise nothing.
 */
export function openingMoment(i: OpeningInput): 'quiet' | 'welcome_back' | 'greeting' | null {
  if (isQuietHours(i.now, i.quiet)) return 'quiet';
  if (i.lastOpenDay === i.today) return null;
  if (i.lastOpenDay !== null && i.yesterday === 'missed') return 'welcome_back';
  return 'greeting';
}

/** Yesterday's app day. */
export function yesterdayOf(today: string): string {
  return addDays(today, -1);
}

/** Habits that became done with this change (they fire the celebration sheet). */
export function newlyDone(before: HabitState, after: HabitState, targets: HabitTargets): HabitId[] {
  const a = habitCompletion(before, targets);
  const b = habitCompletion(after, targets);
  return HABITS.filter((h) => b[h] && !a[h]);
}
