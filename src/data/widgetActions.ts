import { now } from './base';
import { db } from './db';
import { updateHabits } from './habitsRepo';
import { applyNote, taskOfNote } from './noteActions';
import { merge, NOTHING, type Outcome } from './outcome';
import { knownFresh } from './sync/fresh';
import { completeTask, finishFocus } from './tasksRepo';
import { WIDGET_TICKABLE } from '../rules/widgets';

/**
 * A tap on a home-screen widget (Phase 5). The widget only records it (WidgetBridge keeps a
 * queue in SharedPreferences) and ticks itself; the points come from here, through the same
 * repositories as a tap in the app, so the rules engine and the ledger stay the only way in.
 */
export interface WidgetAction {
  /** Unique per tap, so a tap is applied once even if the queue is read twice. */
  id: string;
  type: 'habit_done' | 'task_done' | 'timer_stop' | 'note';
  /** Habit id (pushups, plank), task id, focus session id, or an answer and what it is about (noteActions.ts). */
  target: string;
  /** The app day shown on the widget when it was tapped. */
  day: string;
  /** When it was tapped (ms). */
  ts: number;
  /** The phone has sent it to his account too, or tried to (answers.ts). */
  sent?: boolean;
}
const DONE = 'answers:done';
const KEEP = 500;
const WAIT_MS = 2 * 24 * 60 * 60_000;

export function isWidgetAction(x: unknown): x is WidgetAction {
  const a = x as Partial<WidgetAction> | null;
  return !!a && typeof a.id === 'string' && typeof a.target === 'string' && typeof a.day === 'string' && (a.type === 'habit_done' || a.type === 'task_done' || a.type === 'timer_stop' || a.type === 'note');
}

/**
 * Applies queued widget taps in the order they happened. Returns the ids that are finished with
 * (applied, or no longer apply: an old day, a task already done on the laptop, a stopped timer),
 * so the queue can drop them, and the combined outcome for the reward toast.
 */
export function applyWidgetActions(actions: readonly unknown[]): Promise<{ handled: string[]; outcome: Outcome }> {
  // One after the other: two that come at once must not both find the same tap new.
  const run = last.then(() => applyAll(actions));
  last = run.catch(() => undefined);
  return run;
}
let last: Promise<unknown> = Promise.resolve();
async function applyAll(actions: readonly unknown[]): Promise<{ handled: string[]; outcome: Outcome }> {
  const handled: string[] = [];
  let outcome = NOTHING;
  const seen = new Set((await db.meta.get(DONE))?.value as string[] | undefined);
  const fresh = (await knownFresh(db)).habit_days;
  const since = fresh ? Date.parse(fresh) : 0;
  const list = actions.filter(isWidgetAction).sort((a, b) => a.ts - b.ts);
  for (const a of list) {
    if (!seen.has(a.id) && (await notHereYet(a))) continue;
    handled.push(a.id);
    if (seen.has(a.id)) continue;
    // Tapped before a fresh start: gone with the rest.
    if (a.ts >= since) outcome = merge(outcome, await applyOne(a));
    // After it, so one that could not be done comes again.
    seen.add(a.id);
    await db.meta.put({ key: DONE, value: [...seen].slice(-KEEP) });
  }
  // Drop invalid entries too, so a bad one can't block the queue.
  for (const x of actions) if (!isWidgetAction(x) && typeof (x as { id?: unknown })?.id === 'string') handled.push((x as { id: string }).id);
  return { handled, outcome };
}
/** About a task or a clock of the other device that hasn't come here yet: it waits, or the tick would be lost. */
async function notHereYet(a: WidgetAction): Promise<boolean> {
  if (a.type === 'habit_done' || now().getTime() - a.ts > WAIT_MS) return false;
  if (a.type === 'timer_stop') return !(await db.focus_sessions.get(a.target));
  const id = a.type === 'task_done' ? a.target : taskOfNote(a.target);
  return !!id && !(await db.tasks.get(id));
}
async function applyOne(a: WidgetAction): Promise<Outcome> {
  switch (a.type) {
    case 'habit_done': {
      // A tick belongs to the date the widget showed, however late the app hears of it.
      if (!(WIDGET_TICKABLE as readonly string[]).includes(a.target)) return NOTHING;
      const row = await db.habit_days.where('day').equals(a.day).first();
      const field = a.target === 'pushups' ? 'pushups_done' : 'plank_done';
      return row?.[field] ? NOTHING : updateHabits({ [field]: true }, { day: a.day, madeAt: a.ts });
    }
    case 'task_done':
      return completeTask(a.target);
    case 'note':
      return applyNote(a.target, a.ts);
    default:
      await finishFocus(a.target, false);
      return NOTHING;
  }
}
