import { RULES } from './config';
import type { AwardSlot } from './types';

export const HABITS = ['walk', 'pushups', 'plank', 'read'] as const;
/** How long a page takes him. */
export const PAGE_MIN = 2;
export type HabitId = (typeof HABITS)[number];

export interface HabitState {
  steps: number;
  pushups_done: boolean;
  plank_done: boolean;
  pages_read: number;
}

export interface HabitTargets {
  steps: number;
  pages: number;
  /** While the targets are small (again.ts): extra pages start here, not at the small number. */
  extraFrom?: number;
}

export const HABIT_KINDS = ['habit', 'extra_page', 'full_day'] as const;

export function habitCompletion(s: HabitState, t: HabitTargets): Record<HabitId, boolean> {
  return {
    walk: s.steps >= t.steps,
    pushups: s.pushups_done,
    plank: s.plank_done,
    read: s.pages_read >= t.pages,
  };
}

export function habitsDoneCount(s: HabitState, t: HabitTargets): number {
  return Object.values(habitCompletion(s, t)).filter(Boolean).length;
}

/** Pages above the target that earn the extra reward (capped as a typo guard). */
export function extraPages(pagesRead: number, pagesTarget: number): number {
  return Math.min(Math.max(0, pagesRead - pagesTarget), RULES.extraPage.maxPerDay);
}

/** Every habit award that should exist for this day given its current state. */
export function desiredHabitAwards(s: HabitState, t: HabitTargets, day: string): AwardSlot[] {
  const done = habitCompletion(s, t);
  const out: AwardSlot[] = [];
  for (const h of HABITS) {
    if (done[h]) out.push({ kind: 'habit', refType: 'habit', refId: h, day, ...RULES.habits[h] });
  }
  const extra = extraPages(s.pages_read, t.extraFrom ?? t.pages);
  for (let i = 1; i <= extra; i++) {
    out.push({ kind: 'extra_page', refType: 'habit', refId: `p${i}`, day, xp: RULES.extraPage.xp, pts: RULES.extraPage.pts });
  }
  if (HABITS.every((h) => done[h])) {
    out.push({ kind: 'full_day', refType: 'day', refId: 'full', day, ...RULES.fullDay });
  }
  return out;
}
