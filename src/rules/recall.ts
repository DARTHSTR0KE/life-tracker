// What the mentor remembers of last time (docs/FEATURE-ROUND-4.md § 11): at most once a day, only when
// a task begins or in the morning, and only what is still true.
import type { Recall } from '../content/lines';
import { addDays } from './day';
import type { SlipReason } from './slips';

export const RECALL_DAYS = 7;
const OF: Partial<Record<SlipReason, Recall>> = { too_big: 'too_big', no_mood: 'boring', came_up: 'came_up', longer: 'longer' };

interface Slipped { task_id: string; day: string; reason: SlipReason | null; had_steps: boolean; deleted_at?: string | null }

/** `steps`: how many steps it has now. Cut into pieces since, it isn't too big any more. */
export function recallOf(slips: readonly Slipped[], task: { id: string; steps: number }, today: string): { why: Recall; day: string } | null {
  const last = slips.filter((s) => s.task_id === task.id && !s.deleted_at && s.day < today).sort((a, b) => b.day.localeCompare(a.day))[0];
  const why = last?.reason && OF[last.reason];
  if (!why || last.day < addDays(today, -RECALL_DAYS)) return null;
  return why === 'too_big' && !last.had_steps && task.steps > 0 ? null : { why, day: last.day };
}
