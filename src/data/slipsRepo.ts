// Writes down when a task slips (rules/slips.ts). Called inside the move's own transaction, so the
// two never part. Nothing here touches points, XP or streaks.
import { biggest, mayAsk, nthSlip, slipOf, type SlipEasier, type SlipReason, type WhyNote } from '../rules/slips';
import { taskDay } from '../rules/tasks';
import { newRow, now, today, touched } from './base';
import { db, type Slip, type Task } from './db';
import { factOf, setFact } from './factsRepo';
import { ids } from './sync/ids';

type Undo = () => Promise<void>;
const nothing: Undo = async () => {};

async function write(t: Task, day: string, moved_to: string | null): Promise<Undo> {
  const id = ids.slip(t.id, day);
  const was = await db.slips.get(id);
  if (was && !was.deleted_at) {
    await db.slips.update(id, touched({ moved_to }));
    return async () => void (await db.slips.update(id, touched({ moved_to: was.moved_to })));
  }
  const at: Omit<Slip, keyof ReturnType<typeof newRow>> = {
    task_id: t.id,
    day,
    reason: null,
    easier: null,
    nth: nthSlip(await db.slips.where('task_id').equals(t.id).toArray(), day),
    title: t.title,
    list: t.list,
    est_min: t.estimate_min,
    had_steps: (await db.task_steps.where('task_id').equals(t.id).filter((s) => !s.deleted_at).count()) > 0,
    plan_time: t.plan_time,
    moved_to,
  };
  if (was) await db.slips.update(id, touched({ ...at, deleted_at: null }));
  else await db.slips.add({ ...newRow(), id, ...at });
  return () => drop(id);
}

async function drop(id: string): Promise<void> {
  const row = await db.slips.get(id);
  if (row && !row.deleted_at) await db.slips.update(id, touched({ deleted_at: now().toISOString() }));
}

/** After a move: writes the slip, if it is one. Returns what takes it back with the move. */
export async function noteMove(before: Task, after: Task): Promise<Undo> {
  const day = await today();
  const slip = slipOf(before, after, day);
  if (slip) return write(before, slip.day, slip.moved_to);
  // Back on today: it did not slip after all.
  const id = ids.slip(after.id, day);
  const was = await db.slips.get(id);
  if (!was || was.deleted_at || taskDay(after) !== day) return nothing;
  await drop(id);
  return async () => void (await db.slips.update(id, touched({ deleted_at: null })));
}

/** Done on the day it was meant for after all. */
export const noteDone = async (taskId: string, day?: string): Promise<void> => drop(ids.slip(taskId, day ?? (await today())));

/** Goodnight: what is still open slipped from its day. One that was written down already stays as it is. */
export async function closeDay(evening: string): Promise<void> {
  await db.transaction('rw', [db.slips, db.tasks, db.task_steps], async () => {
    for (const t of await db.tasks.toArray()) {
      const day = taskDay(t);
      if (!day || day > evening) continue;
      const was = await db.slips.get(ids.slip(t.id, day));
      if (!was || was.deleted_at) await write(t, day, null);
    }
  });
}

/** The slip a move has just made, if there is still something to ask about it. */
export async function slipSince(taskId: string, since: string): Promise<Slip | null> {
  const rows = await db.slips.where('task_id').equals(taskId).filter((s) => !s.deleted_at && !s.reason && s.updated_at >= since).toArray();
  return rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at) || b.day.localeCompare(a.day))[0] ?? null;
}

export async function answerSlip(id: string, answer: { reason: SlipReason } | { easier: SlipEasier }): Promise<void> {
  await db.slips.update(id, touched(answer));
}

/** Whether he may be asked now: one question an evening, none after "Skip" (rules/slips.ts). */
export const mayAskWhy = async (day: string, evening: boolean): Promise<boolean> => mayAsk(await factOf(day, 'why'), evening);
export const noteWhy = (day: string, note: Exclude<WhyNote, null>): Promise<void> => setFact(day, 'why', note);

/** Closing the day: the biggest of what slipped tonight, written since `since`. */
export async function eveningSlip(evening: string, since: string): Promise<Slip | null> {
  return biggest(await db.slips.where('day').equals(evening).filter((s) => s.updated_at >= since).toArray());
}
