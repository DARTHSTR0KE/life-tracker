import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { dayKey } from '../rules/day';
import { habitsDoneCount } from '../rules/habits';
import { bestStreak, currentStreak, repairableDay } from '../rules/streak';
import { now } from './base';
import { db, ME, type HabitDay, type Inventory, type Plan, type SpecialDay, type Task } from './db';
import { DEFAULT_SETTINGS, withDefaults, type Settings } from './settings';

/** Re-renders every `ms` so time-based labels stay fresh. */
export function useNow(ms = 30_000): Date {
  const [t, setT] = useState(() => now());
  useEffect(() => {
    const id = setInterval(() => setT(now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return t;
}

export function useSettings(): Settings {
  return useLiveQuery(async () => withDefaults((await db.profiles.get(ME))?.settings), [], DEFAULT_SETTINGS);
}

export function useTodayKey(): string {
  const { rolloverMin } = useSettings();
  return dayKey(useNow(), rolloverMin);
}

export function useHabitDay(day: string): HabitDay | undefined {
  return useLiveQuery(() => db.habit_days.where('day').equals(day).first(), [day]);
}

export function useBalances(): { xp: number; pts: number; weekPts: number; loading?: boolean } {
  return useLiveQuery(
    async () => {
      let xp = 0;
      let pts = 0;
      let weekPts = 0;
      const weekAgo = new Date(now().getTime() - 7 * 86_400_000).toISOString();
      await db.ledger.each((r) => {
        xp += r.xp_delta;
        pts += r.pts_delta;
        if (r.ts >= weekAgo && r.pts_delta > 0) weekPts += r.pts_delta;
      });
      return { xp, pts, weekPts };
    },
    [],
    { xp: 0, pts: 0, weekPts: 0, loading: true },
  );
}

export function useInventory(): Inventory | undefined {
  return useLiveQuery(() => db.inventory.get(ME), []);
}

export function useStreakInfo(day: string): { streak: number; best: number; doneCount: number; repairable: string | null } {
  const settings = useSettings();
  return useLiveQuery(
    async () => {
      const days = await db.habit_days.toArray();
      const records = days.filter((d) => d.status !== 'open').map((d) => ({ day: d.day, status: d.status }));
      const todayRow = days.find((d) => d.day === day);
      const doneCount = todayRow ? habitsDoneCount(todayRow, settings.targets) : 0;
      const streak = currentStreak(records, day, doneCount);
      return { streak, best: bestStreak(records, streak), doneCount, repairable: repairableDay(records, day) };
    },
    [day, settings.targets.steps, settings.targets.pages],
    { streak: 0, best: 0, doneCount: 0, repairable: null },
  );
}

/** What useTasks gives until the first read is back, so a screen can tell "not yet" from "none". */
export const NOT_YET: Task[] = [];
export function useTasks(): Task[] {
  return useLiveQuery(() => db.tasks.filter((t) => !t.deleted_at).toArray(), [], NOT_YET);
}

const gone = <T extends { deleted_at?: string | null }>(row: T | null | undefined): T | null => (row && !row.deleted_at ? row : null);
/** undefined while it loads, null when there is no such task (an old link to a deleted one). */
export function useTask(id: string | null) {
  return useLiveQuery(async () => gone(id ? await db.tasks.get(id) : null), [id]);
}

export function useSteps(taskId: string | null) {
  return useLiveQuery(
    async () => (taskId ? (await db.task_steps.where('task_id').equals(taskId).sortBy('sort_order')).filter((s) => !s.deleted_at) : []),
    [taskId],
    [],
  );
}

export function useAllSteps() {
  return useLiveQuery(() => db.task_steps.filter((s) => !s.deleted_at).toArray(), [], []);
}

export function useNotes() {
  return useLiveQuery(() => db.brain_dump.filter((n) => !n.deleted_at && !n.sorted_at).toArray(), [], []);
}

export function useRewards() {
  return useLiveQuery(async () => (await db.rewards.filter((r) => !r.deleted_at).toArray()).sort((a, b) => a.cost - b.cost), [], []);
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
  const rows = useLiveQuery(() => db.achievements.toArray(), [], []);
  return new Set(rows.map((r) => r.code));
}

export function useActiveFocus() {
  return useLiveQuery(async () => {
    const f = await db.focus_sessions.filter((s) => s.actual_min === null && !s.deleted_at).first();
    if (!f) return null;
    const task = f.task_id ? await db.tasks.get(f.task_id) : undefined;
    return { ...f, title: task?.title ?? 'Focus' };
  }, []);
}

export function useBooks() {
  return useLiveQuery(() => db.books.filter((b) => !b.deleted_at).toArray(), [], []);
}

export function useCurrentBook() {
  return useLiveQuery(() => db.books.where('status').equals('reading').filter((b) => !b.deleted_at).first(), []);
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
  return useLiveQuery(() => db.special_days.filter((d) => !d.deleted_at).toArray(), []);
}

/** undefined while it loads, null when there is no such day. */
export function useSpecialDay(id: string | undefined) {
  return useLiveQuery(async () => gone(id ? await db.special_days.get(id) : null), [id]);
}

export function usePartnerNotes() {
  return useLiveQuery(() => db.partner_notes.filter((n) => !n.deleted_at).toArray(), [], []);
}

export function useGames() {
  return useLiveQuery(() => db.games.filter((g) => !g.deleted_at).toArray(), [], []);
}

/** Codes of the little secrets found so far. */
export function useSecrets(): Set<string> {
  const rows = useLiveQuery(() => db.secrets.toArray(), [], []);
  return new Set(rows.map((r) => r.code));
}

/** The game session timer that is running, if any. */
export function useRunningSession() {
  return useLiveQuery(() => db.game_sessions.filter((s) => !s.deleted_at && !s.ended_at).first(), []);
}

const NO_PLANS: Plan[] = [];
/** Plans (trips and events), not deleted. */
export function usePlans(): Plan[] {
  return useLiveQuery(() => db.plans.filter((p) => !p.deleted_at).toArray(), []) ?? NO_PLANS;
}
