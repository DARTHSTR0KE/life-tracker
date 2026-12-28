import { addDays, dayStart } from '../rules/day';
import { stepsAfterReading } from '../rules/health';
import { desiredHabitAwards, HABIT_KINDS, HABITS, habitsDoneCount } from '../rules/habits';
import { isSlotActive, reconcileAwards } from '../rules/ledger';
import { lastNight, settlesAt } from '../rules/myDay';
import { comesBack, earnsFreeze, resettle, settleStatus, sundayOf, type DayRecord } from '../rules/streak';
import { checkAchievements } from './achievementsRepo';
import { appendLedger, getInventory, getSettings, newRow, now, today, touched } from './base';
import { db, ME, type HabitDay } from './db';
import { factOf, noteHabits, setFact } from './factsRepo';
import { ruleOf } from './settings';
import { targetsOn } from './targets';
import { isRestDay } from '../rules/again';
import { firstDay, knownFresh } from './sync/fresh';
import { ids } from './sync/ids';
import { NOTHING, type Outcome } from './outcome';

export const HABIT_TABLES = [db.habit_days, db.ledger, db.inventory, db.achievements, db.profiles, db.tasks, db.books, db.games, db.game_sessions, db.reading_logs, db.meta, db.day_facts];

function emptyDay(day: string): HabitDay {
  return {
    ...newRow(),
    id: ids.habitDay(day),
    day,
    steps: 0,
    steps_source: 'manual',
    steps_synced_at: null,
    pushups_done: false,
    plank_done: false,
    pages_read: 0,
    status: 'open',
  };
}

export async function getOrCreateDay(day: string): Promise<HabitDay> {
  const found = await db.habit_days.where('day').equals(day).first();
  if (found) return found;
  const row = emptyDay(day);
  await db.habit_days.add(row);
  return row;
}

/**
 * A day that is settled already gets the status its habits ask for (rules/streak.ts resettle), with
 * a freeze given back or used, once. Days that are not over are never opened again when another
 * device settled them early: nothing reads their status before he sleeps.
 */
async function resettleDay(row: HabitDay, count: number): Promise<void> {
  const inv = await getInventory();
  const { status, freeze } = resettle(row.status, count, inv.freezes_held, isRestDay(row.day, (await getSettings()).restDay));
  if (status === row.status) return;
  await db.habit_days.update(row.id, touched({ status }));
  if (freeze) await db.inventory.update(ME, touched({ freezes_held: Math.max(0, Math.min(inv.freeze_slots, inv.freezes_held + freeze)) }));
  await afterClosing(row.day);
}

/**
 * A day was settled: a good one brings back the streak that ended the day before, and with five of
 * them the week earns a freeze, once it is over (docs/FEATURE-ROUND-4.md § 15).
 */
async function afterClosing(day: string): Promise<void> {
  const sunday = sundayOf(day);
  const rows = await db.habit_days.where('day').between(addDays(day, -400), sunday, true, true).toArray();
  const records = rows.filter((r) => r.status !== 'open');
  const own = records.find((r) => r.day === day);
  const good = own?.status === 'done' || own?.status === 'full';
  const back = good ? comesBack(records.filter((r) => r.day < day), day) : null;
  if (back) await db.habit_days.update(records.find((r) => r.day === back.day)!.id, touched({ status: 'repaired' as const }));
  await earnFreeze(sunday, records);
}
/** The marker keeps two devices, and ticks that come late, from earning it twice. */
async function earnFreeze(sunday: string, records: readonly DayRecord[]): Promise<void> {
  if (!records.some((r) => r.day === sunday) || !earnsFreeze(records, sunday) || (await factOf(sunday, 'freeze')) !== null) return;
  const inv = await getInventory();
  await setFact(sunday, 'freeze', inv.freezes_held < inv.freeze_slots ? 'earned' : 'full');
  if (inv.freezes_held < inv.freeze_slots) await db.inventory.update(ME, touched({ freezes_held: inv.freezes_held + 1 }));
}

