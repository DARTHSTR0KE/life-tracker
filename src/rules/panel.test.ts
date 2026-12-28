import { describe, expect, it } from 'vitest';
import {
  continuousFocusMin,
  focusRunStart,
  formatDuration,
  inClockWindow,
  isQuietHours,
  parseHM,
  workDay,
} from './panel';

/** A moment in India time on 18 Dec 2026. */
const ist = (hm: string) => new Date(`2026-12-18T${hm}:00+05:30`);
const WORK = { start: '10:00', end: '19:00' };
const QUIET = { start: '22:30', end: '07:30' };

describe('clock helpers', () => {
  it('parses HH:MM and rejects junk', () => {
    expect(parseHM('22:30')).toBe(1350);
    expect(parseHM('7:05')).toBe(425);
    expect(parseHM('24:00')).toBeNaN();
    expect(parseHM('soon')).toBeNaN();
  });

  it('handles windows that cross midnight', () => {
    expect(inClockWindow(23 * 60, 1350, 450)).toBe(true);
    expect(inClockWindow(3 * 60, 1350, 450)).toBe(true);
    expect(inClockWindow(450, 1350, 450)).toBe(false);
    expect(inClockWindow(12 * 60, 1350, 450)).toBe(false);
    expect(inClockWindow(600, 600, 600)).toBe(false);
  });

  it('quiet hours default 22:30–07:30 in India time', () => {
    expect(isQuietHours(ist('22:30'), QUIET)).toBe(true);
    expect(isQuietHours(ist('02:00'), QUIET)).toBe(true);
    expect(isQuietHours(ist('07:30'), QUIET)).toBe(false);
    expect(isQuietHours(ist('15:00'), QUIET)).toBe(false);
  });

  it('formats durations for the work-day bar', () => {
    expect(formatDuration(200)).toBe('3 h 20 m');
    expect(formatDuration(45)).toBe('45 m');
    expect(formatDuration(120)).toBe('2 h');
    expect(formatDuration(-3)).toBe('0 m');
  });
});

describe('work day', () => {
  it('counts down during work hours', () => {
    expect(workDay(ist('15:40'), WORK)).toEqual({ phase: 'during', minutesLeft: 200, fraction: 340 / 540 });
  });
  it('is neutral before and after', () => {
    expect(workDay(ist('08:00'), WORK).phase).toBe('before');
    expect(workDay(ist('19:00'), WORK)).toEqual({ phase: 'after', minutesLeft: 0, fraction: 1 });
  });
  it('supports a night shift that crosses midnight', () => {
    const night = { start: '22:00', end: '06:00' };
    expect(workDay(ist('23:00'), night)).toMatchObject({ phase: 'during', minutesLeft: 420 });
    expect(workDay(ist('12:00'), night).phase).toBe('before');
  });
});

describe('break reminder', () => {
  const at = (hm: string) => ist(hm).toISOString();
  it('is 0 with no running session', () => {
    expect(continuousFocusMin([{ started_at: at('10:00'), planned_min: 25, actual_min: 25 }], ist('10:40'))).toBe(0);
  });
  it('joins sessions with short gaps into one run', () => {
    const sessions = [
      { started_at: at('09:00'), planned_min: 25, actual_min: 20 }, // ended 09:20, long gap: not joined
      { started_at: at('10:00'), planned_min: 25, actual_min: 25 }, // ended 10:25
      { started_at: at('10:28'), planned_min: 25, actual_min: null }, // running, 3 min gap
    ];
    expect(continuousFocusMin(sessions, ist('10:50'))).toBe(50);
  });
  it('a gap over 5 minutes starts a new run', () => {
    const sessions = [
      { started_at: at('10:00'), planned_min: 25, actual_min: 25 },
      { started_at: at('10:40'), planned_min: 25, actual_min: null },
    ];
    expect(continuousFocusMin(sessions, ist('10:50'))).toBe(10);
  });
});

describe('focus run start', () => {
  it('is stable while the run goes on, and null with nothing running', () => {
    const at = (hm: string) => ist(hm).toISOString();
    expect(focusRunStart([{ started_at: at('10:00'), planned_min: 25, actual_min: 25 }])).toBeNull();
    expect(
      focusRunStart([
        { started_at: at('10:00'), planned_min: 25, actual_min: 25 },
        { started_at: at('10:28'), planned_min: 25, actual_min: null },
      ]),
    ).toBe(ist('10:00').getTime());
  });
});
