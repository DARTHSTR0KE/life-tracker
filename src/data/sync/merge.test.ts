import { describe, expect, it } from 'vitest';
import type { HabitDay } from '../db';
import { mergeHabitDay, newerWins } from './merge';

const base: HabitDay = {
  id: 'd',
  user_id: null,
  created_at: '2026-12-18T00:00:00.000Z',
  updated_at: '2026-12-18T00:00:00.000Z',
  deleted_at: null,
  day: '2026-12-18',
  steps: 0,
  steps_source: 'manual',
  steps_synced_at: null,
  pushups_done: false,
  plank_done: false,
  pages_read: 0,
  status: 'open',
  field_at: {},
};

describe('mergeHabitDay', () => {
  it('a tick on either device counts', () => {
    const a = { ...base, pushups_done: true, updated_at: '2026-12-18T05:00:00.000Z', field_at: { pushups_done: '2026-12-18T05:00:00.000Z' } };
    const b = { ...base, plank_done: true, updated_at: '2026-12-18T06:00:00.000Z', field_at: { plank_done: '2026-12-18T06:00:00.000Z' } };
    const m1 = mergeHabitDay(a, b);
    const m2 = mergeHabitDay(b, a);
    for (const m of [m1, m2]) {
      expect(m.pushups_done).toBe(true);
      expect(m.plank_done).toBe(true);
      expect(m.updated_at).toBe('2026-12-18T06:00:00.000Z');
    }
  });

  it('an untick wins only when it is the later change to that habit', () => {
    const ticked = { ...base, pushups_done: true, field_at: { pushups_done: '2026-12-18T05:00:00.000Z' } };
    const laterUntick = { ...base, pushups_done: false, field_at: { pushups_done: '2026-12-18T07:00:00.000Z' } };
    expect(mergeHabitDay(ticked, laterUntick).pushups_done).toBe(false);
    expect(mergeHabitDay(laterUntick, ticked).pushups_done).toBe(false);
    const earlierUntick = { ...base, pushups_done: false, field_at: { pushups_done: '2026-12-18T04:00:00.000Z' } };
    expect(mergeHabitDay(ticked, earlierUntick).pushups_done).toBe(true);
  });

  it('steps and pages follow their own later change', () => {
    const a = { ...base, steps: 9000, pages_read: 4, field_at: { steps: '2026-12-18T09:00:00.000Z', pages_read: '2026-12-18T05:00:00.000Z' } };
    const b = { ...base, steps: 3000, pages_read: 12, field_at: { steps: '2026-12-18T06:00:00.000Z', pages_read: '2026-12-18T08:00:00.000Z' } };
    const m = mergeHabitDay(a, b);
    expect(m.steps).toBe(9000);
    expect(m.pages_read).toBe(12);
  });

  it('a settled day never goes back to open', () => {
    const settled = { ...base, status: 'done' as const, updated_at: '2026-12-19T05:00:00.000Z' };
    const stale = { ...base, status: 'open' as const, updated_at: '2026-12-19T06:00:00.000Z' };
    expect(mergeHabitDay(settled, stale).status).toBe('done');
    const repaired = { ...base, status: 'repaired' as const, updated_at: '2026-12-19T07:00:00.000Z' };
    expect(mergeHabitDay(settled, repaired).status).toBe('repaired');
    expect(mergeHabitDay(repaired, settled).status).toBe('repaired');
  });
});

describe('newerWins', () => {
  it('keeps the later updated_at; ties go to the incoming row', () => {
    const a = { updated_at: '2026-12-18T05:00:00.000Z', v: 'a' };
    const b = { updated_at: '2026-12-18T06:00:00.000Z', v: 'b' };
    expect(newerWins(a, b).v).toBe('b');
    expect(newerWins(b, a).v).toBe('b');
    expect(newerWins(a, { ...a, v: 'c' }).v).toBe('c');
  });
});
