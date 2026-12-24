import { describe, expect, it } from 'vitest';
import { habitsDoneCount, desiredHabitAwards } from './habits';
import { isRestDay, smallTargets, startsSmall } from './again';
import { bestStreak, resettle, settleStatus, streakBefore, streakView, type DayRecord } from './streak';

const rec = (day: string, status: DayRecord['status']): DayRecord => ({ day, status });

describe('rest day', () => {
  const sunday = { day: 0, from: '2026-12-24' };
  it('is one day of the week, from the day it was set', () => {
    expect(isRestDay('2026-12-27', sunday)).toBe(true);
    expect(isRestDay('2026-12-28', sunday)).toBe(false);
    expect(isRestDay('2026-12-20', sunday)).toBe(false);
    expect(isRestDay('2026-12-27', null)).toBe(false);
  });
  it('a missed rest day neither ends the streak nor adds to it, and uses no freeze', () => {
    expect(settleStatus(1, 2, true)).toEqual({ status: 'rest', freezeUsed: false });
    const days = [rec('2026-12-25', 'done'), rec('2026-12-26', 'full'), rec('2026-12-27', 'rest')];
    expect(streakBefore(days, '2026-12-28')).toBe(2);
    expect(bestStreak([...days, rec('2026-12-28', 'done')], 0)).toBe(3);
  });
  it('a done rest day adds to it, like any other', () => {
    expect(settleStatus(3, 2, true)).toEqual({ status: 'done', freezeUsed: false });
    expect(settleStatus(4, 0, true)).toEqual({ status: 'full', freezeUsed: false });
  });
  it('can’t be repaired, because nothing broke, and the day after is no comeback', () => {
    const v = streakView([rec('2026-12-26', 'done'), rec('2026-12-27', 'rest')], '2026-12-28', 3, null);
    expect(v).toMatchObject({ streak: 2, repairable: null, comeback: false });
  });
  it('ticks that arrive later still count, and give no freeze back', () => {
    expect(resettle('rest', 3, 1)).toEqual({ status: 'done', freeze: 0 });
    expect(resettle('rest', 2, 1)).toEqual({ status: 'rest', freeze: 0 });
    expect(resettle('done', 2, 1, true)).toEqual({ status: 'rest', freeze: 0 });
  });
});

describe('start small again', () => {
  const missed = (...days: string[]) => days.map((d) => rec(d, 'missed'));
  const from = '2026-12-01';
  it('after three missed days in a row, not after two', () => {
    expect(startsSmall(missed('2026-12-14', '2026-12-15', '2026-12-16'), '2026-12-17', from)).toBe(true);
    expect(startsSmall(missed('2026-12-15', '2026-12-16'), '2026-12-17', from)).toBe(false);
    expect(startsSmall([...missed('2026-12-13', '2026-12-14'), rec('2026-12-15', 'done'), ...missed('2026-12-16')], '2026-12-17', from)).toBe(false);
  });
  it('lasts until the next done day', () => {
    const days = missed('2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18');
    expect(startsSmall(days, '2026-12-19', from)).toBe(true);
    expect(startsSmall([...days, rec('2026-12-19', 'done')], '2026-12-20', from)).toBe(false);
  });
  it('a rest day or a freeze in between neither counts nor starts over', () => {
    const days = [...missed('2026-12-13', '2026-12-14'), rec('2026-12-15', 'rest'), ...missed('2026-12-16')];
    expect(startsSmall(days, '2026-12-17', from)).toBe(true);
    expect(startsSmall([...missed('2026-12-14', '2026-12-15'), rec('2026-12-16', 'frozen')], '2026-12-17', from)).toBe(false);
  });
  it('only days from when it was switched on count; off is off', () => {
    const days = missed('2026-12-14', '2026-12-15', '2026-12-16');
    expect(startsSmall(days, '2026-12-17', '2026-12-15')).toBe(false);
    expect(startsSmall(days, '2026-12-17', null)).toBe(false);
  });
  it('days the app was never opened are missed, too', () => {
    expect(startsSmall([rec('2026-12-13', 'missed')], '2026-12-17', from)).toBe(true);
    expect(startsSmall([], '2026-12-17', from)).toBe(false);
  });
  it('halves the targets, rounded up, and the points stay the same', () => {
    const t = smallTargets({ steps: 10_001, pages: 5 });
    expect(t).toMatchObject({ steps: 5001, pages: 3 });
    const day = { steps: 5001, pushups_done: true, plank_done: true, pages_read: 7 };
    expect(habitsDoneCount(day, t)).toBe(4);
    const full = desiredHabitAwards({ ...day, steps: 10_001 }, { steps: 10_001, pages: 5 }, '2026-12-17');
    // Two pages more than five, not four more than three.
    expect(desiredHabitAwards(day, t, '2026-12-17')).toEqual(full);
  });
});
