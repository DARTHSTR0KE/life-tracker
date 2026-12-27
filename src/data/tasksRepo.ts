import type { Quadrant } from '../rules/config';
import { followEvent, type CalEvent } from '../rules/calendar';
import { addDays, dayKey } from '../rules/day';
import { baseRefId, grantOnce, reconcileAwards } from '../rules/ledger';
import { xpMultiplier } from '../rules/levels';
import { orderedSteps, sortOrdersFor, type StepLike } from '../rules/steps';
import { captureTarget, cleanCapture, type CaptureChoice, type CaptureResult } from '../rules/capture';
import { endedMsLeft } from '../rules/panel';
import { stoppedMinutes } from '../rules/time';
import { canAddToBox, deskClearAward, isLeftover, leftovers, stepAward, taskAward, type TaskLike, type TaskList } from '../rules/tasks';
import { checkAchievements } from './achievementsRepo';
import { appendLedger, getInventory, getSettings, newRow, now, today, touched, updateSettings } from './base';
import { endClock, takeTurn } from './clocksRepo';
import { db, type Task } from './db';
import { NOTHING, type Outcome } from './outcome';
import { hiddenName } from './onlyMine';
import { plainTitle } from '../rules/onlyMine';
import { noteDone, noteMove } from './slipsRepo';
import { ruleOf } from './settings';

const TABLES = [db.tasks, db.task_steps, db.ledger, db.inventory, db.achievements, db.habit_days, db.profiles, db.books, db.games, db.game_sessions, db.focus_sessions, db.brain_dump, db.slips];

export class BoxFullError extends Error {
  constructor(
    public list: TaskList,
    public quadrant: Quadrant,
  ) {
    super('box full');
  }
}

async function asLike(): Promise<TaskLike[]> {
  const rule = ruleOf(await getSettings());
  const tasks = await db.tasks.toArray();
  return tasks.map((t) => ({ ...t, completed_day: t.completed_at ? dayKey(t.completed_at, rule) : null }));
}

export async function boxHasRoom(list: TaskList, quadrant: Quadrant, ignoreId?: string): Promise<boolean> {
  return canAddToBox(await asLike(), list, quadrant, ignoreId, await today());
}

/** Moved to Today without a day of its own: it is for today, not from the day it was once added. */
const forToday = (t: Task, day: string): Partial<Task> => (isLeftover(t, day) ? { plan_day: day, plan_time: null } : {});

/**
 * The sheet used to write the same day in both fields, so then the "done by" day goes along when the
 * day does. A date you set apart from the day stays.
 */
const dueAlong = (t: Task, day: string, to: string | null): Partial<Task> => (t.due_date && t.due_date <= day && (!t.plan_day || t.plan_day === t.due_date) ? { due_date: to } : {});

export interface NewStep {
  title: string;
  est_min?: number | null;
}

export interface NewTask {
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
  return db.transaction('rw', TABLES, async () => {
    if (!(await boxHasRoom(input.list, input.quadrant))) throw new BoxFullError(input.list, input.quadrant);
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

export async function updateTask(id: string, patch: Partial<Pick<Task, 'title' | 'estimate_min' | 'due_date' | 'list' | 'plan_day' | 'plan_time'>>): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    await db.tasks.update(id, touched(patch));
    // Another "done by" day moves it when that was its day.
    if (t && !t.plan_day && t.due_date) await noteMove(t, { ...t, ...patch });
  });
}

export async function moveTask(id: string, quadrant: Quadrant): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return;
    if (t.status === 'open' && !(await boxHasRoom(t.list, quadrant, id))) throw new BoxFullError(t.list, quadrant);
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
 * gives the points and keeps its cap: a full box throws BoxFullError, except Someday, where
 * the task is parked instead. Returns a function that puts everything back.
 */
