import type { Quadrant } from '../rules/config';
import { dayKey } from '../rules/day';
import { baseRefId, grantOnce, reconcileAwards } from '../rules/ledger';
import { xpMultiplier } from '../rules/levels';
import { orderedSteps, sortOrdersFor, type StepLike } from '../rules/steps';
import { captureTarget, cleanCapture, type CaptureChoice, type CaptureResult } from '../rules/capture';
import { stoppedMinutes } from '../rules/time';
import { canAddToBox, deskClearAward, stepAward, taskAward, type TaskLike, type TaskList } from '../rules/tasks';
import { checkAchievements } from './achievementsRepo';
import { appendLedger, getInventory, getSettings, newRow, now, today, touched, updateSettings } from './base';
import { db, type Task } from './db';
import { NOTHING, type Outcome } from './outcome';

const TABLES = [db.tasks, db.task_steps, db.ledger, db.inventory, db.achievements, db.habit_days, db.profiles, db.books, db.games, db.game_sessions, db.focus_sessions, db.brain_dump];

export class BoxFullError extends Error {
  constructor(
    public list: TaskList,
    public quadrant: Quadrant,
  ) {
    super('box full');
  }
}

async function asLike(): Promise<TaskLike[]> {
  const { rolloverMin } = await getSettings();
  const tasks = await db.tasks.toArray();
  return tasks.map((t) => ({ ...t, completed_day: t.completed_at ? dayKey(t.completed_at, rolloverMin) : null }));
}

export async function boxHasRoom(list: TaskList, quadrant: Quadrant, ignoreId?: string): Promise<boolean> {
  return canAddToBox(await asLike(), list, quadrant, ignoreId);
}

export interface NewStep {
  title: string;
  est_min?: number | null;
}

export interface NewTask {
  title: string;
  list: TaskList;
  quadrant: Quadrant;
  estimate_min: number | null;
  due_date: string | null;
  /** Steps typed by hand, in order. A plain string is a step without a time. */
  steps: readonly (string | NewStep)[];
  fromNoteId?: string;
}

export async function addTask(input: NewTask): Promise<Task> {
  return db.transaction('rw', TABLES, async () => {
    if (!(await boxHasRoom(input.list, input.quadrant))) throw new BoxFullError(input.list, input.quadrant);
    const task: Task = {
      ...newRow(),
      list: input.list,
      quadrant: input.quadrant,
      title: input.title.trim(),
      estimate_min: input.estimate_min,
      due_date: input.due_date,
      status: 'open',
      sort_order: Date.now(),
      completed_at: null,
      actual_min: null,
    };
    await db.tasks.add(task);
    const steps = input.steps
      .map((s) => (typeof s === 'string' ? { title: s, est_min: null } : s))
      .map((s) => ({ title: s.title.trim(), est_min: s.est_min ?? null }))
      .filter((s) => s.title);
    await db.task_steps.bulkAdd(steps.map((st, i) => ({ ...newRow(), task_id: task.id, title: st.title, est_min: st.est_min, done: false, sort_order: i })));
    if (input.fromNoteId) await db.brain_dump.update(input.fromNoteId, touched({ sorted_at: now().toISOString() }));
    return task;
  });
}

export async function updateTask(id: string, patch: Partial<Pick<Task, 'title' | 'estimate_min' | 'due_date' | 'list'>>): Promise<void> {
  await db.tasks.update(id, touched(patch));
}

export async function moveTask(id: string, quadrant: Quadrant): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return;
    if (t.status === 'open' && !(await boxHasRoom(t.list, quadrant, id))) throw new BoxFullError(t.list, quadrant);
    await db.tasks.update(id, touched({ quadrant }));
  });
}

/**
 * Pin a task as NOW on the panel and on Today (null: back to the usual order). Stays until the
 * task is done, parked or deleted, or another one is picked; syncs with the profile.
 */
export async function pinNow(taskId: string | null): Promise<void> {
  await updateSettings({ nowPin: taskId ? { taskId, at: now().toISOString() } : null });
}

/** The pinned task left the board: drop the pin so NOW falls back to the usual order. */
async function unpinIf(id: string): Promise<void> {
  if ((await getSettings()).nowPin?.taskId === id) await pinNow(null);
}

export async function parkTask(id: string): Promise<void> {
  await db.tasks.update(id, touched({ status: 'parked' as const }));
  await unpinIf(id);
}

export async function unparkTask(id: string): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return;
    if (!(await boxHasRoom(t.list, t.quadrant))) throw new BoxFullError(t.list, t.quadrant);
    await db.tasks.update(id, touched({ status: 'open' as const }));
  });
}

export async function deleteTask(id: string): Promise<void> {
  await db.tasks.update(id, touched({ deleted_at: now().toISOString() }));
  await unpinIf(id);
}

/** Mark done: box points, then clean desk / clear home if the list is now clear for today. */
export async function completeTask(id: string): Promise<Outcome> {
  return db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t || t.status === 'done') return NOTHING;
    const day = await today();
    const ts = now().toISOString();
    await db.tasks.update(id, touched({ status: 'done' as const, completed_at: ts }));
    await unpinIf(id);
    const inv = await getInventory();
    const mult = xpMultiplier(now(), inv.double_xp_until);
    const existing = await db.ledger.where('day').equals(day).toArray();
    const drafts = [grantOnce(taskAward(t, day), existing, ts, mult)];
    const clear = deskClearAward(await asLike(), t.list, day);
    if (clear) drafts.push(grantOnce(clear, existing, ts, mult));
    const delta = await appendLedger(drafts);
    const ach = await checkAchievements();
    return { xp: delta.xp, pts: delta.pts + ach.pts, unlocked: ach.unlocked, moment: 'win' };
  });
}

