import { addDays, dayStart } from '../rules/day';
import { stepsAfterReading } from '../rules/health';
import { desiredHabitAwards, HABIT_KINDS, habitsDoneCount } from '../rules/habits';
import { reconcileAwards } from '../rules/ledger';
import { xpMultiplier } from '../rules/levels';
import { isComeback, settleStatus } from '../rules/streak';
import { checkAchievements, closedDayRecords } from './achievementsRepo';
import { appendLedger, getInventory, getSettings, newRow, now, today, touched } from './base';
import { db, ME, type HabitDay } from './db';
import { ruleOf } from './settings';
import { ids } from './sync/ids';
import { NOTHING, type Moment, type Outcome } from './outcome';

const HABIT_TABLES = [db.habit_days, db.ledger, db.inventory, db.achievements, db.profiles, db.tasks, db.books, db.games, db.game_sessions, db.reading_logs];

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
 * Today is never closed. Another device whose day ended earlier (an older app, or a day start it has
 * not heard about yet) may have closed it: open it again, and give back a freeze it used.
 */
async function reopenToday(day: string): Promise<void> {
  const row = await db.habit_days.where('day').equals(day).first();
  if (!row || row.status === 'open') return;
  await db.habit_days.update(row.id, touched({ status: 'open' }));
  if (row.status !== 'frozen') return;
  const inv = await getInventory();
  if (inv.freezes_held < inv.freeze_slots) await db.inventory.update(ME, touched({ freezes_held: inv.freezes_held + 1 }));
}

/** Where a steps value came from: typed by hand, or read from Health Connect at `at` (ISO). */
export type StepsFrom = { source: 'manual' } | { source: 'health_connect'; at: string };

/** A Health Connect reading of today's steps (never lowers them; a manual entry stays until passed). */
export function applyHealthSteps(steps: number, at: Date): Promise<Outcome> {
  return updateToday({ steps }, { source: 'health_connect', at: at.toISOString() });
}

export type HabitPatch = Partial<Pick<HabitDay, 'steps' | 'pushups_done' | 'plank_done' | 'pages_read'>>;

/**
 * Change today's habits (tick, untick, steps, pages) and bring the ledger in line:
 * new awards are granted, ones that no longer apply are reversed. Only today can change.
 */
export async function updateToday(patch: HabitPatch, from: StepsFrom = { source: 'manual' }): Promise<Outcome> {
  return db.transaction('rw', HABIT_TABLES, async () => {
    const settings = await getSettings();
    const day = await today();
    await reopenToday(day);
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
    const before = habitsDoneCount(row, settings.targets);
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
    if (clean.pages_read !== undefined) await logPages(day, clean.pages_read);

    const existing = await db.ledger.where('day').equals(day).toArray();
    const inv = await getInventory();
    const drafts = reconcileAwards({
      desired: desiredHabitAwards(next, settings.targets, day),
      existing,
      managedKinds: HABIT_KINDS,
      day,
      ts: now().toISOString(),
      xpMultiplier: xpMultiplier(now(), inv.double_xp_until),
    });
    const delta = await appendLedger(drafts);
    const after = habitsDoneCount(next, settings.targets);
    const ach = await checkAchievements();

    let moment: Moment | null = null;
    if (after > before) {
      const records = await closedDayRecords();
      moment = after === 4 ? 'full_day' : isComeback(records, day, after) && before < 3 ? 'comeback' : 'win';
    }
    return { xp: delta.xp, pts: delta.pts + ach.pts, unlocked: ach.unlocked, moment };
  });
}

async function logPages(day: string, pages: number): Promise<void> {
  const log = await db.reading_logs.where('day').equals(day).filter((l) => l.book_id === null).first();
  if (log) await db.reading_logs.update(log.id, touched({ pages }));
  else await db.reading_logs.add({ ...newRow(), id: ids.readingLog(day, null), book_id: null, day, pages });
}

/**
 * Close every day that has ended: done / full / frozen (freeze used automatically) / missed.
 * Days the app was never opened count as 0 of 4. Safe to call often.
 */
export async function settleDays(): Promise<Outcome> {
  return db.transaction('rw', HABIT_TABLES, async () => {
    const settings = await getSettings();
    const day = await today();
    await reopenToday(day);
    const open = await db.habit_days.where('status').equals('open').toArray();
    const all = await db.habit_days.orderBy('day').keys();
    const lastKnown = (all as string[]).filter((d) => d < day).pop();

    const toClose = new Map<string, HabitDay>();
    for (const r of open) if (r.day < day) toClose.set(r.day, r);
    if (lastKnown) {
      for (let d = addDays(lastKnown, 1); d < day; d = addDays(d, 1)) {
        if (!toClose.has(d)) toClose.set(d, emptyDay(d));
      }
    }
    if (toClose.size === 0) {
      await getOrCreateDay(day);
      return NOTHING;
    }

    const inv = await getInventory();
    let freezes = inv.freezes_held;
    let softDay = false;
    for (const d of [...toClose.keys()].sort()) {
      const row = toClose.get(d)!;
      const { status, freezeUsed } = settleStatus(habitsDoneCount(row, settings.targets), freezes);
      if (freezeUsed) freezes -= 1;
      if (status === 'missed' || status === 'frozen') softDay = true;
      const exists = await db.habit_days.get(row.id);
      if (exists) await db.habit_days.update(row.id, touched({ status }));
      else await db.habit_days.add({ ...row, status });
    }
    if (freezes !== inv.freezes_held) await db.inventory.update(ME, touched({ freezes_held: freezes }));
    await getOrCreateDay(day);
    const ach = await checkAchievements();
    return { xp: 0, pts: ach.pts, unlocked: ach.unlocked, moment: softDay ? 'miss' : null };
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

/** Testing aid: wipe everything on this device. */
export async function resetLocalData(): Promise<void> {
  await db.delete();
  try {
    localStorage.clear();
  } catch {
    /* ignore */
  }
}
