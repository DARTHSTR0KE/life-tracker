import { describe, expect, it } from 'vitest';
import { achievementAward, isEarlyBird, newlyEarned, nextMilestone, nightOwlRun, STREAK_MILESTONES, type AchievementStats } from './achievements';

const zero: AchievementStats = {
  streak: 0,
  comeback: false,
  booksFinished: 0,
  lifetimeSteps: 0,
  gamesFinished: 0,
  cleanDeskDays: 0,
  q1Done: 0,
  earlyBirdDays: 0,
  nightOwlRun: 0,
  fullDayRun: 0,
};

describe('streak milestones', () => {
  it('has the 8 milestones with their points', () => {
    expect(STREAK_MILESTONES.map((m) => [m.days, m.pts])).toEqual([
      [7, 100], [14, 200], [30, 500], [50, 1000], [75, 1500], [100, 2500], [200, 5000], [365, 10000],
    ]);
  });
  it('unlocks every milestone reached, once', () => {
    expect(newlyEarned({ ...zero, streak: 14 }, new Set())).toEqual(['streak_7', 'streak_14']);
    expect(newlyEarned({ ...zero, streak: 14 }, new Set(['streak_7', 'streak_14']))).toEqual([]);
  });
  it('awards points only', () => {
    const a = achievementAward('streak_30', '2026-12-17');
    expect([a.pts, a.xp]).toEqual([500, 0]);
  });
  it('next milestone progress', () => {
    expect(nextMilestone(23)).toMatchObject({ days: 30, pts: 500 });
    expect(nextMilestone(400)).toBeNull();
  });
});

describe('badges', () => {
  const cases: [Partial<AchievementStats>, string, number][] = [
    [{ comeback: true }, 'comeback', 200],
    [{ booksFinished: 1 }, 'first_book', 100],
    [{ booksFinished: 10 }, 'bookworm', 1000],
    [{ lifetimeSteps: 1_000_000 }, 'million_steps', 2000],
    [{ gamesFinished: 5 }, 'game_finisher', 1000],
    [{ cleanDeskDays: 20 }, 'clean_desk_20', 800],
    [{ q1Done: 100 }, 'do_first_100', 1500],
    [{ earlyBirdDays: 10 }, 'early_bird', 500],
    [{ nightOwlRun: 7 }, 'night_owl_reformed', 700],
    [{ fullDayRun: 7 }, 'full_week', 700],
  ];
  it.each(cases)('%o unlocks %s (+%i)', (stats, code, pts) => {
    expect(newlyEarned({ ...zero, ...stats }, new Set())).toContain(code);
    expect(achievementAward(code, '2026-12-17').pts).toBe(pts);
  });
  it('one short does not unlock', () => {
    expect(newlyEarned({ ...zero, booksFinished: 9, lifetimeSteps: 999_999, q1Done: 99 }, new Set())).toEqual(['first_book']);
  });
});

describe('early bird and night owl helpers', () => {
  it('early bird means all 4 before 12:00 India time', () => {
    expect(isEarlyBird('2026-12-17T06:29:00Z', '2026-12-17')).toBe(true); // 11:59 IST
    expect(isEarlyBird('2026-12-17T06:30:00Z', '2026-12-17')).toBe(false); // 12:00 IST
  });
  it('night owl run counts days with no after-midnight session, only once sessions exist', () => {
    const days = ['a', 'b', 'c', 'd'];
    expect(nightOwlRun(new Set(['a']), days, true)).toBe(3);
    expect(nightOwlRun(new Set(), days, false)).toBe(0);
  });
});
