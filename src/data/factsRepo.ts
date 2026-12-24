// What a day was like, for the yearly wrap (rules/dayFacts.ts). One row per day and kind; the last
// write wins. Nothing here touches points, XP or streaks.
import { longerPlank, nightOf, PLANK_S, type FactKind } from '../rules/dayFacts';
import { getSettings, newRow, now, today, touched } from './base';
import { db } from './db';
import { hoursOf } from './settings';
import { ids } from './sync/ids';
import type { ThemeId } from '../theme/vocabulary';

export async function factOf(day: string, kind: FactKind): Promise<string | null> {
  const row = await db.day_facts.get(ids.dayFact(day, kind));
  return row && !row.deleted_at ? row.value : null;
}

export async function setFact(day: string, kind: FactKind, value: string): Promise<void> {
  await db.transaction('rw', db.day_facts, async () => {
    const id = ids.dayFact(day, kind);
    const row = await db.day_facts.get(id);
    if (!row) await db.day_facts.add({ ...newRow(), id, day, kind, value });
    else if (row.value !== value || row.deleted_at) await db.day_facts.update(id, touched({ value, deleted_at: null }));
  });
}

/** Undo of a tick: it didn't happen. */
export async function dropFact(day: string, kind: FactKind): Promise<void> {
  if ((await factOf(day, kind)) !== null) await db.day_facts.update(ids.dayFact(day, kind), touched({ deleted_at: now().toISOString() }));
}

/** He has the app or the pop-up in front of him, in this world. The last one of a day counts. */
export const noteWorld = async (theme: ThemeId): Promise<void> => setFact(await today(), 'world', theme);

/** Ticked or not: how many push-ups (his number at that moment), and how long the plank was. */
export async function noteHabits(day: string, was: { pushups_done: boolean; plank_done: boolean }, is: typeof was, plankS = PLANK_S): Promise<void> {
  if (is.pushups_done !== was.pushups_done) {
    if (is.pushups_done) await setFact(day, 'pushups', String((await getSettings()).pushupsADay));
    else await dropFact(day, 'pushups');
  }
  if (is.plank_done) await setFact(day, 'plank_s', longerPlank(await factOf(day, 'plank_s'), plankS));
  else if (was.plank_done) await dropFact(day, 'plank_s');
}

/** When he went to sleep, on the evening it ends. What the watch saw wins over "Goodnight". */
export async function noteAsleep(at: Date, from: 'goodnight' | 'health', day?: string): Promise<void> {
  await db.transaction('rw', db.day_facts, db.profiles, async () => {
    const on = day ?? nightOf(at, hoursOf(await getSettings()));
    if (from === 'goodnight' && (await factOf(on, 'asleep_from')) === 'health') return;
    await setFact(on, 'asleep', at.toISOString());
    await setFact(on, 'asleep_from', from);
  });
}

/** "Remember this day". */
export const setHeart = (day: string, on: boolean): Promise<void> => setFact(day, 'heart', on ? '1' : '0');
