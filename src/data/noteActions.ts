// Answers from a notification or the watch. They are recorded there and wait like a tick on a widget
// (widgetActions.ts); here they go through the same repositories as a tap in the app.
import type { NoteButton } from '../rules/notes';
import { addDays, dayKey } from '../rules/day';
import { MENTOR } from '../rules/mentor';
import type { GoesOn } from '../rules/planTime';
import { hmToMin, minToHm } from '../rules/route';
import { getSettings, now, passOn } from './base';
import { overWith } from './meetingsRepo';
import { db } from './db';
import { setFact } from './factsRepo';
import { closeAsk, holdTask, noteAsk, partDone } from './mentorRepo';
import { NOTHING, type Outcome } from './outcome';
import { onMyWay } from './plansRepo';
import { applyRemote, REMOTE_TARGET, taskOfRemote } from './remoteActions';
import { noteTalk } from './triesRepo';
import { clockOf, ruleOf } from './settings';
import { completeTask, planTask, startFocus } from './tasksRepo';

const MIN = 60_000;
/**
 * What an answer does. `asked` is no answer: the phone or the watch showed a question by itself, and it
 * counts. `two`, `again` and `start` are the watch's: two minutes to get back in, once more in five minutes,
 * and the clock of a task that rang.
 */
export type NoteAct = NoteButton['act'] | 'two' | 'again' | 'asked' | 'start';
const ACTS: readonly NoteAct[] = ['ok', 'hour', 'good', 'done', 'later', 'over', 'longer', 'tomorrow', 'walk', 'left', 'morning', 'open', 'notalk', 'there', 'more', 'two', 'again', 'asked', 'start'];

/** "good:<task>" */
export function noteTarget(target: string): { act: NoteAct; id: string } | null {
  const at = target.indexOf(':');
  const act = (at < 0 ? target : target.slice(0, at)) as NoteAct;
  return ACTS.includes(act) ? { act, id: at < 0 ? '' : target.slice(at + 1) } : null;
}

/** The task an answer is about, when it is about one. */
export function taskOfNote(target: string): string | null {
  if (target.startsWith(REMOTE_TARGET)) return taskOfRemote(target.slice(REMOTE_TARGET.length));
  const a = noteTarget(target);
  return a && ['done', 'later', 'hour', 'tomorrow', 'start', 'good', 'more', 'two'].includes(a.act) ? a.id || null : null;
}
/** "Done": all of it, or the part he said is enough; then the rest is tomorrow's. */
export async function answerDone(id: string, at: Date): Promise<Outcome> {
  const t = await db.tasks.get(id);
  await closeAsk();
  if (!t || t.status !== 'open' || t.deleted_at) return NOTHING;
  const day = dayKey(at, ruleOf(await getSettings()));
  if (t.enough && !(t.enough === 'send' || t.wait === 'stuck' || (t.due_date && t.due_date <= day))) {
    await partDone(id, addDays(day, 1), at);
    return NOTHING;
  }
  return completeTask(id, at);
}
/** The clock began when he said so, however late the app hears of it; one that is over by now is only an answer. */
async function round(id: string, min: number, ts: number): Promise<void> {
  const t = await db.tasks.get(id);
  if (t?.status === 'open' && !t.deleted_at && ts + min * MIN > now().getTime()) await startFocus(id, min, undefined, new Date(Math.min(ts, now().getTime())));
  await closeAsk();
}

export async function applyNote(target: string, ts: number): Promise<Outcome> {
  if (target.startsWith(REMOTE_TARGET)) return applyRemote(target.slice(REMOTE_TARGET.length), ts);
  const a = noteTarget(target);
  if (!a) return NOTHING;
  const { act, id } = a;
  const at = new Date(Math.min(ts, now().getTime()));
  const settings = await getSettings();
  const rule = ruleOf(settings);
  const day = dayKey(ts, rule);
  const task = async () => {
    const t = id ? await db.tasks.get(id) : undefined;
    return t && t.status === 'open' && !t.deleted_at ? t : null;
  };
  switch (act) {
    case 'asked': {
      const [why, about, line] = id.split(':');
      if (why === 'round' || why === 'held' || why === 'quiet') await noteAsk(why, about || null, new Date(ts), line ? Number(line) : null);
      return NOTHING;
    }
    case 'start':
    case 'good':
      if (id) await round(id, clockOf(settings), ts);
      else await closeAsk();
      return NOTHING;
    case 'more':
      if (id) await round(id, MENTOR.more, ts);
      return NOTHING;
    case 'two':
      await round(id, MENTOR.quick, ts);
      return NOTHING;
    case 'done':
      return answerDone(id, at);
    case 'later': {
      const t = await task();
      await closeAsk();
      if (t) await holdTask(id, new Date(ts + 60 * MIN), t.hold_line ?? '');
      return NOTHING;
    }
    case 'hour': {
      const t = await task();
      if (!t?.plan_day || !t.plan_time || t.plan_day < day) return NOTHING;
      const m = hmToMin(t.plan_time) + 60;
      await planTask(id, m >= 1440 ? addDays(t.plan_day, 1) : t.plan_day, minToHm(m % 1440));
      return NOTHING;
    }
    case 'tomorrow':
      if (await task()) await planTask(id, addDays(day, 1), null);
      return NOTHING;
    case 'longer': {
      await setFact(day, 'longer', `${ts + 30 * MIN} ${id}`);
      return NOTHING;
    }
    case 'there':
      return overWith(id);
    case 'over':
    case 'walk':
      // Said yesterday: it is over anyway.
      if (day !== dayKey(now(), rule)) return NOTHING;
      if (act === 'over') return overWith(id);
      await passOn(WALK);
      return NOTHING;
    case 'left':
      if (await db.plans.get(id)) await onMyWay(id);
      return NOTHING;
    case 'morning':
      await setFact(day, 'pack', id);
      return NOTHING;
    case 'notalk':
      await noteTalk(id || day, { over: true });
      return NOTHING;
    default:
      return NOTHING;
  }
}

/** "I'm walking": no more about the steps today. */
export const WALK = 'walk';
/** "30 more min": which event goes on, and until when (ms). */
export function longerOf(value: string | null | undefined): GoesOn | null {
  const at = (value ?? '').indexOf(' ');
  const until = Number((value ?? '').slice(0, at));
  return at > 0 && until ? { id: value!.slice(at + 1), until } : null;
}
