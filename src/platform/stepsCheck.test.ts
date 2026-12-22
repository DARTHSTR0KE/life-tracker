import { describe, expect, it } from 'vitest';
import { afterAttempt, type StepsCheckState } from './stepsCheck';

const empty: StepsCheckState = { attemptAt: null, readAt: null, raw: null, range: null, status: null, error: null, noRecords: false };
const at = new Date('2026-12-21T10:00:00Z');
const reading = { start: '2026-12-20T18:30:00.000Z', end: at.toISOString(), noRecords: false };

describe('steps check', () => {
  it('records a good read', () => {
    const s = afterAttempt(empty, at, 'granted', { ...reading, steps: 4210, error: null });
    expect(s).toMatchObject({ readAt: at.toISOString(), raw: 4210, error: null, status: 'granted' });
    expect(s.range?.start).toBe('2026-12-20T18:30:00.000Z');
  });
  it('a failed read keeps the last good number and shows the error', () => {
    const good = afterAttempt(empty, at, 'granted', { ...reading, steps: 4210, error: null });
    const later = new Date('2026-12-21T10:15:00Z');
    const s = afterAttempt(good, later, 'granted', { ...reading, steps: null, error: 'Rate limited' });
    expect(s).toMatchObject({ attemptAt: later.toISOString(), readAt: at.toISOString(), raw: 4210, error: 'Rate limited' });
  });
  it('no step records is its own state: not "synced", no number', () => {
    const s = afterAttempt(empty, at, 'granted', { ...reading, steps: null, noRecords: true, error: null });
    expect(s).toMatchObject({ noRecords: true, raw: null, readAt: null, error: null });
    // Records arrive later: back to normal.
    const s2 = afterAttempt(s, at, 'granted', { ...reading, steps: 120, error: null });
    expect(s2).toMatchObject({ noRecords: false, raw: 120 });
  });
  it('says when permission is missing', () => {
    expect(afterAttempt(empty, at, 'denied', null).error).toBe('Steps permission not given');
  });
});
