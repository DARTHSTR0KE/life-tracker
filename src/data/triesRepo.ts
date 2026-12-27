// What he tries against a reason (rules/tries.ts), and what he said on Sunday. Nothing here touches
// points, XP or streaks; stopping one is all it takes to undo what it did.
import { readSaid, type Said } from '../rules/slipWeeks';
import { endOf, isOn, type IdeaCode, type Verdict } from '../rules/tries';
import type { SlipReason } from '../rules/slips';
import { newRow, now, today, touched } from './base';
import { db, type Try } from './db';
import { factOf, setFact } from './factsRepo';

/** One at a time: one that was still running makes room. What he said to keep stays on. */
export async function startTry(i: { idea: IdeaCode; reason: SlipReason; own: string | null; day: string; before: number }): Promise<string> {
  const row: Try = { ...newRow(), idea: i.idea, reason: i.reason, own_words: i.own?.trim() || null, started_on: i.day, ends_on: endOf(i.day), verdict: null, before: i.before, after: null };
  await db.transaction('rw', db.tries, async () => {
    for (const t of await db.tries.filter((x) => !x.deleted_at && x.verdict === null).toArray()) await db.tries.update(t.id, touched({ verdict: 'else' as const, ends_on: i.day < t.ends_on ? i.day : t.ends_on }));
    await db.tries.add(row);
  });
  return row.id;
}

/** "Did it help?", with the number of the last seven days. */
export async function judgeTry(id: string, verdict: Exclude<Verdict, 'ended'>, after: number, day: string): Promise<void> {
  await db.tries.update(id, touched({ verdict, after, ends_on: day }));
}

/** Stopped on the page "Why things slip": one he had kept did help. */
export async function stopTry(id: string): Promise<() => Promise<void>> {
  const was = await db.tries.get(id);
  if (!was || !isOn(was)) return async () => {};
  await db.tries.update(id, touched({ verdict: was.verdict === 'keep' ? ('ended' as const) : ('stop' as const), ends_on: await today() }));
  return async () => void (await db.tries.update(id, touched({ verdict: was.verdict, ends_on: was.ends_on })));
}

/** Deleted: he took it back right after choosing it. */
export const dropTry = async (id: string): Promise<void> => void (await db.tries.update(id, touched({ deleted_at: now().toISOString() })));

/** What he has said so far stays, wherever he stops. */
export async function noteTalk(day: string, patch: Said): Promise<void> {
  await setFact(day, 'talk', JSON.stringify({ ...readSaid(await factOf(day, 'talk')), ...patch }));
}
