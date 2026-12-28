/** Tables that sync to Supabase (same names locally and remotely). `meta` is device-only. */
export const SYNCED_TABLES = [
  'profiles',
  'habit_days',
  'tasks',
  'task_steps',
  'brain_dump',
  'focus_sessions',
  'books',
  'reading_logs',
  'series',
  'series_logs',
  'games',
  'game_sessions',
  'ledger',
  'inventory',
  'rewards',
  'redemptions',
  'achievements',
  'partner_notes',
  'special_days',
  'plans',
  'secrets',
  'day_facts',
  'slips',
  'tries',
] as const;

export type SyncedTable = (typeof SYNCED_TABLES)[number];

/** One row per user: local id is the fixed 'me', remote id is the user's id. */
export const SINGLETON_TABLES: readonly SyncedTable[] = ['profiles', 'inventory'];

const BASE_TS = ['created_at', 'updated_at', 'deleted_at'];

/** timestamptz columns, normalised to `Date#toISOString()` form when pulled so string comparisons hold. */
export const TIMESTAMP_COLUMNS: Record<SyncedTable, readonly string[]> = {
  profiles: BASE_TS,
  habit_days: [...BASE_TS, 'steps_synced_at'],
  tasks: [...BASE_TS, 'completed_at'],
  task_steps: BASE_TS,
  brain_dump: [...BASE_TS, 'sorted_at'],
  focus_sessions: [...BASE_TS, 'started_at'],
  books: [...BASE_TS, 'started_at', 'finished_at'],
  reading_logs: BASE_TS,
  series: [...BASE_TS, 'checked_at', 'finished_at'],
  series_logs: BASE_TS,
  games: [...BASE_TS, 'finished_at'],
  game_sessions: [...BASE_TS, 'started_at', 'ended_at'],
  ledger: [...BASE_TS, 'ts'],
  inventory: [...BASE_TS, 'double_xp_until'],
  rewards: BASE_TS,
  redemptions: [...BASE_TS, 'claimed_at'],
  achievements: [...BASE_TS, 'unlocked_at'],
  partner_notes: BASE_TS,
  special_days: [...BASE_TS, 'started_at'],
  plans: [...BASE_TS, 'left_at'],
  secrets: [...BASE_TS, 'found_at'],
  day_facts: BASE_TS,
  slips: BASE_TS,
  tries: BASE_TS,
};

/** numeric columns PostgREST may send as strings. */
export const NUMERIC_COLUMNS: Partial<Record<SyncedTable, readonly string[]>> = {
  games: ['hltb_main_hours', 'plus_hours', 'all_hours', 'est_hours', 'hours_logged'],
  series: ['chapter', 'chapters_out', 'source_out'],
  series_logs: ['chapters'],
};

/** Habit fields merged one by one (see merge.ts and the lt_habit_merge trigger). */
export const HABIT_FIELDS = ['steps', 'pushups_done', 'plank_done', 'pages_read'] as const;
