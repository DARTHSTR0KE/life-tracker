import { RULES } from './config';
import { addDays } from './day';

export type DayStatus = 'open' | 'done' | 'full' | 'frozen' | 'missed' | 'repaired';

export interface DayRecord {
  day: string;
  status: DayStatus;
}

/** What a finished day becomes at rollover. A freeze is used automatically if one is held. */
export function settleStatus(doneCount: number, freezesHeld: number): { status: DayStatus; freezeUsed: boolean } {
  if (doneCount >= RULES.streak.fullThreshold) return { status: 'full', freezeUsed: false };
  if (doneCount >= RULES.streak.doneThreshold) return { status: 'done', freezeUsed: false };
  if (freezesHeld > 0) return { status: 'frozen', freezeUsed: true };
  return { status: 'missed', freezeUsed: false };
}

function byDay(records: readonly DayRecord[]): Map<string, DayStatus> {
  return new Map(records.map((r) => [r.day, r.status]));
}

/**
 * Streak ending just before `day`: walks back over closed days.
 * done/full count +1; frozen/repaired keep it without adding; missed (or no record) ends it.
 */
export function streakBefore(records: readonly DayRecord[], day: string): number {
  const map = byDay(records);
  let streak = 0;
  for (let d = addDays(day, -1); ; d = addDays(d, -1)) {
    const st = map.get(d);
    if (st === 'done' || st === 'full') streak += 1;
    else if (st === 'frozen' || st === 'repaired') continue;
    else break;
  }
  return streak;
}

/** Current streak: closed days plus today if today already has 3 of 4. */
export function currentStreak(records: readonly DayRecord[], today: string, todayDoneCount: number): number {
  return streakBefore(records, today) + (todayDoneCount >= RULES.streak.doneThreshold ? 1 : 0);
}

export function freezeSlots(unlocked: ReadonlySet<string>): number {
  return unlocked.has('streak_50') ? RULES.streak.freezeSlotsAfter50 : RULES.streak.freezeSlots;
}

/**
 * A repair can be bought during the 24 h after the rollover that ended a missed day,
 * if there was a streak to restore.
 */
export function repairableDay(records: readonly DayRecord[], today: string): string | null {
  const yesterday = addDays(today, -1);
  if (byDay(records).get(yesterday) !== 'missed') return null;
  return streakBefore(records, yesterday) > 0 ? yesterday : null;
}

/** First done day right after a broken (not frozen, not repaired) day. */
export function isComeback(records: readonly DayRecord[], today: string, todayDoneCount: number): boolean {
  return todayDoneCount >= RULES.streak.doneThreshold && byDay(records).get(addDays(today, -1)) === 'missed';
}

/** Consecutive full (4/4) days ending today (if full) or yesterday. */
export function fullDayRun(records: readonly DayRecord[], today: string, todayDoneCount: number): number {
  const map = byDay(records);
  let run = todayDoneCount >= RULES.streak.fullThreshold ? 1 : 0;
  for (let d = addDays(today, -1); map.get(d) === 'full'; d = addDays(d, -1)) run += 1;
  return run;
}

/** Longest streak ever (Skyline's "Best run"), including today's current one. */
export function bestStreak(records: readonly DayRecord[], current: number): number {
  const days = [...records].sort((a, b) => a.day.localeCompare(b.day));
  let best = current;
  let run = 0;
  let prev: string | null = null;
  for (const r of days) {
    if (prev && addDays(prev, 1) !== r.day) run = 0;
    if (r.status === 'done' || r.status === 'full') run += 1;
    else if (r.status === 'missed' || r.status === 'open') run = 0;
    best = Math.max(best, run);
    prev = r.day;
  }
  return best;
}