export async function placeTask(id: string, place: Place): Promise<() => Promise<void>> {
  return db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return async () => {};
    const day = await today();
    const dueNow = !!t.due_date && t.due_date <= day;
    let patch: Partial<Task>;
    if (place === 'today' || place === 'tomorrow') {
      const to = place === 'today' ? day : addDays(day, 1);
      await roomFor(t, day);
      patch = { plan_day: to, plan_time: null, ...dueAlong(t, day, to) };
    } else {
      const quadrant = BOX_OF[place];
      const now = place === 'matters' || place === 'quick';
      patch = {
        quadrant,
        status: 'open',
        ...(now ? (t.plan_day && t.plan_day > day ? { plan_day: day, plan_time: null } : forToday({ ...t, quadrant, status: 'open' }, day)) : { plan_day: null, plan_time: null, ...(dueNow ? { due_date: null } : {}) }),
      };
      if (!(await boxHasRoom(t.list, quadrant, id))) {
        if (place !== 'someday') throw new BoxFullError(t.list, quadrant);
        patch = { ...patch, quadrant: t.quadrant, status: 'parked' };
      }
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

/** One from before starts to count again when it gets a day: is there a place for it? */
async function roomFor(t: Task, day: string, box = t.quadrant): Promise<void> {
  if ((box !== t.quadrant || isLeftover(t, day)) && !(await boxHasRoom(t.list, box, t.id))) throw new BoxFullError(t.list, box);
}

/** Pick it up on this day (at this time), in another box if you like. A leftover needs a place in its box: BoxFullError. Returns Undo. */
export async function planTask(id: string, plan_day: string | null, plan_time: string | null, box?: Quadrant): Promise<() => Promise<void>> {
  return db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return async () => {};
    const quadrant = box ?? t.quadrant;
    const day = await today();
    await roomFor(t, day, quadrant);
    const patch = { quadrant, plan_day, plan_time: plan_day ? plan_time : null, ...dueAlong(t, day, plan_day) };
    await db.tasks.update(id, touched(patch));
    const unslip = await noteMove(t, { ...t, ...patch });
    return async () => {
      await db.tasks.update(id, touched({ quadrant: t.quadrant, plan_day: t.plan_day, plan_time: t.plan_time, due_date: t.due_date }));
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

/** What happened to all of them, with one Undo. `stayed`: their box is full. */
export interface MovedAll {
  moved: number;
  stayed: number;
  undo: () => Promise<void>;
}
async function moveAll(place: 'today' | 'someday'): Promise<MovedAll> {
  const undos: (() => Promise<void>)[] = [];
  let stayed = 0;
  // One by one: a full box refuses its own and stops none of the others.
  for (const t of leftovers(await db.tasks.toArray(), await today())) {
    try {
      undos.push(await placeTask(t.id, place));
    } catch (e) {
      if (!(e instanceof BoxFullError)) throw e;
      stayed++;
    }
  }
  return {
    moved: undos.length,
    stayed,
    undo: async () => {
      for (const u of undos) await u();
    },
  };
}
/** "Bring all to today": the oldest first, as many as fit. */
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
async function unpinIf(id: string): Promise<void> {
  if ((await getSettings()).nowPin?.taskId === id) await pinNow(null);
}

export async function parkTask(id: string): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return;
    await db.tasks.update(id, touched({ status: 'parked' as const }));
    await noteMove(t, { ...t, status: 'parked' });
    await unpinIf(id);
  });
}

export async function unparkTask(id: string): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t) return;
    if (!(await boxHasRoom(t.list, t.quadrant))) throw new BoxFullError(t.list, t.quadrant);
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
  return db.transaction('rw', TABLES, async () => {
    const t = await db.tasks.get(id);
    if (!t || t.deleted_at || t.status === 'done') return NOTHING;
    const day = dayKey(at, ruleOf(await getSettings()));
    const ts = at.toISOString();
    await db.tasks.update(id, touched({ status: 'done' as const, completed_at: ts }));
    await noteDone(id, day);
    await unpinIf(id);
    // Its focus timer ends with it (the minutes are kept).
    for (const f of await db.focus_sessions.filter((x) => x.task_id === id && x.actual_min === null && !x.deleted_at).toArray()) await finishFocus(f.id, true, at);
    const inv = await getInventory();
    const mult = xpMultiplier(at, inv.double_xp_until);
    const existing = await db.ledger.where('day').equals(day).toArray();
    const drafts = [grantOnce(taskAward(t, day), existing, ts, mult)];
    const clear = deskClearAward(await asLike(), t.list, day);
    if (clear) drafts.push(grantOnce(clear, existing, ts, mult));
    const delta = await appendLedger(drafts);
    const ach = await checkAchievements();
    return { xp: delta.xp, pts: delta.pts + ach.pts, unlocked: ach.unlocked };
  });
}

/**
 * Undo for completeTask, also later the same day from Tasks: open again, and the ledger back in line
 * (reversal rows for the day it was done; nothing is deleted). Badges stay, and so does what was spent:
 * the balance is lower then, as after unticking a habit.
 */
export async function reopenTask(id: string): Promise<Outcome> {
  return db.transaction('rw', TABLES, async () => {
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
    return { xp: delta.xp, pts: delta.pts, unlocked: [] };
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
    return { ...NOTHING, xp: delta.xp };
  });
}

