import type { Quadrant } from '../rules/config';
import { followEvent, type CalEvent } from '../rules/calendar';
import { addDays, dayKey } from '../rules/day';
import { baseRefId, grantOnce, reconcileAwards } from '../rules/ledger';
import { orderedSteps, sortOrdersFor, type StepLike } from '../rules/steps';
import { endedMsLeft } from '../rules/panel';
import { stoppedMinutes } from '../rules/time';
import { deskClearAward, isLeftover, leftovers, stepAward, taskAward, type TaskLike, type TaskList } from '../rules/tasks';
import { checkAchievements } from './achievementsRepo';
import { appendLedger, getSettings, newRow, now, today, touched, updateSettings } from './base';
import { endClock, takeTurn } from './clocksRepo';
import { db, type Task } from './db';
import { NOTHING, type Outcome } from './outcome';
import { hiddenName } from './onlyMine';
import { plainTitle } from '../rules/onlyMine';
import { noteDone, noteMove } from './slipsRepo';
import { ruleOf, type Settings } from './settings';

export const TASK_TABLES = [db.tasks, db.task_steps, db.ledger, db.inventory, db.achievements, db.habit_days, db.profiles, db.books, db.games, db.game_sessions, db.focus_sessions, db.brain_dump, db.slips];

async function asLike(): Promise<TaskLike[]> {
  const rule = ruleOf(await getSettings());
  const tasks = await db.tasks.toArray();
  return tasks.map((t) => ({ ...t, completed_day: t.completed_at ? dayKey(t.completed_at, rule) : null }));
}

/** Moved to Today without a day of its own: it is for today, not from the day it was once added. */
const forToday = (t: Task, day: string): Partial<Task> => (isLeftover(t, day) ? { plan_day: day, plan_time: null } : {});

/**
 * The sheet used to write the same day in both fields, so then the "done by" day goes along when the
 * day does. A date you set apart from the day stays.
 */
export const dueAlong = (t: Task, day: string, to: string | null): Partial<Task> => (t.due_date && t.due_date <= day && (!t.plan_day || t.plan_day === t.due_date) ? { due_date: to } : {});

export interface NewStep {
  title: string;
  est_min?: number | null;
}

export interface NewTask {
  remind_again?: boolean;
  /** What it is called where it was made (the watch). */
  id?: string;
  title: string;
  list: TaskList;
  quadrant: Quadrant;
  estimate_min: number | null;
  due_date: string | null;
  /** Steps typed by hand, in order. A plain string is a step without a time. */
  steps: readonly (string | NewStep)[];
  fromNoteId?: string;
  /** The day and time on the route (Plan the day, Quick add), if known. */
  plan_day?: string | null;
  plan_time?: string | null;
  /** The calendar event it is made from. */
  event?: { link: string; at: string } | null;
}

