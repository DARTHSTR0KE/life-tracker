import { describe, expect, it } from 'vitest';
import { addDays, dayKey, dayStart, daysBetween, istClock, minutesIntoDay } from './day';

// 2026-12-17 03:59 IST = 2026-12-16T22:29Z ; 04:00 IST = 22:30Z
describe('day boundary (04:00 India time)', () => {
  it('counts 03:59 as the previous day', () => {
    expect(dayKey('2026-12-16T22:29:00Z')).toBe('2026-12-16');
  });
  it('rolls over at exactly 04:00 IST', () => {
    expect(dayKey('2026-12-16T22:30:00Z')).toBe('2026-12-17');
  });
  it('treats midnight to 4 am as the previous day', () => {
    expect(dayKey('2026-12-16T19:00:00Z')).toBe('2026-12-16'); // 00:30 IST on the 17th
  });
  it('supports a different rollover time', () => {
    expect(dayKey('2026-12-16T19:00:00Z', 0)).toBe('2026-12-17');
  });
  it('dayStart is the rollover moment', () => {
    expect(dayStart('2026-12-17').toISOString()).toBe('2026-12-16T22:30:00.000Z');
  });
  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });
  it('minutes into day and IST clock', () => {
    expect(minutesIntoDay('2026-12-17T00:30:00Z', '2026-12-17')).toBe(120); // 06:00 IST
    expect(istClock('2026-12-17T00:30:00Z')).toEqual({ hour: 6, minute: 0 });
  });
});
