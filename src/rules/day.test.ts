import { describe, expect, it } from 'vitest';
import { addDays, dayKey, dayStart, daysBetween, istClock, minutesIntoDay } from './day';

// 2026-12-16 23:59 IST = 2026-12-16T18:29Z ; 2026-12-17 00:00 IST = 18:30Z
describe('day boundary (midnight India time by default)', () => {
  it('counts 23:59 as the same day', () => {
    expect(dayKey('2026-12-16T18:29:00Z')).toBe('2026-12-16');
  });
  it('rolls over at exactly 00:00 IST', () => {
    expect(dayKey('2026-12-16T18:30:00Z')).toBe('2026-12-17');
  });
  it('00:30 IST belongs to the new day', () => {
    expect(dayKey('2026-12-16T19:00:00Z')).toBe('2026-12-17');
  });
  it('uses India time, not UTC (05:00 IST is still the 17th, 23:00 UTC on the 16th)', () => {
    expect(dayKey('2026-12-16T23:30:00Z')).toBe('2026-12-17');
  });
  it('still supports a later rollover from Settings (04:00)', () => {
    expect(dayKey('2026-12-16T19:00:00Z', 240)).toBe('2026-12-16'); // 00:30 IST counts as the day before
    expect(dayKey('2026-12-16T22:30:00Z', 240)).toBe('2026-12-17');
    expect(dayStart('2026-12-17', 240).toISOString()).toBe('2026-12-16T22:30:00.000Z');
  });
  it('dayStart is midnight India time', () => {
    expect(dayStart('2026-12-17').toISOString()).toBe('2026-12-16T18:30:00.000Z');
  });
  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });
  it('minutes into day and IST clock', () => {
    expect(minutesIntoDay('2026-12-17T00:30:00Z', '2026-12-17')).toBe(360); // 06:00 IST
    expect(istClock('2026-12-17T00:30:00Z')).toEqual({ hour: 6, minute: 0 });
  });
});
