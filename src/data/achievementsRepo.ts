import { achievementAward, isEarlyBird, newlyEarned, nightOwlRun, type AchievementStats } from '../rules/achievements';
import { isQuickPlay, lateSessionDay } from '../rules/media';
import { habitsDoneCount } from '../rules/habits';
import { baseRefId, grantOnce, UNDO_SUFFIX } from '../rules/ledger';
import { lastNight } from '../rules/myDay';
import { freezeSlots, streakView, type DayRecord } from '../rules/streak';
import { appendLedger, getInventory, getSettings, newRow, now, today, touched } from './base';
import { db, ME } from './db';
import { ruleOf } from './settings';
import { ids } from './sync/ids';
import { targetsFrom } from './targets';

/** The streak, as streakView sees it: settled days, last night while he is up, and today. */
export async function streakNow(): Promise<ReturnType<typeof streakView> & { records: DayRecord[] }> {
  const s = await getSettings();
  const day = await today();
  const rows = await db.habit_days.filter((d) => !d.deleted_at).toArray();
  const count = (on: string) => {
    const row = rows.find((d) => d.day === on);
    return row ? habitsDoneCount(row, targetsFrom(s, rows, on)) : 0;
  };
  const night = lastNight(now(), ruleOf(s), s.myDay);
  const records = rows.filter((d) => d.status !== 'open' && d.day < (night ?? day)).map((d) => ({ day: d.day, status: d.status }));
  return { ...streakView(records, day, count(day), night ? { day: night, count: count(night) } : null), records };
}

export async function computeStats(): Promise<AchievementStats> {
  const settings = await getSettings();
  const { records, sure, comeback, fullRun } = await streakNow();
  const allDays = await db.habit_days.toArray();
  const tasks = await db.tasks.filter((t) => !t.deleted_at).toArray();
  const books = await db.books.where('status').equals('finished').filter((b) => !b.deleted_at).count();
  const games = await db.games.where('status').equals('finished').filter((g) => !g.deleted_at).count();

  const cleanDays = new Set((await db.ledger.where('kind').equals('clean_desk').toArray()).map((r) => r.day));

  // Early bird: days whose (still active) full-day bonus landed before 12:00.
  const full = await db.ledger.where('kind').anyOf('full_day', 'full_day' + UNDO_SUFFIX).sortBy('ts');
  const lastGrant = new Map<string, { ts: string; active: number }>();
  for (const r of full) {
    const cur = lastGrant.get(r.day) ?? { ts: '', active: 0 };
    if (r.kind === 'full_day') lastGrant.set(r.day, { ts: r.ts, active: cur.active + 1 });
    else lastGrant.set(r.day, { ...cur, active: cur.active - 1 });
  }
  let earlyBirdDays = 0;
  for (const [d, g] of lastGrant) if (g.active > 0 && isEarlyBird(g.ts, d, ruleOf(settings))) earlyBirdDays += 1;

  const sessions = await db.game_sessions.filter((s) => !s.deleted_at && !isQuickPlay(s.started_at)).toArray();
  const lateDays = new Set(sessions.map((s) => lateSessionDay(s.started_at, s.ended_at, settings.myDay ?? undefined)).filter((d): d is string => !!d));
  const tracked = records.map((r) => r.day).sort();

  return {
    streak: sure,
    comeback,
    booksFinished: books,
    lifetimeSteps: allDays.reduce((sum, d) => sum + (d.steps || 0), 0),
    gamesFinished: games,
    cleanDeskDays: cleanDays.size,
    q1Done: tasks.filter((t) => t.quadrant === 1 && t.status === 'done').length,
    earlyBirdDays,
    nightOwlRun: nightOwlRun(lateDays, tracked, sessions.length > 0),
    fullDayRun: fullRun,
  };
}

/** Unlock anything newly earned. Each achievement is awarded once and never taken back. */
export async function checkAchievements(): Promise<{ unlocked: string[]; pts: number }> {
  const stats = await computeStats();
  const have = new Set((await db.achievements.toArray()).map((a) => a.code));
  const codes = newlyEarned(stats, have);
  if (!codes.length) return { unlocked: [], pts: 0 };
  const day = await today();
  const ts = now().toISOString();
  const existing = await db.ledger.where('kind').equals('achievement').toArray();
  const drafts = codes.map((c) => grantOnce(achievementAward(c, day), existing.filter((e) => baseRefId(e.ref_id) === c && e.day === day), ts));
  await db.achievements.bulkAdd(codes.map((code) => ({ ...newRow(), id: ids.achievement(code), code, unlocked_at: ts })));
  const { pts } = await appendLedger(drafts);
  for (const c of codes) have.add(c);
  const inv = await getInventory();
  const slots = freezeSlots(have);
  if (slots !== inv.freeze_slots) await db.inventory.update(ME, touched({ freeze_slots: slots }));
  return { unlocked: codes, pts };
}
