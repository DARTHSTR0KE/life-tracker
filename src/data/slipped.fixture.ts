// For tests: a task that slipped once before. The question comes from the second time on.
import { newRow } from './base';
import { db, type Task } from './db';

export const slippedOnce = async (t: Task, day: string): Promise<void> =>
  void (await db.slips.add({ ...newRow(), task_id: t.id, day, reason: null, easier: null, nth: 1, title: t.title, list: t.list, est_min: t.estimate_min, had_steps: false, plan_time: null, moved_to: null }));