export async function addTask(input: NewTask): Promise<Task> {
  // A note he sorts while only his own things show keeps its words.
  const [note, name] = [input.fromNoteId && (await db.brain_dump.get(input.fromNoteId)), await hiddenName()];
  const title = note && name !== null && input.title.trim() === plainTitle(note.text, name, { none: 'A note' }) ? note.text : input.title;
  return db.transaction('rw', TASK_TABLES, async () => {
    const task: Task = {
      ...newRow(),
      ...(input.id ? { id: input.id } : {}),
      list: input.list,
      quadrant: input.quadrant,
      title: title.trim(),
      estimate_min: input.estimate_min,
      due_date: input.due_date,
      status: 'open',
      sort_order: Date.now(),
      completed_at: null,
      actual_min: null,
      plan_day: input.plan_day ?? null,
      plan_time: input.plan_time ?? null,
      calendar_event: input.event?.link ?? null,
      calendar_event_at: input.event?.at ?? null,
      wait: null,
      wait_who: null,
      enough: null,
      hold_at: null,
      hold_line: null,
      remind_again: input.remind_again ?? false,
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

export async function updateTask(id: string, patch: Partial<Pick<Task, 'title' | 'estimate_min' | 'due_date' | 'list' | 'plan_day' | 'plan_time' | 'remind_again'>>): Promise<void> {
  await db.transaction('rw', TASK_TABLES, async () => {
    const t = await db.tasks.get(id);
    await db.tasks.update(id, touched(patch));
    // Another "done by" day moves it when that was its day.
    if (t && !t.plan_day && t.due_date) await noteMove(t, { ...t, ...patch });
  });
}

export async function moveTask(id: string, quadrant: Quadrant): Promise<void> {
  await db.transaction('rw', TASK_TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return;
    const day = await today();
    // One from before stays one until you give it a day.
    await db.tasks.update(id, touched({ quadrant, ...(isLeftover(t, day) ? {} : forToday({ ...t, quadrant }, day)) }));
  });
}

/** `today` and `tomorrow` keep the box and only give a day. */
export type Place = 'matters' | 'quick' | 'week' | 'someday' | 'today' | 'tomorrow';
export type BoxPlace = Exclude<Place, 'today' | 'tomorrow'>;
const BOX_OF = { matters: 1, quick: 3, week: 2, someday: 4 } as const satisfies Record<BoxPlace, Quadrant>;

/**
 * Move a task by when it is for (the Tasks tab, the laptop's columns and keys, Goodnight). The box
 * gives the points. Returns a function that puts everything back.
 */
export async function placeTask(id: string, place: Place): Promise<() => Promise<void>> {
  return db.transaction('rw', TASK_TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return async () => {};
    const day = await today();
    const dueNow = !!t.due_date && t.due_date <= day;
    let patch: Partial<Task>;
    if (place === 'today' || place === 'tomorrow') {
      const to = place === 'today' ? day : addDays(day, 1);
      patch = { plan_day: to, plan_time: null, ...dueAlong(t, day, to) };
    } else {
      const quadrant = BOX_OF[place];
      const now = place === 'matters' || place === 'quick';
      patch = {
        quadrant,
        status: 'open',
        ...(now ? (t.plan_day && t.plan_day > day ? { plan_day: day, plan_time: null } : forToday({ ...t, quadrant, status: 'open' }, day)) : { plan_day: null, plan_time: null, ...(dueNow ? { due_date: null } : {}) }),
      };
    }
    await db.tasks.update(id, touched(patch));
    const unslip = await noteMove(t, { ...t, ...patch });
    if (place === 'week' || place === 'someday' || place === 'tomorrow') await unpinIf(id);
    const { quadrant, status, plan_day, plan_time, due_date } = t;
    return async () => {
      await db.tasks.update(id, touched({ quadrant, status, plan_day, plan_time, due_date }));
      await unslip();
    };
  });
}

/** Pick it up on this day (at this time). Returns Undo. */
export async function planTask(id: string, plan_day: string | null, plan_time: string | null, counts = true): Promise<() => Promise<void>> {
  return db.transaction('rw', TASK_TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return async () => {};
    const day = await today();
    const patch = { plan_day, plan_time: plan_day ? plan_time : null, ...dueAlong(t, day, plan_day) };
    await db.tasks.update(id, touched(patch));
    const unslip = counts ? await noteMove(t, { ...t, ...patch }) : async () => {};
    return async () => {
      await db.tasks.update(id, touched({ plan_day: t.plan_day, plan_time: t.plan_time, due_date: t.due_date }));
      await unslip();
    };
  });
}

/** Calendar events moved: their open tasks go along, unless he gave them a time of his own. */
export async function followEvents(events: readonly CalEvent[]): Promise<void> {
  for (const t of await db.tasks.filter((x) => !!x.calendar_event).toArray()) {
    const patch = followEvent(t, events);
    if (patch) await db.tasks.update(t.id, touched(patch));
  }
}

/** What happened to all of them, with one Undo. */
export interface MovedAll {
  moved: number;
  undo: () => Promise<void>;
}
async function moveAll(place: 'today' | 'someday'): Promise<MovedAll> {
  const undos: (() => Promise<void>)[] = [];
  for (const t of leftovers(await db.tasks.toArray(), await today())) undos.push(await placeTask(t.id, place));
  return {
    moved: undos.length,
    undo: async () => {
      for (const u of undos) await u();
    },
  };
}
/** "Bring all to today". */
export const allToToday = () => moveAll('today');
/** "Move all to Someday". */
export const allToSomeday = () => moveAll('someday');

/**
 * Pin a task as NOW on the panel and on Today (null: back to the usual order). Stays until the
 * task is done, parked or deleted, or another one is picked; syncs with the profile.
 */
export async function pinNow(taskId: string | null): Promise<void> {
  await updateSettings({ nowPin: taskId ? { taskId, at: now().toISOString() } : null });
}

/** The pinned task left the board: drop the pin so NOW falls back to the usual order. */
export async function unpinIf(id: string): Promise<void> {
  if ((await getSettings()).nowPin?.taskId === id) await pinNow(null);
  await stopWaiting(id);
}

export async function parkTask(id: string): Promise<void> {
  await db.transaction('rw', TASK_TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return;
    await db.tasks.update(id, touched({ status: 'parked' as const }));
    await noteMove(t, { ...t, status: 'parked' });
    await unpinIf(id);
  });
}

