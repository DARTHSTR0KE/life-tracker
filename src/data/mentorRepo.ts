// What the mentor writes down (rules/mentor.ts): what happens if something waits, the finish line, and
// what it holds for him until later. Nothing here touches points, XP or streaks.
import { askNote, askNoteOf, STANDS_MIN, type AskNote } from '../rules/asks';
import { dayKey, istClock } from '../rules/day';
import { MENTOR, type Enough, type Wait } from '../rules/mentor';
import { helpsOf, TRY, type Helps } from '../rules/tries';
import { getSettings, now, today, touched } from './base';
import { db } from './db';
import { factOf, setFact } from './factsRepo';
import { stillNext, type NextTime } from '../rules/slips';
import { ruleOf } from './settings';
import { answerSlip, slipSince } from './slipsRepo';
import { finishFocus, keepForLater, planTask, startFocus } from './tasksRepo';

export const setWait = async (id: string, wait: Wait | null, who: string | null = null): Promise<void> => void (await db.tasks.update(id, touched({ wait, wait_who: who?.trim() || null })));
export const setEnough = async (id: string, enough: Enough | null): Promise<void> => void (await db.tasks.update(id, touched({ enough })));

/** "Something came up": the clock stops, and it comes back at its time with the line where he was. */
export async function holdTask(id: string, at: Date, line: string, stopped: Date = now()): Promise<() => Promise<void>> {
  const since = now().toISOString();
  const was = await db.tasks.get(id);
  await keepForLater(id, stopped);
  const c = istClock(at);
  const unplan = await planTask(id, dayKey(at, ruleOf(await getSettings())), `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`);
  // Held until another day: he has just said why, so nobody asks again.
  const slip = await slipSince(id, since);
  if (slip) await answerSlip(slip.id, { reason: 'came_up' });
  await db.tasks.update(id, touched({ hold_at: at.toISOString(), hold_line: line.trim() || null }));
  return async () => {
    await unplan();
    await db.tasks.update(id, touched({ hold_at: was?.hold_at ?? null, hold_line: was?.hold_line ?? null }));
  };
}
/** What his last answer about it changes the next time it starts. */
export async function nextStart(id: string): Promise<NextTime> {
  const [slips, sessions] = await Promise.all([db.slips.where('task_id').equals(id).toArray(), db.focus_sessions.filter((f) => f.task_id === id && !f.deleted_at).toArray()]);
  const next = stillNext(slips, sessions.map((f) => f.started_at));
  const { cutOver, start } = await helpsNow();
  // "Cut anything over an hour": one that came in another way is asked for its smallest part here.
  const uncut = cutOver !== null && !sessions.length && ((await db.tasks.get(id))?.estimate_min ?? 0) > cutOver && !(await db.task_steps.where('task_id').equals(id).filter((s) => !s.deleted_at).count());
  return { ...next, piece: next.piece || uncut, ten: next.ten || start === TRY.ten };
}
/** What the ideas he tries change right now. */
const helpsNow = async (): Promise<Helps> => helpsOf(await db.tries.toArray());
/** Today's part is finished: the rest is tomorrow's. That is no slip, it went as he said. */
export async function partDone(id: string, to: string, at: Date = now()): Promise<() => Promise<void>> {
  const was = await db.tasks.get(id);
  await keepForLater(id, at);
  const undo = await setAside([id], to);
  await setEnough(id, null);
  return async () => {
    await undo();
    await setEnough(id, was?.enough ?? null);
  };
}

/**
 * The clock for a task, or what was left of it after a pause. Null: it runs. Else a page comes first: the
 * smallest part, when his last answer said it was too big; the finish line, with "Stop at good enough".
 */
