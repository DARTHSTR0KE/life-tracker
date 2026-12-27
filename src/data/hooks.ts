import { targetArgs } from './targets';
import type { HabitTargets } from '../rules/habits';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { dayKey } from '../rules/day';
import { lastNight } from '../rules/myDay';
import { helpsOf, type Helps } from '../rules/tries';
import { eventPlan, withoutPlans, withoutTasks, type CalEvent, type EventPlan } from '../rules/calendar';
import { now } from './base';
import type { CalendarState } from './calendarState';
import { db, ME, type HabitDay, type Inventory, type Plan, type SpecialDay, type Task, type Slip, type TaskStep, type Try } from './db';
import { kept, type Read, type Reads } from './reads';
import { DEFAULT_SETTINGS, ruleOf, type Settings } from './settings';
import { firstDay, knownFresh } from './sync/fresh';

/** Re-renders every `ms` so time-based labels stay fresh. */
export function useNow(ms = 30_000): Date {
  const [t, setT] = useState(() => now());
  useEffect(() => {
    const id = setInterval(() => setT(now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return t;
}

/** A live read that starts from what it said last time, so screens don't flash their empty state. */
function useKept<K extends keyof Reads, F>(name: K, args: Parameters<Reads[K]>, first: F): Read<K> | F {
  const { run, last } = kept(name, args);
  return useLiveQuery(run, args, last === undefined ? first : last);
}

export function useSettings(): Settings {
  return useKept('settings', [], DEFAULT_SETTINGS);
}

export function useTodayKey(): string {
  const settings = useSettings();
  return dayKey(useNow(), ruleOf(settings));
}

/** Yesterday, between midnight and his sleep time ("Count for yesterday"), else null. */
export function useLastNight(): string | null {
  const settings = useSettings();
  const night = lastNight(useNow(), ruleOf(settings), settings.myDay);
  // After a fresh start there is no yesterday to count for.
  const since = useLiveQuery(async () => firstDay(await knownFresh(db), settings), [settings]);
  return night && since && night < since ? null : night;
}

export function useHabitDay(day: string): HabitDay | undefined {
  return useKept('habitDay', [day], undefined);
}

export function useBalances(): { xp: number; pts: number; weekPts: number } {
  return useKept('balances', [], { xp: 0, pts: 0, weekPts: 0 });
}

export function useInventory(): Inventory | undefined {
  return useLiveQuery(() => db.inventory.get(ME), []);
}

/** What this day asks for: his targets, or half of them after a break (rules/again.ts). */
export function useTargets(day: string): HabitTargets {
  const settings = useSettings();
  return useKept('targets', [day, ...targetArgs(settings)], settings.targets);
}

export function useStreakInfo(day: string): { streak: number; best: number; doneCount: number; repairable: string | null } {
  const settings = useSettings();
  const night = useLastNight();
  return useKept('streak', [day, ...targetArgs(settings), night && night < day ? night : ''], { streak: 0, best: 0, doneCount: 0, repairable: null });
}

export function useTasks(): Task[] {
  return useKept('tasks', [], []);
}

/** False until the tasks have been read for the first time, so an empty list means empty. */
export function useTasksRead(): boolean {
  return useKept('tasks', [], null) !== null;
}

const gone = <T extends { deleted_at?: string | null }>(row: T | null | undefined): T | null => (row && !row.deleted_at ? row : null);
/** undefined while it loads, null when there is no such task (an old link to a deleted one). */
export function useTask(id: string | null) {
  return useLiveQuery(async () => gone(id ? await db.tasks.get(id) : null), [id]);
}

export function useSteps(taskId: string | null): TaskStep[] {
  return useLiveQuery(
    async () => (taskId ? (await db.task_steps.where('task_id').equals(taskId).sortBy('sort_order')).filter((s) => !s.deleted_at) : []),
    [taskId],
    [],
  );
}

export function useAllSteps() {
  return useKept('steps', [], []);
}

export function useNotes() {
  return useKept('notes', [], []);
}

export function useRewards() {
  return useKept('rewards', [], []);
}

export function useLastRedemption() {
  return useLiveQuery(async () => {
    const all = await db.redemptions.toArray();
    const last = all.sort((a, b) => b.claimed_at.localeCompare(a.claimed_at))[0];
    if (!last) return null;
    const reward = await db.rewards.get(last.reward_id);
    return { ...last, name: reward?.name ?? '' };
  }, []);
}

export function useUnlocked(): Set<string> {
  const rows = useKept('achievements', [], []);
  return new Set(rows.map((r) => r.code));
}

export function useActiveFocus() {
  return useKept('focus', [], undefined);
}

/** When a clock was last started, running or not. */
export function useLastStart() {
  return useKept('lastStart', [], null);
}

export function useBooks() {
  return useKept('books', [], []);
}

export function useCurrentBook() {
  return useKept('currentBook', [], undefined);
}

/** When pages were last logged today, for "he is reading". */
export function useLastPagesAt(day: string): string | null {
  return useLiveQuery(
    async () => {
      const logs = await db.reading_logs.where('day').equals(day).filter((l) => !l.deleted_at && l.pages > 0).toArray();
      return logs.map((l) => l.updated_at).sort().at(-1) ?? null;
    },
    [day],
    null,
  );
}

/** Everything that ever slipped, with its answers. */
export function useSlips(): Slip[] {
  return useLiveQuery(() => db.slips.filter((s) => !s.deleted_at).toArray(), [], NO_SLIPS);
}
const NO_SLIPS: Slip[] = [];

/** What he tries or tried against a reason (rules/tries.ts). */
export function useTries(): Try[] {
  return useLiveQuery(() => db.tries.filter((t) => !t.deleted_at).toArray(), [], NO_TRIES);
}
const NO_TRIES: Try[] = [];
/** What all that is on does. */
export function useHelps(): Helps {
  const tries = useTries();
  return useMemo(() => helpsOf(tries), [tries]);
}

/** Every focus session (time tracking, Phase 4b). */
export function useFocusSessions() {
  return useLiveQuery(() => db.focus_sessions.filter((f) => !f.deleted_at).toArray(), [], []);
}

/** Every task ever made, done and deleted ones too (to name rows in the time view). */
export function useAllTaskTitles(): Map<string, string> {
  const rows = useLiveQuery(() => db.tasks.toArray(), [], []);
  return new Map(rows.map((t) => [t.id, t.title]));
}

/** Every special day that isn't deleted (Phase 7). */
export function useSpecialDays() {
  return useSpecialDaysLoading() ?? NO_DAYS;
}
const NO_DAYS: SpecialDay[] = [];

/** Undefined while loading, so screens don't flash their empty state. */
export function useSpecialDaysLoading() {
  return useKept('specialDays', [], undefined);
}

/** undefined while it loads, null when there is no such day. */
export function useSpecialDay(id: string | undefined) {
  return useLiveQuery(async () => gone(id ? await db.special_days.get(id) : null), [id]);
}

export function usePartnerNotes() {
  return useKept('partnerNotes', [], []);
}

/** True once it is sure that this book or game is not there (an old link, or just taken away). */
export function useGone(table: 'books' | 'games', id: string): boolean {
  return useLiveQuery(async () => !(await db[table].get(id)) || !!(await db[table].get(id))!.deleted_at, [table, id], false);
}

export function useGames() {
  return useKept('games', [], []);
}

/** Codes of the little secrets found so far. */
export function useSecrets(): Set<string> {
  return new Set(useSecretDays().keys());
}
/** The same, with when each was found. */
export function useSecretDays(): Map<string, string> {
  const rows = useKept('secrets', [], []);
  return useMemo(() => new Map(rows.map((r) => [r.code, r.found_at])), [rows]);
}

/** The game session timer that is running, if any. */
export function useRunningSession() {
  return useKept('session', [], undefined);
}

const NO_EVENTS: CalEvent[] = [];
/** Events from the calendars he picked, by time, without the ones that are his plans or tasks already. */
export function useCalendarEvents(): CalEvent[] {
  const events = useKept('events', [], undefined) ?? NO_EVENTS;
  const plans = usePlans();
  const tasks = useTasks();
  const { show } = useSettings().calendar;
  return useMemo(() => (events.length ? withoutTasks(withoutPlans(events.filter((e) => show[e.calendar] !== false), plans), tasks) : NO_EVENTS), [events, plans, tasks, show]);
}
/** The ones that are his plans or tasks ("event@begin"), for the phone's 15-minute job. */
export function useCalendarSkips(): string[] {
  const all = useKept('events', [], undefined) ?? NO_EVENTS;
  const left = useCalendarEvents();
  return useMemo(() => all.filter((e) => e.event_id && !left.includes(e)).map((e) => `${e.event_id}@${Date.parse(e.starts_at)}`), [all, left]);
}
/** The same events as the day sees them, with the scene their title asks for. */
export function useEventPlans(): EventPlan[] {
  const events = useCalendarEvents();
  const { scene } = useSettings().calendar;
  return useMemo(() => events.map((e) => eventPlan(e, scene)), [events, scene]);
}
/** Which calendars the phone has, and when it last read them (the laptop: sent them). Null: none yet. */
export function useCalendars(): CalendarState | null {
  return useKept('calendars', [], null);
}

const NO_PLANS: Plan[] = [];
/** Plans (trips and events), not deleted. */
export function usePlans(): Plan[] {
  return useKept('plans', [], undefined) ?? NO_PLANS;
}
