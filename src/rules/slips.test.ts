import { describe, expect, it } from 'vitest';
import { asksEasier, nthSlip, SLIP_EASIER, SLIP_REASONS, slipDay, slipOf } from './slips';

const D = '2027-01-04';
const task = (o: object = {}) => ({ quadrant: 1 as const, status: 'open' as const, due_date: null, plan_day: D, created_at: '2027-01-02T05:00:00.000Z', deleted_at: null, ...o });

describe('what slips', () => {
  it('its day was today or earlier, and it moves to another day or Someday', () => {
    expect(slipOf(task(), task({ plan_day: '2027-01-05' }), D)).toEqual({ day: D, moved_to: '2027-01-05' });
    expect(slipOf(task({ plan_day: '2027-01-02' }), task(), D)).toEqual({ day: '2027-01-02', moved_to: D });
    expect(slipOf(task(), task({ quadrant: 4, plan_day: null }), D)).toEqual({ day: D, moved_to: 'someday' });
    expect(slipOf(task(), task({ status: 'parked' }), D)).toEqual({ day: D, moved_to: 'someday' });
    expect(slipOf(task(), task({ quadrant: 2, plan_day: null }), D)).toEqual({ day: D, moved_to: null });
  });
  it('without a day of its own: the day it must be done by, or the day it was added to Today', () => {
    expect(slipDay(task({ plan_day: null, due_date: '2027-01-03' }), D)).toBe('2027-01-03');
    expect(slipDay(task({ plan_day: null }), D)).toBe('2027-01-02');
  });
  it('not a later time the same day, not one for later, not a parked, finished or dayless one', () => {
    expect(slipOf(task({ plan_time: '10:00' }), task({ plan_time: '18:00' }), D)).toBeNull();
    expect(slipOf(task({ plan_day: '2027-01-05' }), task({ plan_day: '2027-01-06' }), D)).toBeNull();
    expect(slipOf(task({ status: 'parked' }), task({ plan_day: '2027-01-06' }), D)).toBeNull();
    expect(slipOf(task({ quadrant: 2, plan_day: null }), task({ quadrant: 4, plan_day: null }), D)).toBeNull();
    expect(slipOf(task(), task({ status: 'done' }), D)).toBeNull();
    expect(slipOf(task(), task({ deleted_at: 'x' }), D)).toBeNull();
  });
  it('the how-manieth time counts other days only', () => {
    expect(nthSlip([], D)).toBe(1);
    expect(nthSlip([{ day: D }], D)).toBe(1);
    expect(nthSlip([{ day: '2027-01-02' }, { day: '2027-01-03', deleted_at: 'x' }, { day: '2027-01-01' }], D)).toBe(3);
  });
  it('from the second time on there is one more question, once', () => {
    expect([1, 2, 3].map((nth) => asksEasier({ nth, easier: null }))).toEqual([false, true, true]);
    expect(asksEasier({ nth: 2, easier: 'smaller' })).toBe(false);
  });
  it('six reasons and three answers', () => {
    expect(SLIP_REASONS.map((r) => r.code)).toEqual(['too_big', 'no_start', 'came_up', 'longer', 'forgot', 'no_mood']);
    expect(SLIP_EASIER.map((r) => r.code)).toEqual(['smaller', 'more_time', 'ask_first']);
  });
});
