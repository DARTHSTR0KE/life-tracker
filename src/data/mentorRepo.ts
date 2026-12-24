// What the mentor writes down (rules/mentor.ts): what happens if something waits, the finish line, and
// what it holds for him until later. Nothing here touches points, XP or streaks.
import { askNote, askNoteOf, type AskNote } from '../rules/asks';
import type { Enough, Wait } from '../rules/mentor';
import { getSettings, now, today, touched, updateSettings } from './base';
import { db } from './db';
import { factOf, setFact } from './factsRepo';
import { keepForLater } from './tasksRepo';

export const setWait = async (id: string, wait: Wait | null, who: string | null = null): Promise<void> => void (await db.tasks.update(id, touched({ wait, wait_who: who?.trim() || null })));
export const setEnough = async (id: string, enough: Enough | null): Promise<void> => void (await db.tasks.update(id, touched({ enough })));

/** "Something came up": the clock stops, and it comes back at its time with the line where he was. */
export async function holdTask(id: string, at: Date, line: string): Promise<() => Promise<void>> {
  const was = await db.tasks.get(id);
  await keepForLater(id);
  await db.tasks.update(id, touched({ hold_at: at.toISOString(), hold_line: line.trim() || null }));
  return async () => void (await db.tasks.update(id, touched({ hold_at: was?.hold_at ?? null, hold_line: was?.hold_line ?? null })));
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
export async function noteAsk(why: AskNote['why'], id: string | null, at: Date = now()): Promise<void> {
  const day = await today();
  const n = await askedToday(day);
  if (n.open) return;
  await setFact(day, 'asks', askNoteOf({ n: n.n + 1, at: at.toISOString(), open: true, why, id }));
}
/** Answered on one device: closed on all of them. */
export async function closeAsk(): Promise<void> {
  const day = await today();
  const n = await askedToday(day);
  if (n.open) await setFact(day, 'asks', askNoteOf({ ...n, at: now().toISOString(), open: false }));
}

/** Goodnight: the day is over, and he sleeps. */
export async function sayGoodnight(evening: string): Promise<void> {
  if ((await getSettings()).goodnightDay !== evening) await updateSettings({ goodnightDay: evening });
}
