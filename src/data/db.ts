import type { Aim } from '../rules/media';
import type { Mood, Pace } from '../rules/liked';
import Dexie, { type EntityTable } from 'dexie';
import type { Quadrant } from '../rules/config';
import type { DayStatus } from '../rules/streak';
import type { TaskList, TaskStatus } from '../rules/tasks';
import type { LedgerEntry } from '../rules/types';
import type { PartnerGroup } from '../rules/partner';
import type { CalEvent } from '../rules/calendar';
import type { SeriesKind, SeriesStatus } from '../rules/comics';
import type { FactKind } from '../rules/dayFacts';
import type { Enough, Wait } from '../rules/mentor';
import type { GoingBy, PlanKind } from '../rules/planKinds';
import type { SlipEasier, SlipReason } from '../rules/slips';
import type { Verdict } from '../rules/tries';
import type { Who } from '../rules/who';
import type { ReminderSpec, SpecialKind } from '../rules/notify';
import type { Settings } from './settings';
import { ledgerKey } from '../rules/ledger';
import { RULES } from '../rules/config';
import { ids } from './sync/ids';
import { installTracking, markRemote } from './sync/track';
import { HABIT_FIELDS } from './sync/tables';

/** Columns every synced table has (see docs/DATA-MODEL.md). user_id is null until the first sync. */
export interface Row {
  id: string;
  user_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  /** Device only: 1 = changed here and not yet pushed (the outbox). Set by sync/track.ts. */
  _dirty?: 0 | 1;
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
  /** When each habit last changed (ISO), for the field-by-field merge between devices. */
  field_at?: Partial<Record<'steps' | 'pushups_done' | 'plank_done' | 'pages_read', string>>;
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
  /** The day it is planned for on the route ("Plan the day"), or null. */
  plan_day: string | null;
  /** 'HH:MM' India time on that day, or null for "Whenever". */
  plan_time: string | null;
  /** Made from a calendar event: which, and when that was as last seen (rules/calendar.ts). */
  calendar_event: string | null;
  calendar_event_at: string | null;
  /** What happens if it waits, and who is waiting (rules/mentor.ts). */
  wait: Wait | null;
  wait_who: string | null;
  /** The finish line he chose. */
  enough: Enough | null;
  /** "Something came up": when it comes back (ISO), and the line where he was. */
  hold_at: string | null;
  hold_line: string | null;
  /** "Keep reminding me": three times, ten minutes apart, when nothing is answered. */
  remind_again: boolean;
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

/** A note about your partner (Phase 4b): likes, loves, enjoys, gift ideas or a free note. */
export interface PartnerNote extends Row {
  category: PartnerGroup;
  text: string;
}

/** One stop of a date day's plan ("11:00 Brunch at the café"). */
export interface PlanStop {
  id: string;
  /** "HH:MM", or null when not timed yet. */
  time: string | null;
  title: string;
  place: string;
  /** For a film: tickets booked (null when it doesn't apply). */
  tickets?: boolean | null;
  /** Ticked off on the day. */
  done?: boolean;
}

/** A trip or event on one or more days (Today, the day list, the month view). No points. */
export interface Plan extends Row {
  title: string;
  start_date: string;
  end_date: string | null;
  /** 'HH:MM' India time, or null for all day. */
  time: string | null;
  place: string | null;
  /** Null on a plan from before kinds existed: read it with `kindOf`. */
  kind: PlanKind | null;
  going_by: GoingBy | null;
  /** 'HH:MM': the way back, or when it ends. */
  end_time: string | null;
  /** 'HH:MM': leave home at. */
  leave_at: string | null;
  /** Null: just me. "{partner}", "friends" or a name. */
  with_name: string | null;
  /** Gym: every week. */
  repeat_weekly: boolean;
  /** Null: no bag list. */
  bag: BagItem[] | null;
  /** "On my way" was tapped. */
  left_at: string | null;
  /** Goes to this phone calendar (its key), or null: not in a calendar. */
  calendar: string | null;
  /** The event the app made there. */
  calendar_event: string | null;
  /** Who goes along; null: not said (read it with rules/who.ts). */
  who: Who | null;
  /** Minutes on the way. */
  travel_min: number | null;
  /** What happens on it, stop by stop; null: nothing said. */
  stops: PlanStop[] | null;
  /** Tickets booked; null: not asked. */
  tickets: boolean | null;
}
export interface BagItem {
  id: string;
  title: string;
  done: boolean;
}

/** A special day (docs/RULES.md "Special days"). Changes no points or streaks. */
export interface SpecialDay extends Row {
  kind: SpecialKind;
  group: 'partner' | 'family' | 'friend' | 'anniversary' | null;
  /** One-off date, or null for yearly days (month + day). */
  date: string | null;
  month: number | null;
  day: number | null;
  since_year: number | null;
  repeat_yearly: boolean;
  all_day: boolean;
  /** "HH:MM" (movie nights). */
  time: string | null;
  /** "{partner}" is replaced by the partner's name. */
  title: string;
  /** Who with; null means the partner. */
  with_name: string | null;
  film: string | null;
  /** null = the kind's default reminders. */
  reminders: ReminderSpec[] | null;
  plan: PlanStop[];
  plan_final: boolean;
  started_at: string | null;
  /** Movie nights: watched apart (two rooms) instead of together. */
  apart: boolean;
  /** Who goes along; null: not said (read it with rules/who.ts). */
  who: Who | null;
  /** Minutes on the way to the first stop. */
  travel_min: number | null;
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
  /** How it was, said when it is finished (rules/liked.ts); null: not said. */
  mood: Mood | null;
  pace: Pace | null;
}

export interface ReadingLog extends Row {
  book_id: string | null;
  day: string;
  pages: number;
}

/** A manga, manhwa or comic he follows (rules/comics.ts). Not a book: it goes on, and he follows many. */
export interface Series extends Row {
  title: string;
  author: string | null;
  kind: SeriesKind;
  /** Where it was looked up ('mangaupdates', 'anilist', 'comicvine') and its number there; null: typed in. */
  source: string | null;
  source_id: string | null;
  cover_url: string | null;
  /** Read up to here. */
  chapter: number;
  /** The newest one out, as far as anybody knows; he can change it. */
  chapters_out: number | null;
  /** The newest one the look-up has named. */
  source_out: number | null;
  out_day: string | null;
  /** 1 Monday to 7 Sunday; null: no fixed day. */
  weekday: number | null;
  ended: boolean;
  status: SeriesStatus;
  /** Where he reads it: his own address, https only. */
  link: string | null;
  tell: boolean;
  checked_at: string | null;
  finished_at: string | null;
}

/** Chapters read here: one row for each tap. */
export interface SeriesLog extends Row {
  series_id: string;
  day: string;
  chapters: number;
  pages: number;
}

export interface Game extends Row {
  igdb_id: number | null;
  title: string;
  cover_url: string | null;
  platform: string;
  hltb_main_hours: number | null;
  /** The story and extras, and everything there is. */
  plus_hours: number | null;
  all_hours: number | null;
  /** What he plays for; null: the story. */
  aim: Aim | null;
  est_hours: number | null;
  status: 'backlog' | 'playing' | 'finished';
  hours_logged: number;
  finished_at: string | null;
  mood: Mood | null;
  pace: Pace | null;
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

/** A little secret you found (Phase 8). Once per account; worth no points. */
export interface Secret extends Row {
  code: string;
  found_at: string;
}

/** What a day was like (rules/dayFacts.ts): one value per day and kind. */
export interface DayFact extends Row {
  day: string;
  kind: FactKind;
  value: string;
}

/** A task that slipped from the day it was meant for (rules/slips.ts), and how it was at that moment. */
export interface Slip extends Row {
  task_id: string;
  day: string;
  /** Null until he taps one. */
  reason: SlipReason | null;
  easier: SlipEasier | null;
  /** The how-manieth time for this task. */
  nth: number;
  title: string;
  list: TaskList;
  est_min: number | null;
  had_steps: boolean;
  plan_time: string | null;
  /** A date, 'someday', or null. */
  moved_to: string | null;
}

/** An idea he tries for a while against a reason. */
export interface Try extends Row {
  idea: string;
  reason: string;
  own_words: string | null;
  started_on: string;
  ends_on: string;
  verdict: Verdict | null;
  before: number | null;
  after: number | null;
}

/** Device-only state (not synced). */
export interface Meta {
  key: string;
  value: unknown;
}

/** Fields added in later versions, for rows from an older device, backup or local database. */
export function fillNewFields(table: string, row: object): void {
  const r = row as Record<string, unknown>;
  if (table === 'tasks') {
    for (const f of ['plan_day', 'plan_time', 'calendar_event', 'calendar_event_at', 'wait', 'wait_who', 'enough', 'hold_at', 'hold_line']) r[f] ??= null;
    r.remind_again ??= false;
  }
  if (table === 'books') for (const f of ['mood', 'pace']) r[f] ??= null;
  if (table === 'games') for (const f of ['plus_hours', 'all_hours', 'aim', 'mood', 'pace']) r[f] ??= null;
  if (table === 'special_days') {
    r.apart ??= false;
    r.who ??= null;
    r.travel_min ??= null;
  }
  if (table === 'plans') {
    for (const f of ['kind', 'going_by', 'end_time', 'leave_at', 'with_name', 'bag', 'left_at', 'calendar', 'calendar_event', 'who', 'travel_min', 'stops', 'tickets']) r[f] ??= null;
    r.repeat_weekly ??= false;
  }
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
  series!: EntityTable<Series, 'id'>;
  series_logs!: EntityTable<SeriesLog, 'id'>;
  games!: EntityTable<Game, 'id'>;
  game_sessions!: EntityTable<GameSession, 'id'>;
  ledger!: EntityTable<LedgerRow, 'id'>;
  inventory!: EntityTable<Inventory, 'id'>;
  rewards!: EntityTable<Reward, 'id'>;
  redemptions!: EntityTable<Redemption, 'id'>;
  achievements!: EntityTable<Achievement, 'id'>;
  partner_notes!: EntityTable<PartnerNote, 'id'>;
  special_days!: EntityTable<SpecialDay, 'id'>;
  plans!: EntityTable<Plan, 'id'>;
  secrets!: EntityTable<Secret, 'id'>;
  day_facts!: EntityTable<DayFact, 'id'>;
  slips!: EntityTable<Slip, 'id'>;
  tries!: EntityTable<Try, 'id'>;
  /** From the phone's calendar. Not synced like the rest: see calendarSync.ts. */
  calendar_events!: EntityTable<CalEvent, 'id'>;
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
    // v3 (Phase 2): the outbox flag on every synced table, and stable ids for rows that must be
    // the same on every device (habit days, ledger rows, unlocks, reading logs, default rewards).
    this.version(3)
      .stores({
        profiles: 'id, _dirty',
        habit_days: 'id, &day, status, _dirty',
        tasks: 'id, list, status, _dirty',
        task_steps: 'id, task_id, _dirty',
        brain_dump: 'id, _dirty',
        focus_sessions: 'id, task_id, _dirty',
        books: 'id, status, _dirty',
        reading_logs: 'id, day, _dirty',
        games: 'id, status, _dirty',
        game_sessions: 'id, game_id, _dirty',
        ledger: 'id, day, kind, &[kind+ref_type+ref_id+day], _dirty',
        inventory: 'id, _dirty',
        rewards: 'id, _dirty',
        redemptions: 'id, _dirty',
        achievements: 'id, &code, _dirty',
      })
      .upgrade(async (tx) => {
        markRemote(tx);
        const rekey = async <T extends Row>(name: string, idFor: (r: T) => string, fix: (r: T) => T = (r) => r) => {
          const rows = (await tx.table(name).toArray()) as T[];
          const pairs = rows.map((r) => [r, idFor(r)] as const);
          const byId = new Map<string, T>();
          for (const [r, id] of pairs) byId.set(id, { ...fix(r), id, _dirty: 1 });
          await tx.table(name).clear();
          await tx.table(name).bulkAdd([...byId.values()]);
          return new Map(pairs.map(([r, id]) => [r.id, id]));
        };
        await rekey<HabitDay>('habit_days', (r) => ids.habitDay(r.day), (r) => ({
          ...r,
          field_at: r.field_at ?? Object.fromEntries(HABIT_FIELDS.filter((f) => r[f]).map((f) => [f, r.updated_at])),
        }));
        await rekey<LedgerRow>('ledger', (r) => ids.ledger(ledgerKey(r)));
        await rekey<Achievement>('achievements', (r) => ids.achievement(r.code));
        await rekey<ReadingLog>('reading_logs', (r) => ids.readingLog(r.day, r.book_id));
        const defaults = new Set<string>(RULES.defaultRewards.map((r) => r.name));
        const seen = new Set<string>();
        const rewardIds = await rekey<Reward>('rewards', (r) => {
          if (r.id === ids.reward(r.name) || !defaults.has(r.name) || seen.has(r.name)) return r.id;
          seen.add(r.name);
          return ids.reward(r.name);
        });
        await tx
          .table('redemptions')
          .toCollection()
          .modify((r: Redemption) => {
            r.reward_id = rewardIds.get(r.reward_id) ?? r.reward_id;
          });
        for (const name of ['profiles', 'tasks', 'task_steps', 'brain_dump', 'focus_sessions', 'books', 'games', 'game_sessions', 'inventory', 'redemptions']) {
          await tx.table(name).toCollection().modify((r: Row) => {
            r._dirty = 1;
          });
        }
      });
    // v4 (Phase 4b): notes about your partner.
    this.version(4).stores({ partner_notes: 'id, category, _dirty' });
    // v5 (Phase 7): special days.
    this.version(5).stores({ special_days: 'id, kind, date, _dirty' });
    // v6: plans (trips and events).
    this.version(6).stores({ plans: 'id, start_date, _dirty' });
    // v7 (Phase 8): a day and time for tasks, movie nights apart, and secrets found. The new
    // fields are the server's defaults, so nothing needs pushing again.
    this.version(7)
      .stores({ secrets: 'id, &code, _dirty' })
      .upgrade(async (tx) => {
        markRemote(tx);
        for (const name of ['tasks', 'special_days'] as const) await tx.table(name).toCollection().modify((r: Row) => fillNewFields(name, r));
      });
    // v8 (Phase 9): what kind of plan, the way back, who with, the bag list and its calendar event.
    this.version(8)
      .stores({})
      .upgrade(async (tx) => {
        markRemote(tx);
        await tx.table('plans').toCollection().modify((r: Row) => fillNewFields('plans', r));
      });
    // v9: events from the phone's calendars. A copy that is read again and again, never backed up.
    this.version(9).stores({ calendar_events: 'id, starts_at' });
    // v10 (Phase 11): the calendar event a task was made from.
    this.version(10)
      .stores({})
      .upgrade(async (tx) => {
        markRemote(tx);
        await tx.table('tasks').toCollection().modify((r: Row) => fillNewFields('tasks', r));
      });
    // v11 (Phase 12): what a day was like, what slipped and what he tries; who goes along.
    this.version(11)
      .stores({ day_facts: 'id, &[day+kind], kind, _dirty', slips: 'id, task_id, day, _dirty', tries: 'id, _dirty' })
      .upgrade(async (tx) => {
        markRemote(tx);
        for (const name of ['plans', 'special_days'] as const) await tx.table(name).toCollection().modify((r: Row) => fillNewFields(name, r));
      });
    // v12 (Phase 12): what the mentor knows about a task, and the words on a plan.
    this.version(12)
      .stores({})
      .upgrade(async (tx) => {
        markRemote(tx);
        for (const name of ['tasks', 'plans'] as const) await tx.table(name).toCollection().modify((r: Row) => fillNewFields(name, r));
      });
    // v13 (Round 3): manga, manhwa and comics.
    this.version(13).stores({ series: 'id, status, _dirty', series_logs: 'id, series_id, day, _dirty' });
    // v14 (Round 4): keep reminding me, three lengths of a game, and how a book or game was.
    this.version(14)
      .stores({})
      .upgrade(async (tx) => {
        markRemote(tx);
        for (const name of ['tasks', 'books', 'games'] as const) await tx.table(name).toCollection().modify((r: Row) => fillNewFields(name, r));
      });
    installTracking(this);
  }
}

export const db = new LifeDb();

/** Fixed ids for the single-row tables on this device. */
export const ME = 'me';