async function liveSteps(taskId: string) {
  return orderedSteps((await db.task_steps.where('task_id').equals(taskId).toArray()) as StepLike[], taskId);
}

/** Add a step at the end of the task's list. Blank titles are ignored. */
export async function addStep(taskId: string, title: string, est_min: number | null = null): Promise<void> {
  const t = title.trim();
  if (!t) return;
  const last = (await liveSteps(taskId)).pop();
  await db.task_steps.add({ ...newRow(), task_id: taskId, title: t, est_min, done: false, sort_order: last ? last.sort_order + 1 : 0 });
}

/** Edit a step's text or time. An empty title removes the step. */
export async function updateStep(stepId: string, patch: { title?: string; est_min?: number | null }): Promise<void> {
  if (patch.title !== undefined && !patch.title.trim()) return deleteStep(stepId);
  await db.task_steps.update(stepId, touched({ ...patch, ...(patch.title !== undefined ? { title: patch.title.trim() } : {}) }));
}

/** Save a new order (drag or up/down): ids in their new order. */
export async function reorderSteps(taskId: string, orderedIds: readonly string[]): Promise<void> {
  await db.transaction('rw', db.task_steps, async () => {
    const orders = sortOrdersFor(orderedIds);
    for (const st of await liveSteps(taskId)) {
      const next = orders.get(st.id);
      if (next !== undefined && next !== st.sort_order) await db.task_steps.update(st.id, touched({ sort_order: next }));
    }
  });
}

export async function deleteStep(stepId: string): Promise<void> {
  await db.task_steps.update(stepId, touched({ deleted_at: now().toISOString() }));
}

/** Ticking a step gives +5 XP; unticking reverses it. */
export async function toggleStep(stepId: string): Promise<Outcome> {
  return db.transaction('rw', TABLES, async () => {
    const step = await db.task_steps.get(stepId);
    if (!step) return NOTHING;
    const done = !step.done;
    await db.task_steps.update(stepId, touched({ done }));
    const ts = now().toISOString();
    const rows = (await db.ledger.where('kind').anyOf('step', 'step:undo').toArray()).filter((r) => baseRefId(r.ref_id) === stepId);
    let drafts;
    if (done) {
      const inv = await getInventory();
      drafts = [grantOnce(stepAward(stepId, await today()), rows, ts, xpMultiplier(now(), inv.double_xp_until))];
    } else {
      const lastDay = rows.map((r) => r.day).sort().pop();
      drafts = lastDay ? reconcileAwards({ desired: [], existing: rows, managedKinds: ['step'], day: lastDay, ts }) : [];
    }
    const delta = await appendLedger(drafts);
    return { ...NOTHING, xp: delta.xp, moment: done ? 'win' : null };
  });
}

/**
 * Focus timer sessions: every start, +10 min and stop is recorded, and they make up the time
 * tracked per task (rules/time.ts). Starting a new one stops any that is still running.
 */
export async function startFocus(taskId: string | null, plannedMin: number): Promise<string> {
  const open = await db.focus_sessions.filter((f) => f.actual_min === null && !f.deleted_at).toArray();
  for (const f of open) await finishFocus(f.id, false);
  const row = { ...newRow(), task_id: taskId, started_at: now().toISOString(), planned_min: plannedMin, actual_min: null, completed: false };
  await db.focus_sessions.add(row);
  return row.id;
}

export async function finishFocus(sessionId: string, completed: boolean): Promise<void> {
  await db.transaction('rw', [db.focus_sessions, db.tasks], async () => {
    const f = await db.focus_sessions.get(sessionId);
    if (!f || f.actual_min !== null) return;
    const actual = stoppedMinutes(f, now());
    await db.focus_sessions.update(sessionId, touched({ actual_min: actual, completed }));
    if (f.task_id) {
      const t = await db.tasks.get(f.task_id);
      if (t) await db.tasks.update(t.id, touched({ actual_min: (t.actual_min ?? 0) + actual }));
    }
  });
}

/** Snooze: +10 minutes on the running session. */
export async function extendFocus(sessionId: string, minutes = 10): Promise<void> {
  const f = await db.focus_sessions.get(sessionId);
  if (f) await db.focus_sessions.update(sessionId, touched({ planned_min: f.planned_min + minutes }));
}

export async function addNote(text: string): Promise<void> {
  const t = text.trim();
  if (t) await db.brain_dump.add({ ...newRow(), text: t, sorted_at: null });
}

export async function deleteNote(id: string): Promise<void> {
  await db.brain_dump.update(id, touched({ deleted_at: now().toISOString() }));
}

/**
 * Save a line typed into the brain dump (panel, phone) or Quick note as a task, after the box
 * picker. `picked.quadrant` null = skipped: Park it. If the box you picked is full nothing is
 * saved (`full`, pick another); if Park it is full on a skip, the line is kept as a brain-dump
 * note instead, so nothing typed is lost.
 */
export async function captureTask(
  text: string,
  picked: { quadrant: Quadrant | null; list: TaskList | null },
  defaults: CaptureChoice,
): Promise<CaptureResult | null> {
  const title = cleanCapture(text);
  if (!title) return null;
  const like = await asLike();
  const target = captureTarget(picked, defaults, (list, q) => canAddToBox(like, list, q));
  if (target.kind === 'task') await addTask({ title, list: target.list, quadrant: target.quadrant, estimate_min: null, due_date: null, steps: [] });
  else if (target.kind === 'note') await addNote(title);
  return target;
}
