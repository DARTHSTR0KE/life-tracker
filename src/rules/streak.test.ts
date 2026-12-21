import { describe, expect, it } from 'vitest';
import { currentStreak, freezeSlots, fullDayRun, isComeback, repairableDay, settleStatus, streakBefore, type DayRecord } from './streak';

const rec = (day: string, status: DayRecord['status']): DayRecord => ({ day, status });
const today = '2026-12-17';

describe('day settlement', () => {
  it('3 of 4 is a done day, 4 of 4 a full day', () => {
    expect(settleStatus(3, 0)).toEqual({ status: 'done', freezeUsed: false });
    expect(settleStatus(4, 0)).toEqual({ status: 'full', freezeUsed: false });
  });
  it('a missed day uses a freeze automatically if held', () => {
    expect(settleStatus(2, 1)).toEqual({ status: 'frozen', freezeUsed: true });
  });
  it('a missed day without a freeze is missed', () => {
    expect(settleStatus(2, 0)).toEqual({ status: 'missed', freezeUsed: false });
  });
});

describe('streak', () => {
  const history = [rec('2026-12-14', 'done'), rec('2026-12-15', 'full'), rec('2026-12-16', 'done')];
  it('counts done and full days', () => {
    expect(streakBefore(history, today)).toBe(3);
  });
  it('today adds +1 once it reaches 3 of 4', () => {
    expect(currentStreak(history, today, 2)).toBe(3);
    expect(currentStreak(history, today, 3)).toBe(4);
  });
  it('a frozen day keeps the streak without adding', () => {
    expect(streakBefore([...history.slice(0, 2), rec('2026-12-16', 'frozen')], today)).toBe(2);
  });
  it('a missed day breaks the streak to 0', () => {
    expect(streakBefore([...history.slice(0, 2), rec('2026-12-16', 'missed')], today)).toBe(0);
  });
  it('a day with no record breaks it too', () => {
    expect(streakBefore([rec('2026-12-14', 'done')], today)).toBe(0);
  });
  it('a repaired day restores the streak as it was', () => {
    expect(streakBefore([...history.slice(0, 2), rec('2026-12-16', 'repaired')], today)).toBe(2);
  });
  it('holds 2 freezes, 3 after the 50-day milestone', () => {
    expect(freezeSlots(new Set())).toBe(2);
    expect(freezeSlots(new Set(['streak_50']))).toBe(3);
  });
});

describe('repair window', () => {
  it('is open the day after a missed day that broke a streak', () => {
    const h = [rec('2026-12-15', 'done'), rec('2026-12-16', 'missed')];
    expect(repairableDay(h, today)).toBe('2026-12-16');
  });
  it('closes after 24 hours', () => {
    const h = [rec('2026-12-14', 'done'), rec('2026-12-15', 'missed'), rec('2026-12-16', 'done')];
    expect(repairableDay(h, today)).toBeNull();
  });
  it('is not offered when there was no streak to restore', () => {
    expect(repairableDay([rec('2026-12-16', 'missed')], today)).toBeNull();
  });
});

describe('comeback and full-day runs', () => {
  it('comeback is a done day right after a broken day', () => {
    expect(isComeback([rec('2026-12-16', 'missed')], today, 3)).toBe(true);
    expect(isComeback([rec('2026-12-16', 'frozen')], today, 3)).toBe(false);
    expect(isComeback([rec('2026-12-16', 'missed')], today, 2)).toBe(false);
  });
  it('full-day run counts consecutive 4/4 days', () => {
    const h = [rec('2026-12-14', 'done'), rec('2026-12-15', 'full'), rec('2026-12-16', 'full')];
    expect(fullDayRun(h, today, 4)).toBe(3);
    expect(fullDayRun(h, today, 3)).toBe(2);
  });
});

describe('bestStreak', () => {
  it('finds the longest run; frozen and repaired days keep it without adding', async () => {
    const { bestStreak } = await import('./streak');
    const rec = (day: string, status: DayRecord['status']): DayRecord => ({ day, status });
    const records = [
      rec('2026-12-01', 'done'),
      rec('2026-12-02', 'full'),
      rec('2026-12-03', 'frozen'),
      rec('2026-12-04', 'done'),
      rec('2026-12-05', 'missed'),
      rec('2026-12-06', 'done'),
    ];
    expect(bestStreak(records, 1)).toBe(3);
    expect(bestStreak(records, 5)).toBe(5);
    // A gap in the records breaks the run.
    expect(bestStreak([rec('2026-12-01', 'done'), rec('2026-12-03', 'done')], 0)).toBe(1);
  });
});