/** Where a steps value came from: typed by hand, or read from Health Connect at `at` (ISO). */
export type StepsFrom = { source: 'manual' } | { source: 'health_connect'; at: string };

/**
 * A Health Connect reading of a day's steps (never lowers them; a manual entry stays until passed).
 * They go by the calendar date: what was walked before midnight still reaches yesterday until he sleeps.
 */
export function applyHealthSteps(steps: number, at: Date, day?: string): Promise<Outcome> {
  return updateHabits({ steps }, { day, from: { source: 'health_connect', at: at.toISOString() } });
}

export type HabitPatch = Partial<Pick<HabitDay, 'steps' | 'pushups_done' | 'plank_done' | 'pages_read'>>;

/** Change today's habits. */
export const updateToday = (patch: HabitPatch): Promise<Outcome> => updateHabits(patch);

/** A screen may be a few seconds behind the clock, and "Undo" stays a moment. */
const GRACE_MS = 2 * 60_000;

/**
 * Change a day's habits (tick, untick, steps, pages) and bring the ledger in line: new awards are
 * granted, ones that no longer apply are reversed. The day is today, or yesterday until he sleeps
 * ("Count for yesterday"); it is exactly as if done before midnight. `madeAt`: when the tick was
 * made, for one that waited in a widget. `plankS`: how long the plank was, when a timer knows.
 */
export async function updateHabits(patch: HabitPatch, { day: wanted, from = { source: 'manual' }, madeAt, plankS }: { day?: string; from?: StepsFrom; madeAt?: number; plankS?: number } = {}): Promise<Outcome> {
  return db.transaction('rw', HABIT_TABLES, async () => {
    const settings = await getSettings();
    const current = await today();
    const day = wanted ?? current;
    // Before a fresh start: over and gone.
    if (day < firstDay(await knownFresh(db), settings)) return NOTHING;
    const at = Math.min(madeAt ?? Infinity, now().getTime());
    const grace = from.source === 'manual' && madeAt === undefined ? GRACE_MS : 0;
    if (day > current || (day < current && at >= settlesAt(day, ruleOf(settings), settings.myDay) + grace)) return NOTHING;
    const row = await getOrCreateDay(day);
    if (from.source === 'health_connect' && patch.steps !== undefined) {
      const next = stepsAfterReading(row, patch.steps);
      // Still note the read time, so Today can say "synced N min ago".
      if (next === null) {
        await db.habit_days.update(row.id, touched({ steps_synced_at: from.at }));
        return NOTHING;
      }
      patch = { ...patch, steps: next };
    }
    const targets = await targetsOn(day, settings);
    const clean: HabitPatch = { ...patch };
    if (clean.steps !== undefined) clean.steps = Math.max(0, Math.round(clean.steps));
    if (clean.pages_read !== undefined) clean.pages_read = Math.max(0, Math.round(clean.pages_read));
    const next = { ...row, ...clean };
    const stepsMeta =
      clean.steps === undefined
        ? {}
        : from.source === 'health_connect'
          ? { steps_source: 'health_connect' as const, steps_synced_at: from.at }
          : { steps_source: 'manual' as const };
    await db.habit_days.update(row.id, touched({ ...clean, ...stepsMeta }));
    if (clean.pushups_done !== undefined || clean.plank_done !== undefined) await noteHabits(day, row, next, plankS);
    if (clean.pages_read !== undefined) await logPages(day, clean.pages_read);

    const existing = await db.ledger.where('day').equals(day).toArray();
    const drafts = reconcileAwards({
      desired: desiredHabitAwards(next, targets, day),
      existing,
      managedKinds: HABIT_KINDS,
      day,
      ts: now().toISOString(),
    });
    const delta = await appendLedger(drafts);
    const after = habitsDoneCount(next, targets);
    await resettleDay(row, after);
    const ach = await checkAchievements();

    return { pts: delta.pts + ach.pts, unlocked: ach.unlocked };
  });
}

async function logPages(day: string, pages: number): Promise<void> {
  const log = await db.reading_logs.where('day').equals(day).filter((l) => l.book_id === null).first();
  if (log) await db.reading_logs.update(log.id, touched({ pages }));
  else await db.reading_logs.add({ ...newRow(), id: ids.readingLog(day, null), book_id: null, day, pages });
}

