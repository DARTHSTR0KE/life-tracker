import { seriesOf } from '../rules/meetings';
import { targetArgs } from './targets';
import type { HabitTargets } from '../rules/habits';
import { useLiveQuery } from 'dexie-react-hooks';
import type { FactKind } from '../rules/dayFacts';
import { factOf } from './factsRepo';
import { useEffect, useMemo, useState } from 'react';
import { dayKey } from '../rules/day';
import { lastNight } from '../rules/myDay';
import { helpsOf, type Helps } from '../rules/tries';
import { eventPlan, withoutPlans, withoutTasks, type CalEvent, type EventPlan } from '../rules/calendar';
import { now } from './base';
import type { CalendarState } from './calendarState';
import { db, ME, type Series, type BrainDumpNote, type HabitDay, type Inventory, type PartnerNote, type Plan, type Reward, type SpecialDay, type Task, type Slip, type TaskStep, type Try } from './db';
import { plainDays, plainPlan, plainTitle } from '../rules/onlyMine';
import { partnerName } from '../rules/partner';
import { useHidden } from './onlyMine';
import { kept, type Read, type Reads } from './reads';
import { forMe } from '../rules/meetings';
import { lunches, type Lunches } from '../rules/lunch';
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

/** While "Only my own things" is on: the name nothing may say (rules/onlyMine.ts). Else null. */
export function useHiddenName(): string | null {
  const hidden = useHidden();
  const name = partnerName(useSettings().partnerName);
  return hidden ? name : null;
}
/** Every row the screens get passes here: as it is, or as anyone may see it. The same rows give the same answer. */
function useView<T>(rows: T, plain: (rows: NonNullable<T>, name: string) => T): T {
  const name = useHiddenName();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (name === null || rows === undefined || rows === null ? rows : plain(rows!, name)), [rows, name]);
}
const plainTask = <T extends Task>(t: T, name: string): T => ({
  ...t, title: plainTitle(t.title, name, { none: 'A task' }), wait_who: t.wait_who && (plainTitle(t.wait_who, name, { none: '' }) || null), hold_line: t.hold_line && plainTitle(t.hold_line, name, { none: '' }),
});
const plainSteps = (steps: TaskStep[], name: string) => steps.map((s) => ({ ...s, title: plainTitle(s.title, name, { none: 'A step' }) }));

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

export function useBalances(): { pts: number; earned: number; weekPts: number } {
  return useKept('balances', [], { pts: 0, earned: 0, weekPts: 0 });
}

export function useInventory(): Inventory | undefined {
  return useLiveQuery(() => db.inventory.get(ME), []);
}

/** What this day asks for: his targets, or half of them after a break (rules/again.ts). */
export function useTargets(day: string): HabitTargets {
  const settings = useSettings();
  return useKept('targets', [day, ...targetArgs(settings)], settings.targets);
}

export function useStreakInfo(day: string): { streak: number; best: number; doneCount: number; back: { day: string; days: number } | null } {
  const settings = useSettings();
  const night = useLastNight();
  return useKept('streak', [day, ...targetArgs(settings), night && night < day ? night : ''], { streak: 0, best: 0, doneCount: 0, back: null });
}

export function useTasks(): Task[] {
  return useView(useAllTasks(), (rows, name) => rows.map((t) => plainTask(t, name)));
}
const NO_TASKS: Task[] = [];
/** With every word in them; only for what nobody sees. */
const useAllTasks = (): Task[] => useKept('tasks', [], NO_TASKS);

/** False until the tasks have been read for the first time, so an empty list means empty. */
export function useTasksRead(): boolean {
  return useKept('tasks', [], null) !== null;
}

const gone = <T extends { deleted_at?: string | null }>(row: T | null | undefined): T | null => (row && !row.deleted_at ? row : null);
/** undefined while it loads, null when there is no such task (an old link to a deleted one). */
export function useTask(id: string | null) {
  return useView(useLiveQuery(async () => gone(id ? await db.tasks.get(id) : null), [id]), plainTask);
}

export function useSteps(taskId: string | null): TaskStep[] {
  const steps = useLiveQuery(async () => (taskId ? (await db.task_steps.where('task_id').equals(taskId).sortBy('sort_order')).filter((s) => !s.deleted_at) : []), [taskId], NO_STEPS);
  return useView(steps, plainSteps);
}
const NO_STEPS: TaskStep[] = [];

export function useAllSteps() {
  return useView(useKept('steps', [], NO_STEPS), plainSteps);
}

export function useNotes(): BrainDumpNote[] {
  return useView(useKept('notes', [], NO_NOTES), (rows, name) => rows.map((n) => ({ ...n, text: plainTitle(n.text, name, { none: 'A note' }) })));
}
const NO_NOTES: BrainDumpNote[] = [];

export function useRewards(): Reward[] {
  return useView(useKept('rewards', [], NO_REWARDS), (rows, name) => rows.map((r) => ({ ...r, name: plainTitle(r.name, name, { none: 'A treat' }) })));
}
const NO_REWARDS: Reward[] = [];

export function useLastRedemption() {
  const last = useLiveQuery(async () => {
    const all = await db.redemptions.toArray();
    const last = all.sort((a, b) => b.claimed_at.localeCompare(a.claimed_at))[0];
    if (!last) return null;
    const reward = await db.rewards.get(last.reward_id);
    return { ...last, name: reward?.name ?? '' };
  }, []);
  return useView(last, (r, name) => ({ ...r!, name: plainTitle(r!.name, name, { none: 'A treat' }) }));
}

export function useUnlocked(): Set<string> {
  const rows = useKept('achievements', [], []);
  return new Set(rows.map((r) => r.code));
}