/**
 * Focus timer sessions: every start, +10 min and stop is recorded, and they make up the time
 * tracked per task (rules/time.ts). One clock at a time: whatever else runs ends (clocksRepo.ts). `at`, `id`:
 * when it began, for one that was started on the watch, and what it is called there.
 */
export async function startFocus(taskId: string | null, plannedMin: number, enough?: Task['enough'], at: Date = now(), id?: string): Promise<string> {
  if (id && (await db.focus_sessions.get(id))) return id;
  const end = await takeTurn(at, id);
  const row = { ...newRow(), ...(id ? { id } : {}), task_id: taskId, started_at: at.toISOString(), planned_min: plannedMin, actual_min: null, completed: false };
  await db.focus_sessions.add(row);
  if (end) {
    await endClock('work', row.id, end);
    return row.id;
  }
  if ((await getSettings()).focusPaused) await updateSettings({ focusPaused: null });
  if (taskId) await backInIt(taskId, enough);
  return row.id;
}

/** He is in it: nothing holds it any more. The finish line counts for one day; a new day has none yet. */
async function backInIt(id: string, enough?: Task['enough']): Promise<void> {
  const t = await db.tasks.get(id);
  if (!t) return;
  const rule = ruleOf(await getSettings());
  const day = dayKey(now(), rule);
  const line = enough !== undefined ? enough : (await db.focus_sessions.filter((f) => f.task_id === id && !f.deleted_at && dayKey(f.started_at, rule) === day).count()) > 1 ? t.enough : null;
  if (t.hold_at || line !== t.enough) await db.tasks.update(id, touched({ hold_at: null, enough: line }));
}

/** Pause: the minutes so far are saved, and "Go on" starts a timer with what was left. */
export async function pauseFocus(sessionId: string, at: Date = now()): Promise<void> {
  const f = await db.focus_sessions.get(sessionId);
  if (!f?.task_id || f.actual_min !== null) return;
  const leftMin = Math.max(1, Math.round(endedMsLeft(f.started_at, f.planned_min, at) / 60_000));
  await finishFocus(sessionId, false, at);
  await updateSettings({ focusPaused: { taskId: f.task_id, leftMin } });
}

/** Leave it for later: the timer stops, the minutes are saved, the task stays open. */
export async function keepForLater(taskId: string, at: Date = now()): Promise<void> {
  const f = await db.focus_sessions.filter((x) => x.task_id === taskId && x.actual_min === null && !x.deleted_at).first();
  if (f) await finishFocus(f.id, false, at);
  if ((await getSettings()).focusPaused?.taskId === taskId) await updateSettings({ focusPaused: null });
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

/** When you will pick it up; no day: not sure yet. */
export interface PickUp {
  day: string | null;
  time: string | null;
}
const asPlan = (p?: PickUp) => ({ plan_day: p?.day ?? null, plan_time: p?.day ? p.time : null });
/** Is there a place in that box today? */
export const placeHasRoom = (list: TaskList, place: BoxPlace) => boxHasRoom(list, BOX_OF[place]);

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
  plan?: PickUp,
  first = '',
): Promise<CaptureResult | null> {
  const title = cleanCapture(text);
  if (!title) return null;
  const like = await asLike();
  const day = await today();
  const target = captureTarget(picked, defaults, (list, q) => canAddToBox(like, list, q, undefined, day));
  if (target.kind === 'task') await addTask({ title, list: target.list, quadrant: target.quadrant, estimate_min: null, due_date: null, steps: first.trim() ? [{ title: first.trim(), est_min: null }] : [], ...asPlan(plan) });
  else if (target.kind === 'note') await addNote(title);
  return target;
}

/**
 * Sort a quick note into a task by when it is for. A full box throws BoxFullError and the note
 * stays where it is. Returns a function that puts it back in the notes.
 */
export async function sortNote(noteId: string, place: BoxPlace, list: TaskList, plan?: PickUp, estimate_min: number | null = null): Promise<() => Promise<void>> {
  const note = await db.brain_dump.get(noteId);
  if (!note) return async () => {};
  const task = await addTask({ title: note.text, list, quadrant: BOX_OF[place], estimate_min, due_date: null, steps: [], fromNoteId: noteId, ...asPlan(plan) });
  return async () => {
    await deleteTask(task.id);
    await db.brain_dump.update(noteId, touched({ sorted_at: null }));
  };
}
