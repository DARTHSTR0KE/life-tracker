import { RULES } from './config';
import { dayFrom, minutesIntoDay, type DayRule } from './day';
import type { AwardSlot } from './types';

export const STREAK_MILESTONES = [
  { days: 7, pts: 100 },
  { days: 14, pts: 200 },
  { days: 30, pts: 500 },
  { days: 50, pts: 1000 },
  { days: 75, pts: 1500 },
  { days: 100, pts: 2500 },
  { days: 200, pts: 5000 },
  { days: 365, pts: 10000 },
].map((m) => ({ ...m, code: `streak_${m.days}` }));

export interface AchievementStats {
  streak: number;
  comeback: boolean;
  booksFinished: number;
  lifetimeSteps: number;
  gamesFinished: number;
  cleanDeskDays: number;
  q1Done: number;
  earlyBirdDays: number;
  nightOwlRun: number;
  fullDayRun: number;
}

export type BadgeCode =
  | 'comeback'
  | 'first_book'
  | 'bookworm'
  | 'million_steps'
  | 'game_finisher'
  | 'clean_desk_20'
  | 'do_first_100'
  | 'early_bird'
  | 'night_owl_reformed'
  | 'full_week';

export interface BadgeDef {
  code: BadgeCode;
  pts: number;
  hidden: boolean;
  target: number;
  value: (s: AchievementStats) => number;
}

export const BADGES: readonly BadgeDef[] = [
  { code: 'comeback', pts: 200, hidden: false, target: 1, value: (s) => (s.comeback ? 1 : 0) },
  { code: 'first_book', pts: 100, hidden: false, target: 1, value: (s) => s.booksFinished },
  { code: 'bookworm', pts: 1000, hidden: false, target: 10, value: (s) => s.booksFinished },
  { code: 'million_steps', pts: 2000, hidden: false, target: 1_000_000, value: (s) => s.lifetimeSteps },
  { code: 'game_finisher', pts: 1000, hidden: false, target: 5, value: (s) => s.gamesFinished },
  { code: 'clean_desk_20', pts: 800, hidden: false, target: 20, value: (s) => s.cleanDeskDays },
  { code: 'do_first_100', pts: 1500, hidden: false, target: 100, value: (s) => s.q1Done },
  { code: 'early_bird', pts: 500, hidden: false, target: 10, value: (s) => s.earlyBirdDays },
  { code: 'night_owl_reformed', pts: 700, hidden: true, target: 7, value: (s) => s.nightOwlRun },
  { code: 'full_week', pts: 700, hidden: true, target: 7, value: (s) => s.fullDayRun },
];

export function achievementPoints(code: string): number {
  const m = STREAK_MILESTONES.find((x) => x.code === code);
  if (m) return m.pts;
  return BADGES.find((b) => b.code === code)?.pts ?? 0;
}

/** Codes earned now that were not unlocked before. Each is awarded once, ever. */
export function newlyEarned(stats: AchievementStats, unlocked: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (const m of STREAK_MILESTONES) if (stats.streak >= m.days && !unlocked.has(m.code)) out.push(m.code);
  for (const b of BADGES) if (b.value(stats) >= b.target && !unlocked.has(b.code)) out.push(b.code);
  return out;
}

export function achievementAward(code: string, day: string): AwardSlot {
  return { kind: 'achievement', refType: 'achievement', refId: code, day, xp: 0, pts: achievementPoints(code) };
}

/** All four habits done before 12:00 India time, within that app day. */
export function isEarlyBird(fullAt: string, day: string, rule: DayRule = RULES.defaultRolloverMin): boolean {
  const m = minutesIntoDay(fullAt, day, rule);
  return m >= 0 && m < RULES.earlyBirdBeforeMin - dayFrom(day, rule);
}

/**
 * Days in a row (ending yesterday) with no game session after midnight.
 * Only counts once at least one game session has ever been logged.
 */
export function nightOwlRun(lateSessionDays: ReadonlySet<string>, trackedDays: readonly string[], anySession: boolean): number {
  if (!anySession) return 0;
  let run = 0;
  for (let i = trackedDays.length - 1; i >= 0 && !lateSessionDays.has(trackedDays[i]); i--) run += 1;
  return run;
}

/** Next streak milestone and how far along it is. */
export function nextMilestone(streak: number): { code: string; days: number; pts: number; progress: number } | null {
  const m = STREAK_MILESTONES.find((x) => x.days > streak);
  return m ? { ...m, progress: streak / m.days } : null;
}
