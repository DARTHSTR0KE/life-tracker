// Plans in the order of what Ro does, on the widgets, and in the reminders.
import { describe, expect, it } from 'vitest';
import { MY_DAY } from './myDay';
import { planDay, planLeaving } from './notify';
import type { TimedPlan } from './planTime';
import { activityNow, type LiveDay, type SceneInput } from './scene';
import { dateMoments, sceneMoments, type WidgetDay } from './widgetMoments';

const RULE = 180;
const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const plan = (o: Partial<TimedPlan>): TimedPlan => ({ id: 'goa', title: 'Flight to Goa', start_date: '2027-02-05', end_date: '2027-02-08', time: '14:35', place: null, kind: 'trip', going_by: 'flight', leave_at: '11:30', with_name: '{partner}', deleted_at: null, ...o });
const film = plan({ id: 'film', title: 'Movie with Vicky', kind: 'movie', going_by: null, end_date: null, time: '21:30', leave_at: null, with_name: 'Vicky' });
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

describe('the widgets', () => {
  const now = ist('2027-02-03T12:00');
  const at = <T extends { from: number }>(list: T[], t: string) => list.filter((m) => m.from <= ist(t)).at(-1)!;
  const today = (plans: TimedPlan[]) => sceneMoments({ now, rolloverMin: RULE, specialDays: [], goodnightDay: null, quiet: HOURS, myDay: MY_DAY, focusEndsAt: null, gameRunning: false, lastPagesAt: null, plans });
  const date = (plans: TimedPlan[], specialDays: WidgetDay[] = []) => dateMoments({ now, rolloverMin: RULE, specialDays, plans, partner: 'Coony' });

  it('Today: packing, then the plane with its words, then "In Goa", then work again', () => {
    const l = today([plan({})]);
    expect(at(l, '2027-02-03T12:00')).toEqual({ from: now, art: 'work' });
    expect(at(l, '2027-02-04T12:00')).toMatchObject({ art: 'plan_packing_pair' });
    expect(at(l, '2027-02-04T12:00').live).toBeUndefined(); // the tasks of that day stay
    expect(at(l, '2027-02-05T10:00')).toMatchObject({ art: 'plan_flight_pair', live: { title: 'Flight to Goa', line: 'Today, 14:35', route: 'today' } });
    expect(at(l, '2027-02-05T18:00')).toMatchObject({ art: 'plan_flight_pair', live: { line: 'Back on Monday' } });
    expect(at(l, '2027-02-06T12:00')).toMatchObject({ art: 'street', live: { title: 'In Goa', line: 'Until Monday' } });
    expect(at(l, '2027-02-08T12:00').live).toMatchObject({ line: 'Home today' });
    expect(at(l, '2027-02-09T12:00')).toEqual({ from: expect.any(Number), art: 'work' });
  });
  it('Today: a film the day before and on the day, its words only while it is on', () => {
    const l = today([film]);
    expect(at(l, '2027-02-04T12:00')).toEqual({ from: expect.any(Number), art: 'plan_cinema' });
    expect(at(l, '2027-02-05T12:00').live).toBeUndefined();
    expect(at(l, '2027-02-05T22:00')).toMatchObject({ art: 'plan_cinema', live: { title: 'Movie with Vicky', line: 'Until 00:30' } });
    expect(at(l, '2027-02-06T00:30').art).toBe('game');
  });
  it('Date day: the plan the day before and on the day, unless a special day comes first', () => {
    const l = date([plan({ going_by: 'two_wheeler' })]);
    expect(at(l, '2027-02-03T12:00')).toMatchObject({ art: 'street', title: '{days}' });
    expect(at(l, '2027-02-04T12:00')).toMatchObject({ art: 'plan_packing_pair', title: 'Goa\ntomorrow', line: '14:35', route: 'us/plans?open=goa' });
    expect(at(l, '2027-02-05T12:00')).toMatchObject({ art: 'plan_two_wheeler_pair', title: 'Goa\ntoday' });
    expect(at(l, '2027-02-06T12:00')).toMatchObject({ art: 'street' });
    expect(at(date([film]), '2027-02-04T12:00')).toMatchObject({ art: 'plan_cinema', title: 'Movie\ntomorrow' });
    const day: WidgetDay = { id: 'x', kind: 'date_day', title: 'Date day', date: '2027-02-04', started_at: null };
    expect(at(date([film], [day]), '2027-02-04T12:00')).toMatchObject({ title: 'Date day\ntoday' });
    expect(at(date([film], [day]), '2027-02-05T12:00')).toMatchObject({ title: 'Movie\ntoday' });
  });
});

describe('reminders', () => {
  it('"leave home at", 30 minutes before, also in the night', () => {
    expect(planLeaving([plan({})], ist('2027-02-04T12:00'), RULE)).toMatchObject([{ at: ist('2027-02-05T11:00'), title: 'Flight to Goa', body: 'Leave home at 11:30. That is in 30 minutes.', route: '/' }]);
    expect(planLeaving([plan({ time: '05:00', leave_at: '03:30' })], ist('2027-02-04T12:00'), RULE)).toMatchObject([{ at: ist('2027-02-05T03:00') }]);
  });
  it('no nudges and no bedtime reminder while he is away', () => {
    const run = (noNudge?: { from: number; to: number }[]) =>
      planDay({ now: ist('2027-02-05T10:00'), day: '2027-02-05', rolloverMin: RULE, style: 'persistent', workHours: { ...MY_DAY.work, wake: MY_DAY.wake, sleep: MY_DAY.sleep, days: MY_DAY.workDays }, quiet: HOURS, bedtime: '01:30', habitsDone: 0, topWorkTask: 'Edit', nextHabit: 'Plank', gameRunning: false, noNudge, text: { appName: 'Ro', morning: 'Hi', nudge: () => '{task}', bedtime: 'Bed' } }).map((n) => n.kind);
    expect(run()).toContain('nudge');
    expect(run()).toContain('bedtime');
    expect(run([{ from: ist('2027-02-05T11:30'), to: ist('2027-02-09T03:00') }])).toEqual(['morning']);
  });
});