export function useActiveFocus() {
  return useView(useKept('focus', [], undefined), (f, name) => ({ ...f, title: plainTitle(f.title, name, { none: 'A task' }) }));
}

/** When a clock was last started, running or not. */
export function useLastStart() {
  return useKept('lastStart', [], null);
}

export function useBooks() {
  return useKept('books', [], []);
}

/** Manga, manhwa and comics, all of them. */
export function useSeries(): Series[] {
  return useKept('series', [], NO_SERIES);
}
const NO_SERIES: Series[] = [];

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
  return useView(useLiveQuery(() => db.slips.filter((s) => !s.deleted_at).toArray(), [], NO_SLIPS), (rows, name) => rows.map((s) => ({ ...s, title: plainTitle(s.title, name, { none: 'A task' }) })));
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
  const rows = useView(useLiveQuery(() => db.tasks.toArray(), [], NO_TASKS), (all, name) => all.map((t) => plainTask(t, name)));
  return new Map(rows.map((t) => [t.id, t.title]));
}

/** Every special day that isn't deleted (Phase 7). */
export function useSpecialDays() {
  return useSpecialDaysLoading() ?? NO_DAYS;
}
const NO_DAYS: SpecialDay[] = [];

/** Undefined while loading, so screens don't flash their empty state. */
export function useSpecialDaysLoading(): SpecialDay[] | undefined {
  return useView(useKept('specialDays', [], undefined), plainDays);
}
/** All of them, also while only his own things show: for the times of their reminders, never for their words. */
export const useEveryDay = (): SpecialDay[] => useKept('specialDays', [], undefined) ?? NO_DAYS;

/** undefined while it loads, null when there is no such day. */
export function useSpecialDay(id: string | undefined): SpecialDay | null | undefined {
  return useView(useLiveQuery(async () => gone(id ? await db.special_days.get(id) : null), [id]), (d, name) => plainDays([d], name)[0] ?? null);
}

export function usePartnerNotes(): PartnerNote[] {
  return useView(useKept('partnerNotes', [], NO_ABOUT), () => NO_ABOUT);
}
const NO_ABOUT: PartnerNote[] = [];

/** True once it is sure that this book, game or series is not there (an old link, or just taken away). */
export function useGone(table: 'books' | 'games' | 'series', id: string): boolean {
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
const NO_KINDS: ReadonlySet<string> = new Set();
/** "I was there" and "Not for me": the kinds of the day's facts (rules/meetings.ts). */
export function useEventFacts(): ReadonlySet<string> {
  const kinds = useLiveQuery(async () => (await db.day_facts.where('kind').startsWithAnyOf('met:', 'notme:').toArray()).filter((f) => !f.deleted_at).map((f) => f.kind as string).sort().join(' '), [], '');
  return useMemo(() => (kinds ? new Set(kinds.split(' ')) : NO_KINDS), [kinds]);
}
/** Events from the calendars he picked, by time, without the ones that are his plans or tasks already. */
export function useCalendarEvents(): CalEvent[] {
  const events = useKept('events', [], undefined) ?? NO_EVENTS;
  // Found again by their words, so with all of them.
  const plans = useAllPlans();
  const tasks = useAllTasks();
  const { calendar, notMine } = useSettings();
  const { show } = calendar;
  const said = useEventFacts();
  const rest = useMemo(() => (events.length ? forMe(withoutTasks(withoutPlans(events.filter((e) => show[e.calendar] !== false), plans), tasks), said, notMine) : NO_EVENTS), [events, plans, tasks, show, said, notMine]);
  return useView(rest, (rows, name) => rows.map((e) => ({ ...e, title: plainTitle(e.title, name), place: e.place && plainTitle(e.place, name, { none: '' }) })));
}
/** The ones that are his plans or tasks ("event@begin"), for the phone's 15-minute job. */
export function useCalendarSkips(): string[] {
  const all = useKept('events', [], undefined) ?? NO_EVENTS;
  const left = useCalendarEvents();
  return useMemo(() => all.filter((e) => e.event_id && !left.some((x) => x.id === e.id)).map((e) => `${e.event_id}@${Date.parse(e.starts_at)}`), [all, left]);
}
/** The same events as the day sees them, with the scene their title asks for. */
export function useEventPlans(): EventPlan[] {
  const events = useCalendarEvents();
  const { calendar: { scene }, travel } = useSettings();
  return useMemo(() => events.map((e) => eventPlan(e, scene, travel[seriesOf(e)])), [events, scene, travel]);
}
/** Which calendars the phone has, and when it last read them (the laptop: sent them). Null: none yet. */
export function useCalendars(): CalendarState | null {
  return useKept('calendars', [], null);
}

const NO_PLANS: Plan[] = [];
/** Plans (trips and events), not deleted. */
export function usePlans(): Plan[] {
  return useView(useAllPlans(), (rows, name) => rows.map((p) => plainPlan(p, name)));
}
const useAllPlans = (): Plan[] => useKept('plans', [], undefined) ?? NO_PLANS;

/** Lunch of every day: the usual one, else what he said for that day. Null everywhere until he has said his hours. */
export function useLunches(): Lunches {
  const { lunch, myDay } = useSettings();
  const facts = useLiveQuery(async () => Object.fromEntries((await db.day_facts.where('kind').equals('lunch').toArray()).filter((f) => !f.deleted_at).map((f) => [f.day, f.value])) as Record<string, string>, [], NO_LUNCH);
  return useMemo(() => lunches(myDay ? lunch : null, facts), [lunch, myDay, facts]);
}
const NO_LUNCH: Record<string, string> = {};

/** One thing written down about a day (rules/dayFacts.ts). Undefined: not known yet. */
export const useDayFact = (day: string, kind: FactKind): string | null | undefined => useLiveQuery(() => factOf(day, kind), [day, kind]);
