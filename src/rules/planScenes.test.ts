// Plans in the order of what Ro does (the widgets: widgetMoments.test.ts).
import { describe, expect, it } from 'vitest';
import { MY_DAY } from './myDay';
import type { TimedPlan } from './planTime';
import { activityNow, type LiveDay, type SceneInput } from './scene';

const RULE = 0;
const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const plan = (o: Partial<TimedPlan>): TimedPlan => ({ id: 'goa', title: 'Flight to Goa', start_date: '2027-02-05', end_date: '2027-02-08', time: '14:35', place: null, kind: 'trip', going_by: 'flight', leave_at: '11:30', with_name: '{partner}', deleted_at: null, ...o });
const HOURS = { start: MY_DAY.sleep, end: MY_DAY.wake };

describe('the order of what Ro does', () => {
  const see = (t: string, plans: TimedPlan[], o: Partial<SceneInput> = {}) => activityNow({ now: ist(t), rolloverMin: RULE, specialDays: [], goodnightDay: null, quiet: HOURS, myDay: MY_DAY, focusRunning: false, gameRunning: false, lastPagesAt: null, plans, ...o });
  it('a plan that is on beats sleep and timers; one later today doesn’t', () => {
    const night = plan({ time: '05:00', leave_at: '03:30', end_date: null });
    expect(see('2027-02-05T04:00', [night])).toBe('plan');
    expect(see('2027-02-05T04:00', [plan({})])).toBe('sleep');
    expect(see('2027-02-05T10:00', [plan({})])).toBe('plan');
    expect(see('2027-02-05T10:00', [plan({})], { focusRunning: true })).toBe('work');
    expect(see('2027-02-05T12:00', [plan({})], { focusRunning: true })).toBe('plan');
  });
  it('a date day going on beats everything', () => {
    const live: LiveDay = { id: 'd', kind: 'date_day', date: '2027-02-05', started_at: new Date(ist('2027-02-05T11:00')).toISOString() };
    expect(see('2027-02-05T15:00', [plan({})], { specialDays: [live] })).toBe('date');
  });
  it('away he walks instead of working, and still sleeps', () => {
    expect(see('2027-02-08T15:00', [plan({})])).toBe('walk'); // a Monday
    expect(see('2027-02-08T15:00', [])).toBe('work');
    expect(see('2027-02-07T04:00', [plan({})])).toBe('sleep');
    expect(see('2027-02-09T15:00', [plan({})])).toBe('work');
  });
  it('"other" is his usual day until it is on', () => {
    const p = plan({ kind: 'other', going_by: null, end_date: null, time: '15:00', leave_at: null, title: 'Vicky’s place' });
    expect(see('2027-02-05T14:00', [p])).toBe('work');
    expect(see('2027-02-05T15:30', [p])).toBe('walk');
  });
});