/** Ticks from a device that was away can still arrive for days this far back. */
const LATE_DAYS = 31;
/**
 * Settled days that turned out better: the ticks were made in time, on a device that was off or had
 * no signal. The ledger says so, whatever the targets are now.
 */
async function settleLateTicks(before: string): Promise<void> {
  const rows = await db.habit_days.where('day').between(addDays(before, -LATE_DAYS), before).filter((d) => d.status === 'missed' || d.status === 'frozen' || d.status === 'rest' || d.status === 'done').toArray();
  for (const row of rows) {
    const earned = await db.ledger.where('day').equals(row.day).toArray();
    const count = HABITS.filter((h) => isSlotActive(earned, { kind: 'habit', refType: 'habit', refId: h, day: row.day })).length;
    if (count >= 3) await resettleDay(row, count);
  }
}

/**
 * Settle every day that is over: done / full / frozen (freeze used automatically) / rest / missed. A day is
 * over when he sleeps, or at midnight without My day. Days the app was never opened count as 0 of 4.
 * Safe to call often.
 */
export async function settleDays(): Promise<Outcome> {
  return db.transaction('rw', HABIT_TABLES, async () => {
    const settings = await getSettings();
    const day = await today();
    // The first day that is not over: last night while he is up, else today.
    const first = lastNight(now(), ruleOf(settings), settings.myDay) ?? day;
    await settleLateTicks(first);
    const open = await db.habit_days.where('status').equals('open').toArray();
    const all = await db.habit_days.orderBy('day').keys();
    const lastKnown = (all as string[]).filter((d) => d < first).pop();

    const toClose = new Map<string, HabitDay>();
    for (const r of open) if (r.day < first) toClose.set(r.day, r);
    if (lastKnown) {
      for (let d = addDays(lastKnown, 1); d < first; d = addDays(d, 1)) {
        if (!toClose.has(d)) toClose.set(d, emptyDay(d));
      }
    }
    if (toClose.size === 0) {
      await getOrCreateDay(day);
      return NOTHING;
    }

    for (const d of [...toClose.keys()].sort()) {
      const row = toClose.get(d)!;
      const inv = await getInventory();
      const { status, freezeUsed } = settleStatus(habitsDoneCount(row, await targetsOn(d, settings)), inv.freezes_held, isRestDay(d, settings.restDay));
      if (freezeUsed) await db.inventory.update(ME, touched({ freezes_held: inv.freezes_held - 1 }));
      const exists = await db.habit_days.get(row.id);
      if (exists) await db.habit_days.update(row.id, touched({ status }));
      else await db.habit_days.add({ ...row, status });
      await afterClosing(d);
    }
    await getOrCreateDay(day);
    const ach = await checkAchievements();
    return { pts: ach.pts, unlocked: ach.unlocked };
  });
}

/**
 * Testing aid: fills the 6 days before today as full days, awarded through the same rules,
 * so a streak milestone can be seen unlocking on a fresh device. Only works on an empty history.
 */
export async function addSampleHistory(): Promise<boolean> {
  return db.transaction('rw', HABIT_TABLES, async () => {
    const settings = await getSettings();
    const day = await today();
    if ((await db.habit_days.filter((d) => d.day < day).count()) > 0) return false;
    for (let i = 6; i >= 1; i--) {
      const d = addDays(day, -i);
      const row: HabitDay = { ...emptyDay(d), steps: settings.targets.steps, pushups_done: true, plank_done: true, pages_read: settings.targets.pages, status: 'full' };
      await db.habit_days.add(row);
      const ts = new Date(dayStart(d, ruleOf(settings)).getTime() + 14 * 3_600_000).toISOString();
      await appendLedger(reconcileAwards({ desired: desiredHabitAwards(row, settings.targets, d), existing: [], managedKinds: HABIT_KINDS, day: d, ts }));
    }
    await getOrCreateDay(day);
    return true;
  });
}
