import Dexie, { type EntityTable } from 'dexie';
import type { Quadrant } from '../rules/config';
import type { DayStatus } from '../rules/streak';
import type { TaskList, TaskStatus } from '../rules/tasks';
import type { LedgerEntry } from '../rules/types';
import type { Settings } from './settings';

/** Columns every synced table has (see docs/DATA-MODEL.md). user_id is null until sign-in (Phase 2). */
export interface Row {
  id: string;
  user_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Profile extends Row {
  settings: Partial<Settings>;
}

export interface HabitDay extends Row {
  day: string;
  steps: number;
  steps_source: 'health_connect' | 'manual';
  steps_synced_at: string | null;
  pushups_done: boolean;
  plank_done: boolean;
  pages_read: number;
  status: DayStatus;
}

export interface Task extends Row {
  list: TaskList;
  quadrant: Quadrant;
  title: string;
  estimate_min: number | null;
  due_date: string | null;
  status: TaskStatus;
  sort_order: number;
  completed_at: string | null;
  actual_min: number | null;
}

export interface TaskStep extends Row {
  task_id: string;
  title: string;
  done: boolean;
  sort_order: number;
  /** Optional time chip: 2, 5, 10, 15 or 25 min. */
  est_min: number | null;
}

export interface BrainDumpNote extends Row {
  text: string;
  sorted_at: string | null;
}

export interface FocusSession extends Row {
  task_id: string | null;
  started_at: string;
  planned_min: number;
  actual_min: number | null;
  completed: boolean;
}

export interface Book extends Row {
  title: string;
  author: string | null;
  isbn: string | null;
  ol_key: string | null;
  cover_url: string | null;
  pages_total: number | null;
  status: 'want' | 'reading' | 'finished';
  current_page: number;
  started_at: string | null;
  finished_at: string | null;
}

export interface ReadingLog extends Row {
  book_id: string | null;
  day: string;
  pages: number;
}

export interface Game extends Row {
  igdb_id: number | null;
  title: string;
  cover_url: string | null;
  platform: string;
  hltb_main_hours: number | null;
  est_hours: number | null;
  status: 'backlog' | 'playing' | 'finished';
  hours_logged: number;
  finished_at: string | null;
}

export interface GameSession extends Row {
  game_id: string;
  started_at: string;
  ended_at: string | null;
  minutes: number | null;
}

export interface LedgerRow extends LedgerEntry, Row {}

export interface Inventory extends Row {
  freezes_held: number;
  freeze_slots: number;
  double_xp_until: string | null;
}

export interface Reward extends Row {
  name: string;
  cost: number;
  active: boolean;
  sort_order: number;
}

export interface Redemption extends Row {
  reward_id: string;
  cost: number;
  claimed_at: string;
}

export interface Achievement extends Row {
  code: string;
  unlocked_at: string;
}

/** Device-only state (not synced). */
export interface Meta {
  key: string;
  value: unknown;
}

export class LifeDb extends Dexie {
  profiles!: EntityTable<Profile, 'id'>;
  habit_days!: EntityTable<HabitDay, 'id'>;
  tasks!: EntityTable<Task, 'id'>;
  task_steps!: EntityTable<TaskStep, 'id'>;
  brain_dump!: EntityTable<BrainDumpNote, 'id'>;
  focus_sessions!: EntityTable<FocusSession, 'id'>;
  books!: EntityTable<Book, 'id'>;
  reading_logs!: EntityTable<ReadingLog, 'id'>;
  games!: EntityTable<Game, 'id'>;
  game_sessions!: EntityTable<GameSession, 'id'>;
  ledger!: EntityTable<LedgerRow, 'id'>;
  inventory!: EntityTable<Inventory, 'id'>;
  rewards!: EntityTable<Reward, 'id'>;
  redemptions!: EntityTable<Redemption, 'id'>;
  achievements!: EntityTable<Achievement, 'id'>;
  meta!: EntityTable<Meta, 'key'>;

  constructor(name = 'life-tracker') {
    super(name);
    this.version(1).stores({
      profiles: 'id',
      habit_days: 'id, &day, status',
      tasks: 'id, list, status',
      task_steps: 'id, task_id',
      brain_dump: 'id',
      focus_sessions: 'id, task_id',
      books: 'id, status',
      reading_logs: 'id, day',
      games: 'id, status',
      game_sessions: 'id, game_id',
      ledger: 'id, day, kind, &[kind+ref_type+ref_id+day]',
      inventory: 'id',
      rewards: 'id',
      redemptions: 'id',
      achievements: 'id, &code',
      meta: 'key',
    });
    // v2 (Phase 1b): steps get an optional time chip.
    this.version(2)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('task_steps')
          .toCollection()
          .modify((st: Partial<TaskStep>) => {
            if (st.est_min === undefined) st.est_min = null;
          }),
      );
  }
}

export const db = new LifeDb();

/** Fixed ids for the single-row tables on this device. */
export const ME = 'me';
