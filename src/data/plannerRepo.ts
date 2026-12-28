// What he changed on his day (docs/FEATURE-ROUND-4.md § 1, § 2), however much it was, with one Undo.
import { addDays } from '../rules/day';
import { lunchFact } from '../rules/lunch';
import { shareOut, type DayChanges } from '../rules/planner';
import { orderedSteps } from '../rules/steps';
import { touched } from './base';
import { db, type Task } from './db';
import { dropFact, factOf, setFact } from './factsRepo';
import { noteMove } from './slipsRepo';
import { dueAlong, TASK_TABLES, unpinIf } from './tasksRepo';

type Undo = () => Promise<void>;
const all = (undos: readonly Undo[]): Undo => async () => {
  for (const u of [...undos].reverse()) await u();
};

/** Another length: a task whose steps say how long they take gives it to them. */
async function setLength(t: Task, min: number): Promise<Undo> {
  const steps = orderedSteps(await db.task_steps.where('task_id').equals(t.id).toArray(), t.id).filter((s) => !s.done);
  if (!steps.length || !steps.every((s) => s.est_min)) return async () => {};
  const mins = shareOut(steps.map((s) => s.est_min!), min);
  for (const [i, s] of steps.entries()) await db.task_steps.update(s.id, touched({ est_min: mins[i] }));
  return async () => {
    for (const s of steps) await db.task_steps.update(s.id, touched({ est_min: s.est_min }));
  };
}

export async function savePlan(c: DayChanges, day: string): Promise<Undo> {
  return db.transaction('rw', [...TASK_TABLES, db.day_facts], async () => {
    const undos: Undo[] = [];
    for (const { id, ...change } of c.tasks) {
      const t = await db.tasks.get(id);
      if (!t) continue;
      const moves = change.plan_day !== undefined;
      const patch: Partial<Task> = { ...change, ...(moves ? { status: 'open' as const, ...dueAlong(t, day, change.plan_day!) } : {}) };
      if (change.estimate_min !== undefined) undos.push(await setLength(t, change.estimate_min));
      await db.tasks.update(id, touched(patch));
      const { title, estimate_min, plan_day, plan_time, due_date, status } = t;
      undos.push(async () => void (await db.tasks.update(id, touched({ title, estimate_min, plan_day, plan_time, due_date, status }))));
      if (moves) undos.push(await noteMove(t, { ...t, ...patch }));
    }
    if (c.lunch !== undefined) {
      const was = await factOf(day, 'lunch');
      await setFact(day, 'lunch', lunchFact(c.lunch));
      undos.push(() => (was === null ? dropFact(day, 'lunch') : setFact(day, 'lunch', was)));
    }
    return all(undos);
  });
}

/** "Move 2 to tomorrow". Nothing is asked about it. */
export async function toTomorrow(ids: readonly string[], day: string): Promise<Undo> {
  const tomorrow = addDays(day, 1);
  const undo = await savePlan({ tasks: ids.map((id) => ({ id, plan_day: tomorrow, plan_time: null })) }, day);
  for (const id of ids) await unpinIf(id);
  return undo;
}