export async function unparkTask(id: string): Promise<void> {
  await db.transaction('rw', TASK_TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return;
    await db.tasks.update(id, touched({ status: 'open' as const, ...forToday({ ...t, status: 'open' }, await today()) }));
  });
}

export async function deleteTask(id: string): Promise<void> {
  await db.tasks.update(id, touched({ deleted_at: now().toISOString() }));
  await unpinIf(id);
}

/** Undo for deleteTask. */
export async function restoreTask(id: string): Promise<void> {
  await db.tasks.update(id, touched({ deleted_at: null }));
}

/** Mark done: box points, then clean desk / clear home if the list is now clear for today. */
export async function completeTask(id: string, at: Date = now()): Promise<Outcome> {
  return db.transaction('rw', TASK_TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t || t.deleted_at || t.status === 'done') return NOTHING;
    const day = dayKey(at, ruleOf(await getSettings()));
    const ts = at.toISOString();
    await db.tasks.update(id, touched({ status: 'done' as const, completed_at: ts }));
    await noteDone(id, day);
    await unpinIf(id);
    // Its focus timer ends with it (the minutes are kept).
    for (const f of await db.focus_sessions.filter((x) => x.task_id === id && x.actual_min === null && !x.deleted_at).toArray()) await finishFocus(f.id, true, at);
    const existing = await db.ledger.where('day').equals(day).toArray();
    const drafts = [grantOnce(taskAward(t, day), existing, ts)];
    const clear = deskClearAward(await asLike(), t.list, day);
    if (clear) drafts.push(grantOnce(clear, existing, ts));
    const delta = await appendLedger(drafts);
    const ach = await checkAchievements();
    return { pts: delta.pts + ach.pts, unlocked: ach.unlocked };
  });
}

/**
 * Undo for completeTask, also later the same day from Tasks: open again, and the ledger back in line
 * (reversal rows for the day it was done; nothing is deleted). Badges stay, and so does what was spent:
 * the balance is lower then, as after unticking a habit.
 */