export async function startOn(t: { id: string; estimate_min: number | null }, clock: number): Promise<string | null> {
  const { focusPaused } = await getSettings();
  if (focusPaused?.taskId === t.id) await startFocus(t.id, focusPaused.leftMin);
  else {
    const how = await nextStart(t.id);
    if (how.piece) return `/focus/${t.id}?v=big&piece=1`;
    const { enoughOver, more } = await helpsNow();
    if (enoughOver && (t.estimate_min ?? 0) * more > enoughOver && !(await hasLine(t.id))) return `/plan/enough?task=${t.id}`;
    await startFocus(t.id, Math.min(how.ten ? 10 : clock, Math.max(MENTOR.quick, t.estimate_min ?? clock)));
  }
  await closeAsk();
  return null;
}
/** He has said today what is enough for it. */
async function hasLine(id: string): Promise<boolean> {
  if (!(await db.tasks.get(id))?.enough) return false;
  const [day, rule] = [await today(), ruleOf(await getSettings())];
  return (await db.focus_sessions.filter((f) => f.task_id === id && !f.deleted_at && dayKey(f.started_at, rule) === day).count()) > 0;
}
/** Ten minutes off: the clock stops, and the next question comes when they are over. */
export async function takeBreak(min: number): Promise<Date> {
  const f = await db.focus_sessions.filter((x) => x.actual_min === null && !x.deleted_at).first();
  if (f) await finishFocus(f.id, false);
  const until = new Date(now().getTime() + min * 60_000);
  await setFact(await today(), 'rest', until.toISOString());
  return until;
}
/** He is back in it (or it is done): nothing is held any more. The line stays until the next time. */
export async function takeBack(id: string): Promise<void> {
  const t = await db.tasks.get(id);
  if (t?.hold_at) await db.tasks.update(id, touched({ hold_at: null }));
}

/**
 * What the morning found no room for goes to tomorrow, without its time. The day was full, so it did
 * not slip: nothing is asked about it. One Undo for all.
 */
export async function setAside(ids: readonly string[], to: string): Promise<() => Promise<void>> {
  const was = (await db.tasks.bulkGet([...ids])).filter((t) => !!t);
  await db.transaction('rw', db.tasks, async () => {
    for (const t of was) await db.tasks.update(t.id, touched({ plan_day: to, plan_time: null }));
  });
  return () => db.transaction('rw', db.tasks, async () => {
    for (const t of was) await db.tasks.update(t.id, touched({ plan_day: t.plan_day, plan_time: t.plan_time }));
  });
}

/** Today's questions: how many, when the last one came, and whether it still stands. */
export const askedToday = async (day?: string): Promise<AskNote> => askNote(await factOf(day ?? (await today()), 'asks'));
/** "How's it going?" is on a screen now: it counts once, whichever device showed it first. */
export async function noteAsk(why: AskNote['why'], id: string | null, at: Date = now(), line: number | null = null): Promise<void> {
  const day = await today();
  const n = await askedToday(day);
  // One that stands is not asked twice; one that was left alone is over.
  if (n.open && at.getTime() - Date.parse(n.at) < STANDS_MIN * 60_000) return;
  await setFact(day, 'asks', askNoteOf({ n: n.n + (why === 'quiet' ? 1 : 0), at: at.toISOString(), open: true, why, id, line }));
}
/** Answered on one device: closed on all of them. */
export async function closeAsk(): Promise<void> {
  const day = await today();
  const n = await askedToday(day);
  if (n.open) await setFact(day, 'asks', askNoteOf({ ...n, at: now().toISOString(), open: false }));
}

/** "Not today": it asks nothing by itself any more until tomorrow. His own clock still ends with a question. */
export async function notToday(): Promise<void> {
  await setFact(await today(), 'alone', '1');
  await closeAsk();
}


/** "Ask in 5 min": this clock doesn't ask again before then, on any device. */
export async function askLater(session: string, min: number): Promise<void> {
  await setFact(await today(), 'snooze', `${new Date(now().getTime() + min * 60_000).toISOString()} ${session}`);
  await closeAsk();
}
/** Until when (ms) this clock waits with its question; null: it doesn't. */
export function snoozeOf(fact: string | null | undefined, session: string | undefined): number | null {
  const [at, id] = (fact ?? '').split(' ');
  return at && id === session ? Date.parse(at) : null;
}
