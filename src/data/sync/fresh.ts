// "Start fresh" (docs/FEATURE-ROUND-2.md § 9): which tables go, what is left of the rows that stay,
// and since when each table is fresh. The server does the same in supabase/migrations
// (lt_start_fresh, lt_refuse_old).
import { dayKey } from '../../rules/day';
import type { HabitDay, LifeDb } from '../db';
import { ruleOf, type Settings } from '../settings';
import { HABIT_FIELDS, type SyncedTable } from './tables';

/**
 * What he can clear as well: settings and hours, special days, partner notes, books and games, his own
 * treats. `progress` is the other way round: books and games keep their page and hours.
 * A series that stays on the shelf always keeps its chapter: he would never find his place again.
 */
export type FreshAlso = 'settings' | 'special' | 'notes' | 'shelf' | 'progress' | 'treats';
/** Per table, since when it is fresh (ISO). What was made before that is never taken again. */
export type FreshMap = Partial<Record<SyncedTable, string>>;

const DONE: readonly SyncedTable[] = ['habit_days', 'tasks', 'task_steps', 'brain_dump', 'focus_sessions', 'reading_logs', 'series_logs', 'game_sessions', 'ledger', 'inventory', 'redemptions', 'achievements', 'plans', 'secrets', 'day_facts', 'slips', 'tries'];
const ALSO: Record<FreshAlso, readonly SyncedTable[]> = { settings: ['profiles'], special: ['special_days'], notes: ['partner_notes'], shelf: ['books', 'games', 'series'], progress: [], treats: ['rewards'] };

/** The tables with a new "since". Books and games always: their old progress must not come back. */
export const freshTables = (also: readonly FreshAlso[]): SyncedTable[] => [...new Set([...DONE, 'books', 'games', ...also.flatMap((a) => ALSO[a])] as SyncedTable[])];

type AnyRow = Record<string, unknown> & { updated_at: string };
const later = (a: string, b: string) => (a > b ? a : b);
const justAfter = (iso: string) => new Date(Date.parse(iso) + 1).toISOString();

/** What is left of a row, or null when it goes. */
export function afterFresh<T extends AnyRow>(table: SyncedTable, row: T, also: readonly FreshAlso[], at: string): T | null {
  if (table === 'profiles') {
    const settings = (row.settings ?? {}) as Record<string, unknown>;
    const updated_at = later(at, justAfter(row.updated_at));
    // The look stays: it is what he sees while he does this.
    if (also.includes('settings')) return { ...row, settings: settings.theme ? { theme: settings.theme } : {}, created_at: at, updated_at };
    return { ...row, settings: { ...settings, nowPin: null, focusPaused: null, goodnightDay: null, liveEnded: null, passed: null, playLimit: null, reading: null, outing: null }, updated_at };
  }
  if (table === 'inventory') return { ...row, freezes_held: 0, freeze_slots: 2, double_xp_until: null, created_at: at, updated_at: at };
  if (DONE.includes(table) || also.some((a) => ALSO[a].includes(table))) return null;
  const again = { ...row, created_at: at, updated_at: later(at, row.updated_at) };
  // The page and the hours; that it was finished belongs to the time before.
  if (also.includes('progress') && (table === 'books' || table === 'games')) return { ...again, finished_at: null };
  if (table === 'books') return { ...again, status: 'want', current_page: 0, started_at: null, finished_at: null };
  if (table === 'games') return { ...again, status: 'backlog', hours_logged: 0, finished_at: null };
  return row;
}

const KEY = 'fresh';
/** Since when this device knows its tables are fresh. */
export async function knownFresh(db: LifeDb): Promise<FreshMap> {
  return ((await db.meta.get(KEY))?.value ?? {}) as FreshMap;
}
export const keepFresh = (db: LifeDb, map: FreshMap) => db.meta.put({ key: KEY, value: map });

/** Today's habits from before a fresh start: only what was ticked after it is left. */
export function ticksSince(row: HabitDay, since: string): HabitDay | null {
  const kept = HABIT_FIELDS.filter((f) => (row.field_at?.[f] ?? '') >= since);
  if (!kept.length) return null;
  const none = { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 };
  return {
    ...row,
    ...none,
    ...Object.fromEntries(kept.map((f) => [f, row[f]])),
    field_at: Object.fromEntries(kept.map((f) => [f, row.field_at![f]!])),
    steps_synced_at: kept.includes('steps') ? row.steps_synced_at : null,
    status: 'open',
    created_at: since,
  };
}

/** The first day after a fresh start, or ''. Days before it count for nothing. */
export function firstDay(map: FreshMap, settings: Pick<Settings, 'rolloverMin' | 'rolloverPast'>): string {
  return map.habit_days ? dayKey(map.habit_days, ruleOf(settings)) : '';
}
