import { db } from './db';
import { updateHabits } from './habitsRepo';
import { applyNote } from './noteActions';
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
}

export function isWidgetAction(x: unknown): x is WidgetAction {
  const a = x as Partial<WidgetAction> | null;
  return !!a && typeof a.id === 'string' && typeof a.target === 'string' && typeof a.day === 'string' && (a.type === 'habit_done' || a.type === 'task_done' || a.type === 'timer_stop' || a.type === 'note');
}

/**
 * Applies queued widget taps in the order they happened. Returns the ids that are finished with
 * (applied, or no longer apply: an old day, a task already done on the laptop, a stopped timer),
 * so the queue can drop them, and the combined outcome for the reward toast.
 */
export async function applyWidgetActions(actions: readonly unknown[]): Promise<{ handled: string[]; outcome: Outcome }> {
  const handled: string[] = [];
  let outcome = NOTHING;
  const seen = new Set<string>();
  const fresh = (await knownFresh(db)).habit_days;
  const since = fresh ? Date.parse(fresh) : 0;
  const list = actions.filter(isWidgetAction).sort((a, b) => a.ts - b.ts);
  for (const a of list) {
    handled.push(a.id);
    if (seen.has(a.id)) continue;
    seen.add(a.id);
    // Tapped before a fresh start: gone with the rest.
    if (a.ts < since) continue;
    if (a.type === 'habit_done') {
      // A tick belongs to the date the widget showed, however late the app hears of it.
      if (!(WIDGET_TICKABLE as readonly string[]).includes(a.target)) continue;
      const row = await db.habit_days.where('day').equals(a.day).first();
      const field = a.target === 'pushups' ? 'pushups_done' : 'plank_done';
      if (row?.[field]) continue;
      outcome = merge(outcome, await updateHabits({ [field]: true }, { day: a.day, madeAt: a.ts }));
    } else if (a.type === 'task_done') {
      outcome = merge(outcome, await completeTask(a.target));
    } else if (a.type === 'note') {
      outcome = merge(outcome, await applyNote(a.target, a.ts));
    } else {
      await finishFocus(a.target, false);
    }
  }
  // Drop invalid entries too, so a bad one can't block the queue.
  for (const x of actions) if (!isWidgetAction(x) && typeof (x as { id?: unknown })?.id === 'string') handled.push((x as { id: string }).id);
  return { handled, outcome };
}
