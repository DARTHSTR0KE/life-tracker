// "I was there" and "Not for me" (docs/FEATURE-ROUND-4.md § 3). Kept with the day; the calendar itself is never changed.
import type { CalEvent } from '../rules/calendar';
import { dayKey } from '../rules/day';
import { grantOnce, reconcileAwards } from '../rules/ledger';
import { eventKey, isMeeting, meetingAward, met, notMe, seriesOf } from '../rules/meetings';
import { checkAchievements } from './achievementsRepo';
import { appendLedger, getSettings, now, passOn, updateSettings } from './base';
import { db } from './db';
import { dropFact, factOf, setFact } from './factsRepo';
import { HABIT_TABLES } from './habitsRepo';
import { NOTHING, type Outcome } from './outcome';
import { ruleOf } from './settings';

const dayOf = async (e: Pick<CalEvent, 'starts_at'>) => dayKey(e.starts_at, ruleOf(await getSettings()));

/** Points once for each event and day, however often he ticks it. */
export async function meet(e: Pick<CalEvent, 'id' | 'link' | 'starts_at'>): Promise<Outcome> {
  const [key, day] = [eventKey(e), await dayOf(e)];
  return db.transaction('rw', HABIT_TABLES, async () => {
    if ((await factOf(day, met(key))) !== null) return NOTHING;
    await setFact(day, met(key), now().toISOString());
    const existing = await db.ledger.where('day').equals(day).toArray();
    const delta = await appendLedger([grantOnce(meetingAward(key, day), existing, now().toISOString())]);
    const ach = await checkAchievements();
    return { pts: delta.pts + ach.pts, unlocked: ach.unlocked };
  });
}
export async function unmeet(e: Pick<CalEvent, 'id' | 'link' | 'starts_at'>): Promise<Outcome> {
  const [key, day] = [eventKey(e), await dayOf(e)];
  return db.transaction('rw', HABIT_TABLES, async () => {
    await dropFact(day, met(key));
    const existing = (await db.ledger.where('day').equals(day).toArray()).filter((r) => r.ref_id === key || r.ref_id.startsWith(`${key}#`));
    const delta = await appendLedger(reconcileAwards({ desired: [], existing, managedKinds: ['meeting'], day, ts: now().toISOString() }));
    return { pts: delta.pts, unlocked: [] };
  });
}

/** Done with something that is not a task: a meeting gets its tick, all else is only over for today. */
export async function overWith(id: string): Promise<Outcome & { undo: () => Promise<void> }> {
  const e = id.startsWith('cal:') ? await db.calendar_events.get(id.slice(4)) : undefined;
  if (!e || !isMeeting(e)) return { ...NOTHING, undo: await passOn(id) };
  return { ...(await meet(e)), undo: async () => void (await unmeet(e)) };
}

/** Only this one, or each time it comes (undone in Settings, Calendars). Returns Undo. */
export async function notForMe(e: CalEvent, every = false): Promise<() => Promise<void>> {
  if (every) {
    const { notMine } = await getSettings();
    await updateSettings({ notMine: { ...notMine, [seriesOf(e)]: e.title } });
    return () => forMeAgain(seriesOf(e));
  }
  const [key, day] = [eventKey(e), await dayOf(e)];
  await setFact(day, notMe(key), '1');
  return () => dropFact(day, notMe(key));
}
export async function forMeAgain(series: string): Promise<void> {
  const { [series]: _, ...notMine } = (await getSettings()).notMine;
  await updateSettings({ notMine });
}
/** "Time to get there" for an event, each time it comes. */
export async function setTravel(e: Pick<CalEvent, 'calendar' | 'title'>, min: number | null): Promise<void> {
  const { [seriesOf(e)]: _, ...travel } = (await getSettings()).travel;
  await updateSettings({ travel: min ? { ...travel, [seriesOf(e)]: min } : travel });
}
