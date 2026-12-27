// What a day asks for: his targets, or half of them after a break (rules/again.ts).
import { smallTargets, startsSmall } from '../rules/again';
import { addDays } from '../rules/day';
import type { HabitTargets } from '../rules/habits';
import type { DayRecord } from '../rules/streak';
import { db } from './db';
import type { Settings } from './settings';

/** What the kept reads are asked with: his numbers, and since when missed days count. */
export type TargetArgs = [steps: number, pages: number, small: string];
export const targetArgs = (s: Choice): TargetArgs => [s.targets.steps, s.targets.pages, s.smallAgain ?? ''];
export const choiceOf = ([steps, pages, small]: TargetArgs): Choice => ({ targets: { steps, pages }, smallAgain: small || null });

type Choice = Pick<Settings, 'targets' | 'smallAgain'>;
export const targetsFrom = (s: Choice, records: readonly DayRecord[], day: string): HabitTargets => (startsSmall(records, day, s.smallAgain) ? smallTargets(s.targets) : s.targets);

/** Far enough back: longer without a done day, and three of them were missed. */
const LOOK_BACK = 60;
export async function targetsOn(day: string, s: Choice): Promise<HabitTargets> {
  if (!s.smallAgain) return s.targets;
  const rows = await db.habit_days.where('day').between(addDays(day, -LOOK_BACK), day).toArray();
  return targetsFrom(s, rows.filter((r) => !r.deleted_at), day);
}
