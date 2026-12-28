// A year out of the tables, for the yearly wrap (src/rules/year.ts counts), and what he said in it.
import { useLiveQuery } from 'dexie-react-hooks';
import { addDays, dayKey } from '../rules/day';
import { partnerName } from '../rules/partner';
import { forTwo } from '../rules/slipWeeks';
import { lastOf, litDays, readWrapNote, wrapOpens, wrapYear, yearOf, type WrapNote, type Year } from '../rules/year';
import type { ThemeId } from '../theme/vocabulary';
import { getSettings, now } from './base';
import { db } from './db';
import { factOf, setFact } from './factsRepo';

export async function readYear(year: number, world: ThemeId): Promise<Year> {
  const at = now().getTime();
  const { myDay, partnerName } = await getSettings();
  const [facts, tasks, habitDays, ledger, books, logs, comics, games, sessions, slips, tries, plans, days] = await Promise.all([
    db.day_facts.toArray(),
    db.tasks.toArray(),
    db.habit_days.toArray(),
    db.ledger.toArray(),
    db.books.toArray(),
    db.reading_logs.toArray(),
    db.series_logs.toArray(),
    db.games.toArray(),
    db.game_sessions.toArray(),
    db.slips.toArray(),
    db.tries.toArray(),
    db.plans.toArray(),
    db.special_days.toArray(),
  ]);
  return yearOf({ year, now: at, today: dayKey(at, 0), myDay, world, partner: partnerName, facts, tasks, habitDays, ledger, books, logs, comics, games, sessions, slips, tries, plans, days });
}
/** Undefined while it is being read. */
export const useYear = (year: number | null, world: ThemeId): Year | undefined => useLiveQuery(async () => (year ? readYear(year, world) : undefined), [year, world]);

export const wrapNote = async (year: number): Promise<WrapNote> => readWrapNote(await factOf(lastOf(year), 'year'));
export const useWrapNote = (year: number | null): WrapNote | undefined => useLiveQuery(async () => (year ? wrapNote(year) : undefined), [year]);
/** That he opened it, or what he wants more of. */
export async function noteWrap(year: number, patch: WrapNote): Promise<void> {
  const was = await wrapNote(year);
  if (patch.opened && was.opened && !patch.more) return;
  await setFact(lastOf(year), 'year', JSON.stringify({ ...was, ...patch }));
}

/** The year whose wrap opens by itself now, the first time he opens the app from 18:00 on 31 December. */
export async function wrapWaiting(world: ThemeId): Promise<number | null> {
  const at = now().getTime();
  const year = wrapYear(at);
  if (!year) return null;
  const today = dayKey(at, 0);
  const [note, settings, clock, plans, days] = await Promise.all([wrapNote(year), getSettings(), db.focus_sessions.filter((f) => f.actual_min === null && !f.deleted_at).count(), db.plans.toArray(), db.special_days.toArray()]);
  // A film night may have begun yesterday.
  const both = [today, addDays(today, -1)].flatMap((d) => forTwo(d, plans, days, partnerName(settings.partnerName)));
  if (!wrapOpens({ now: at, opened: !!note.opened, both, busy: clock > 0 })) return null;
  // Nothing to look back on: it waits under "Your year".
  return litDays(await readYear(year, world)) > 0 ? year : null;
}
