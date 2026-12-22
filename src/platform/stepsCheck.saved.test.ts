import { beforeEach, describe, expect, it } from 'vitest';
import { afterAttempt, loadStepsCheck } from './stepsCheck';
import { rangeLine, when } from '../app/settings/StepsCard';

/** What a phone had saved after "Timed out after 20 s": a range with empty ends. */
const BROKEN_CHECK =
  '{"attemptAt":"2026-12-22T10:00:20.000Z","readAt":null,"raw":null,"range":{"start":"","end":""},"status":"granted","error":"Timed out after 20 s (steps read)","noRecords":false}';
const KEY = 'lt-steps-check';
const now = new Date('2026-12-22T10:05:00.000Z');

describe('the saved steps check', () => {
  beforeEach(() => localStorage.clear());

  it('a phone that saved empty times recovers on load and keeps the rest', () => {
    localStorage.setItem(KEY, BROKEN_CHECK);
    expect(loadStepsCheck()).toEqual({
      attemptAt: '2026-12-22T10:00:20.000Z', readAt: null, raw: null, range: null, status: 'granted', error: 'Timed out after 20 s (steps read)', noRecords: false,
    });
  });

  it('any other nonsense is ignored too', () => {
    for (const bad of ['', 'not json', '5', 'null', '{"attemptAt":7,"readAt":"soon","raw":"many","range":{"start":"2026-12-22T00:00:00Z"},"error":{}}']) {
      localStorage.setItem(KEY, bad);
      expect(loadStepsCheck()).toEqual({ attemptAt: null, readAt: null, raw: null, range: null, status: null, error: null, noRecords: false });
    }
  });

  it('a failed read saves no range, even after a good one', () => {
    localStorage.clear();
    const good = afterAttempt(loadStepsCheck(), now, 'granted', { steps: 12, noRecords: false, start: '2026-12-21T18:30:00.000Z', end: now.toISOString(), error: null });
    expect(good.range).not.toBeNull();
    expect(afterAttempt(good, now, 'granted', { steps: null, noRecords: false, start: null, end: null, error: 'Timed out' }).range).toBeNull();
    expect(afterAttempt(good, now, 'granted', { steps: null, noRecords: false, start: '', end: '', error: 'Timed out' }).range).toBeNull();
  });

  it('formatting never throws', () => {
    expect(rangeLine({ start: '', end: '' })).toBe('—');
    expect(rangeLine(null)).toBe('—');
    for (const bad of ['', 'x', NaN, null, undefined]) expect(when(bad, now)).toBe('Never');
    expect(when('2026-12-22T10:00:00.000Z', now)).toContain('5 min ago');
  });
});