export async function reopenTask(id: string): Promise<Outcome> {
  return db.transaction('rw', TASK_TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t || t.status !== 'done') return NOTHING;
    const rule = ruleOf(await getSettings());
    const day = t.completed_at ? dayKey(t.completed_at, rule) : await today();
    const award = taskAward(t, day);
    const clear = deskClearAward(await asLike(), t.list, day);
    await db.tasks.update(id, touched({ status: 'open' as const, completed_at: null }));
    const all = await db.ledger.where('day').equals(day).toArray();
    const mine = [award, clear].filter((x) => x !== null);
    const existing = all.filter((e) => mine.some((m) => m.refType === e.ref_type && m.refId === baseRefId(e.ref_id)));
    const drafts = reconcileAwards({ desired: [], existing, managedKinds: mine.map((m) => m.kind), day, ts: now().toISOString() });
    const delta = await appendLedger(drafts);
    return { pts: delta.pts, unlocked: [] };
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

/** Ticking a step gives 5 points; unticking reverses it. */
export async function toggleStep(stepId: string): Promise<Outcome> {
  return db.transaction('rw', TASK_TABLES, async () => {
    const step = await db.task_steps.get(stepId);
    if (!step) return NOTHING;
    const done = !step.done;
    await db.task_steps.update(stepId, touched({ done }));
    const ts = now().toISOString();
    const rows = (await db.ledger.where('kind').anyOf('step', 'step:undo').toArray()).filter((r) => baseRefId(r.ref_id) === stepId);
    let drafts;
    if (done) {
      drafts = [grantOnce(stepAward(stepId, await today()), rows, ts)];
    } else {
      const lastDay = rows.map((r) => r.day).sort().pop();
      drafts = lastDay ? reconcileAwards({ desired: [], existing: rows, managedKinds: ['step'], day: lastDay, ts }) : [];
    }
    const delta = await appendLedger(drafts);
    return { ...NOTHING, pts: delta.pts };
  });
}

/**
 * Focus timer sessions: every start, +10 min and stop is recorded, and they make up the time
 * tracked per task (rules/time.ts). One clock at a time: whatever else runs ends (clocksRepo.ts). `at`, `id`:
 * when it began, for one that was started on the watch, and what it is called there.
 */
export async function startFocus(taskId: string | null, plannedMin: number, enough?: Task['enough'], at: Date = now(), id?: string): Promise<string> {
  if (id && (await db.focus_sessions.get(id))) return id;
  const before = taskId ? await runningTask(taskId, at) : null;
  const end = await takeTurn(at, id);
  const row = { ...newRow(), ...(id ? { id } : {}), task_id: taskId, started_at: at.toISOString(), planned_min: plannedMin, actual_min: null, completed: false };
  await db.focus_sessions.add(row);
  if (end) {
    await endClock('work', row.id, end);
    return row.id;
  }
  if (taskId) {
    await makeWait(taskId, before);
    await backInIt(taskId, enough);
  }
  return row.id;
}

/** What waits for him: the task he left, the minutes left on its clock, where he was, and since when. */
export type Waiting = NonNullable<Settings['focusPaused']>;
/** The least a task that waits has left: its clock may have been over. */
const LEFT_LEAST = 5;

/** The other task whose clock runs at that moment, as it will wait. */
async function runningTask(but: string, at: Date): Promise<Waiting | null> {
  const f = await db.focus_sessions.filter((x) => x.actual_min === null && !x.deleted_at && !!x.task_id && x.task_id !== but && x.started_at <= at.toISOString()).first();
  const t = f && (await db.tasks.get(f.task_id!));
  if (!f || !t || t.deleted_at || t.status !== 'open') return null;
  return { taskId: t.id, leftMin: Math.max(LEFT_LEAST, Math.round(endedMsLeft(f.started_at, f.planned_min, at) / 60_000)), line: await lineOf(t), at: at.toISOString() };
}
/** Where he was: what he typed, else the open step; null: the start. */
async function lineOf(t: Pick<Task, 'id' | 'hold_line'>): Promise<string | null> {
  return t.hold_line?.trim() || (await liveSteps(t.id)).find((x) => !x.done)?.title || null;
}
/** One waits at a time. The one before it is on the list again, without a time, and says where he was. */
async function makeWait(starts: string, left: Waiting | null): Promise<void> {
  const { focusPaused: waits } = await getSettings();
  // Back to the one that waited: what he leaves for it is on the list again.
  const back = waits?.taskId === starts;
  if (left && back) await setDown(left);
  else if (left && waits && waits.taskId !== left.taskId) await setDown(waits);
  const next = left && !back ? left : back ? null : waits;
  if (next !== waits) await updateSettings({ focusPaused: next });
}
async function setDown(w: Waiting): Promise<void> {
  const t = await db.tasks.get(w.taskId);
  if (t?.status === 'open' && !t.deleted_at) await db.tasks.update(t.id, touched({ plan_day: await today(), plan_time: null, hold_line: w.line ?? null }));
}
/** The task that waited is done, put away, or it is another day: nothing waits any more. */
async function stopWaiting(id: string): Promise<void> {
  if ((await getSettings()).focusPaused?.taskId === id) await updateSettings({ focusPaused: null });
}

/**
 * "Take it up now" (docs/FEATURE-ROUND-4.md § 5): its clock starts at once, with its own length, else
 * `clock`. What is on waits for him. Returns Undo: everything is as it was a moment ago.
 */
export async function takeUp(t: Pick<Task, 'id' | 'estimate_min'>, clock: number): Promise<() => Promise<void>> {
  const { focusPaused: waits } = await getSettings();
  const [runs] = await db.focus_sessions.filter((x) => x.actual_min === null && !x.deleted_at).toArray();
  if (runs?.task_id === t.id) return async () => {};
  const tasks = (await db.tasks.bulkGet([t.id, waits?.taskId ?? '', runs?.task_id ?? ''])).filter((x) => !!x);
  const id = await startFocus(t.id, waits?.taskId === t.id ? waits.leftMin : (t.estimate_min ?? clock));
  return async () => {
    // Something newer runs by now, started here or on another device: that one stays, and nothing comes back beside it.
    const newer = await db.focus_sessions.filter((x) => x.id !== id && x.actual_min === null && !x.deleted_at).count();
    if (newer) return;
    await db.focus_sessions.update(id, touched({ actual_min: 0, deleted_at: now().toISOString() }));
    if (runs) await db.focus_sessions.update(runs.id, touched({ actual_min: null, completed: false }));
    for (const { id: of, plan_day, plan_time, hold_line, hold_at, enough, actual_min } of tasks) await db.tasks.update(of, touched({ plan_day, plan_time, hold_line, hold_at, enough, actual_min }));
    await updateSettings({ focusPaused: waits });
  };
}

/** He is in it: nothing holds it any more. The finish line counts for one day; a new day has none yet. */
async function backInIt(id: string, enough?: Task['enough']): Promise<void> {
  const t = await db.tasks.get(id);
  if (!t) return;
  const rule = ruleOf(await getSettings());
  const day = dayKey(now(), rule);
  const line = enough !== undefined ? enough : (await db.focus_sessions.filter((f) => f.task_id === id && !f.deleted_at && dayKey(f.started_at, rule) === day).count()) > 1 ? t.enough : null;
  if (t.hold_at || t.hold_line || line !== t.enough) await db.tasks.update(id, touched({ hold_at: null, hold_line: null, enough: line }));
}

/** Pause: the minutes so far are saved, and "Go on" starts a timer with what was left. */
export async function pauseFocus(sessionId: string, at: Date = now()): Promise<void> {
  const f = await db.focus_sessions.get(sessionId);
  if (!f?.task_id || f.actual_min !== null) return;
  const leftMin = Math.max(1, Math.round(endedMsLeft(f.started_at, f.planned_min, at) / 60_000));
  await finishFocus(sessionId, false, at);
  const { focusPaused: waits } = await getSettings();
  if (waits && waits.taskId !== f.task_id) await setDown(waits);
  const t = await db.tasks.get(f.task_id);
  await updateSettings({ focusPaused: { taskId: f.task_id, leftMin, line: t ? await lineOf(t) : null, at: at.toISOString() } });
}

/** Leave it for later: the timer stops, the minutes are saved, the task stays open. */
export async function keepForLater(taskId: string, at: Date = now()): Promise<void> {
  const f = await db.focus_sessions.filter((x) => x.task_id === taskId && x.actual_min === null && !x.deleted_at).first();
  if (f) await finishFocus(f.id, false, at);
  await stopWaiting(taskId);
}

export async function finishFocus(sessionId: string, completed: boolean, at: Date = now()): Promise<void> {
  await db.transaction('rw', [db.focus_sessions, db.tasks], async () => {
    const f = await db.focus_sessions.get(sessionId);
    if (!f || f.actual_min !== null) return;
    const actual = stoppedMinutes(f, at);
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

/** Undo for deleteNote. */
export async function restoreNote(id: string): Promise<void> {
  await db.brain_dump.update(id, touched({ deleted_at: null }));
}

/** It is to be sorted again: the task made from it went away. */
export async function unsortNote(id: string): Promise<void> {
  await db.brain_dump.update(id, touched({ sorted_at: null }));
}

/** When you will pick it up; no day: not sure yet. */
export interface PickUp {
  day: string | null;
  time: string | null;
}
const asPlan = (p?: PickUp) => ({ plan_day: p?.day ?? null, plan_time: p?.day ? p.time : null });

/**
 * Sort a quick note into a task by when it is for. Returns a function that puts it back in the notes.
 */
export async function sortNote(noteId: string, place: BoxPlace, list: TaskList, plan?: PickUp, estimate_min: number | null = null): Promise<() => Promise<void>> {
  const note = await db.brain_dump.get(noteId);
  if (!note) return async () => {};
  const task = await addTask({ title: note.text, list, quadrant: BOX_OF[place], estimate_min, due_date: null, steps: [], fromNoteId: noteId, ...asPlan(plan) });
  return async () => {
    await deleteTask(task.id);
    await unsortNote(noteId);
  };
}
