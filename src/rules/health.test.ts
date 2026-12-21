import { describe, expect, it } from 'vitest';
import { readingDue, stepsAfterReading, stepsRange } from './health';

describe('stepsRange', () => {
  it('runs from midnight (India time) to now, like Samsung Health', () => {
    const now = new Date('2026-12-19T10:00:00Z');
    const r = stepsRange('2026-12-19', now);
    expect(r.start.toISOString()).toBe('2026-12-18T18:30:00.000Z');
    expect(r.end).toEqual(now);
  });
  it('right after midnight the range is tiny, not yesterday', () => {
    const now = new Date('2026-12-18T18:31:00Z'); // 00:01 IST on the 19th
    const r = stepsRange('2026-12-19', now);
    expect(r.end.getTime() - r.start.getTime()).toBe(60_000);
  });
  it('never runs past the next midnight (a later day start keeps the calendar day)', () => {
    const now = new Date('2026-12-19T19:00:00Z'); // 00:30 IST on the 20th, still the 19th with a 04:00 day start
    const r = stepsRange('2026-12-19', now);
    expect(r.end.toISOString()).toBe('2026-12-19T18:30:00.000Z');
  });
});

describe('stepsAfterReading', () => {
  it('takes a higher watch reading', () => {
    expect(stepsAfterReading({ steps: 4000, steps_source: 'health_connect' }, 5200)).toBe(5200);
  });
  it('never lowers the steps', () => {
    expect(stepsAfterReading({ steps: 5200, steps_source: 'health_connect' }, 5100)).toBeNull();
    expect(stepsAfterReading({ steps: 5200, steps_source: 'health_connect' }, 5200)).toBeNull();
  });
  it('keeps a manual override until the watch passes it', () => {
    expect(stepsAfterReading({ steps: 9000, steps_source: 'manual' }, 7000)).toBeNull();
    expect(stepsAfterReading({ steps: 9000, steps_source: 'manual' }, 9500)).toBe(9500);
  });
  it('rounds', () => {
    expect(stepsAfterReading({ steps: 0, steps_source: 'manual' }, 12.6)).toBe(13);
  });
});

describe('readingDue', () => {
  it('every 15 minutes', () => {
    expect(readingDue(null, 0)).toBe(true);
    expect(readingDue(0, 14 * 60_000)).toBe(false);
    expect(readingDue(0, 15 * 60_000)).toBe(true);
  });
});
