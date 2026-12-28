// Old ones go to Someday by themselves, and come back with one tap (rules/tuck.ts).
import { addDays } from '../rules/day';
import { readTucked, toTuck, type Tucked } from '../rules/tuck';
import { getSettings, today, touched } from './base';
import { db } from './db';
import { factOf, setFact } from './factsRepo';
import { ruleOf } from './settings';

/** Looked at when a day is settled. No slip is written and nothing is asked: they only make room. */
export async function tuckOld(): Promise<void> {
  await db.transaction('rw', db.tasks, db.day_facts, db.profiles, async () => {
    const day = await today();
    const old = toTuck(await db.tasks.where('status').equals('open').toArray(), day, ruleOf(await getSettings()));
    if (!old.length) return;
    const had = readTucked(await factOf(day, 'tucked'))?.tasks ?? [];
    for (const t of old) await db.tasks.update(t.id, touched({ quadrant: 4 as const, plan_day: null, plan_time: null }));
    await setFact(day, 'tucked', JSON.stringify({ tasks: [...had.filter((x) => !old.some((t) => t.id === x.id)), ...old.map((t) => ({ id: t.id, q: t.quadrant, day: t.plan_day ?? null, time: t.plan_time ?? null }))] } satisfies Tucked));
  });
}

/** What went to Someday in the last seven days and is still there. `fresh`: Someday hasn't said so yet. */
export async function tuckedLately(): Promise<{ ids: string[]; fresh: boolean }> {
  const day = await today();
  const facts = (await db.day_facts.where('kind').equals('tucked').toArray()).filter((f) => !f.deleted_at && f.day > addDays(day, -7));
  const all = facts.map((f) => readTucked(f.value)).filter((x) => x !== null);
  const ids = [...new Set(all.flatMap((x) => x.tasks.map((t) => t.id)))];
  const there = (await db.tasks.bulkGet(ids)).filter((t) => t && !t.deleted_at && t.status === 'open' && t.quadrant === 4).map((t) => t!.id);
  return { ids: there, fresh: all.some((x) => !x.seen && x.tasks.some((t) => there.includes(t.id))) };
}
const each = async (go: (day: string, t: Tucked) => Promise<void>) => {
  const from = addDays(await today(), -7);
  for (const f of (await db.day_facts.where('kind').equals('tucked').toArray()).filter((x) => !x.deleted_at && x.day > from)) {
    const t = readTucked(f.value);
    if (t) await go(f.day, t);
  }
};
/** He has read it: Someday doesn't say it again. */
export const tuckSeen = (): Promise<void> => each(async (day, t) => (t.seen ? undefined : setFact(day, 'tucked', JSON.stringify({ ...t, seen: true }))));

/** "Bring them back": on today's list, without a time. Returns Undo. */
export async function bringBack(): Promise<() => Promise<void>> {
  const { ids } = await tuckedLately();
  const was = new Map<string, Tucked['tasks'][number]>();
  await each(async (_, t) => t.tasks.forEach((x) => was.set(x.id, x)));
  const day = await today();
  await db.transaction('rw', db.tasks, async () => {
    for (const id of ids) await db.tasks.update(id, touched({ quadrant: was.get(id)!.q, plan_day: day, plan_time: null }));
  });
  await tuckSeen();
  return async () => {
    await db.transaction('rw', db.tasks, async () => {
      for (const id of ids) await db.tasks.update(id, touched({ quadrant: 4 as const, plan_day: null }));
    });
  };
}
