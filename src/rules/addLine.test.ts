import { describe, expect, it } from 'vitest';
import { addRow } from './addLine';
import { parseQuickAdd } from './quickAdd';

// Tuesday 22 December 2026, 15:00 in India.
const now = Date.parse('2026-12-22T15:00:00+05:30');
const today = '2026-12-22';
const row = (s: string, to: Parameters<typeof addRow>[1] = 'line', starred = false) => {
  const r = addRow(parseQuickAdd(s, now), to, today, starred);
  return [r.quadrant, r.plan_day, r.plan_time, r.due_date];
};

describe('where a line goes', () => {
  it('is for today, however long it is, and never a big one unless he stars it', () => {
    expect(row('write the report 3 hours')).toEqual([3, today, null, null]);
    expect(row('call the bank ~15 min')).toEqual([3, today, null, null]);
    expect(row('write the report', 'today', true)).toEqual([1, today, null, null]);
  });
  it('goes by the day and time in the line', () => {
    expect(row('call mum 7 pm')).toEqual([3, today, '19:00', null]);
    expect(row('gym at 7 tomorrow')).toEqual([2, '2026-12-23', '07:00', null]);
    expect(row('gym at 7 tomorrow', 'someday')).toEqual([2, '2026-12-23', '07:00', null]);
  });
  it('“by” a day is when it is due', () => {
    expect(row('send the form by friday')).toEqual([2, null, null, '2026-12-25']);
    expect(row('send the form by friday', 'today')).toEqual([3, today, null, '2026-12-25']);
  });
  it('this week, someday, and now whatever the line says', () => {
    expect(row('sort the photos', 'week')).toEqual([2, null, null, null]);
    expect(row('learn the drums', 'someday')).toEqual([4, null, null, null]);
    expect(row('call mum 7 pm', 'now')).toEqual([3, today, null, null]);
  });
});
