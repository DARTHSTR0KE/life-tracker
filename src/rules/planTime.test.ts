import { describe, expect, it } from 'vitest';
import { goesOn, comingPlans, dayOff, nextLine, noNudgeSpans, planMoment, planPhase, planSpan, plansOfDay, type TimedPlan } from './planTime';

const RULE = 0;
const at = (d: string, t: string) => Date.parse(`${d}T${t}:00+05:30`);
const plan = (o: Partial<TimedPlan>): TimedPlan => ({ id: 'p', title: 'Flight to Goa', start_date: '2027-02-05', end_date: null, time: '14:35', place: null, kind: 'trip', going_by: 'flight', deleted_at: null, ...o });
const GOA = plan({ end_date: '2027-02-08', leave_at: '11:30', with_name: '{partner}' });
const phase = (p: TimedPlan, d: string, t: string) => planPhase(p, at(d, t), RULE);

describe('a trip', () => {
  it('packing the day before, the vehicle on the day, a walk until the way back, then gone', () => {
    expect(phase(GOA, '2027-02-03', '12:00')).toBeNull();
    expect(phase(GOA, '2027-02-04', '09:00')).toBe('eve');
    expect(phase(GOA, '2027-02-04', '23:59')).toBe('eve');
    expect(phase(GOA, '2027-02-05', '00:00')).toBe('today');
    expect(phase(GOA, '2027-02-05', '09:00')).toBe('today');
    expect(phase(GOA, '2027-02-05', '11:30')).toBe('now');
    expect(phase(GOA, '2027-02-05', '23:59')).toBe('now');
    expect(phase(GOA, '2027-02-06', '10:00')).toBe('away');
    expect(phase(GOA, '2027-02-08', '20:00')).toBe('away');
    expect(phase(GOA, '2027-02-09', '00:00')).toBeNull();
    const m = (d: string, t: string) => { const x = planMoment([GOA], at(d, t), RULE); return x && [x.scene, x.pair]; };
    expect(m('2027-02-04', '09:00')).toEqual(['packing', true]);
    expect(m('2027-02-05', '09:00')).toEqual(['flight', true]);
    expect(m('2027-02-06', '10:00')).toEqual([null, true]);
  });
  it('ends at the way back when it has a time', () => {
    const p = { ...GOA, end_time: '18:20' };
    expect(phase(p, '2027-02-08', '18:19')).toBe('away');
    expect(phase(p, '2027-02-08', '18:20')).toBeNull();
  });
  it('without a way back it lasts the day', () => {
    expect(phase(plan({}), '2027-02-05', '23:59')).toBe('now');
    expect(phase(plan({}), '2027-02-06', '00:00')).toBeNull();
  });
  it('a night train is still on after midnight', () => {
    const p = plan({ going_by: 'train', time: '22:30', end_date: '2027-02-08' });
    expect(phase(p, '2027-02-06', '04:29')).toBe('now');
    expect(phase(p, '2027-02-06', '04:30')).toBe('away');
    expect(phase({ ...p, end_date: null }, '2027-02-06', '04:29')).toBe('now');
    expect(phase({ ...p, end_date: null }, '2027-02-06', '04:30')).toBeNull();
  });
  it('leaving the evening before a night flight', () => {
    const p = plan({ start_date: '2027-02-06', time: '04:10', leave_at: '23:45' });
    expect(planSpan(p, RULE)).toMatchObject({ leave: at('2027-02-05', '23:45'), first: '2027-02-06' });
    expect(phase(p, '2027-02-05', '20:00')).toBe('eve');
    expect(phase(p, '2027-02-06', '00:30')).toBe('now');
  });
  it('a flight at 00:30 is on its own date', () => {
    const p = plan({ start_date: '2027-02-06', time: '00:30' });
    expect(planSpan(p, RULE)).toMatchObject({ first: '2027-02-06', last: '2027-02-06' });
    expect(plansOfDay([p], '2027-02-05', RULE)).toHaveLength(0);
    expect(plansOfDay([p], '2027-02-06', RULE)).toHaveLength(1);
  });
  it('"On my way" starts it early', () => {
    const p = { ...GOA, left_at: new Date(at('2027-02-05', '11:00')).toISOString() };
    expect(phase(p, '2027-02-05', '11:05')).toBe('now');
  });
  it('without a time it is the day, and sleep still comes first', () => {
    expect(phase(plan({ time: null }), '2027-02-05', '16:00')).toBe('today');
  });
});

describe('an evening out', () => {
  it('lasts as long as its kind says', () => {
    const len = (o: Partial<TimedPlan>) => { const s = planSpan(plan({ going_by: null, time: '19:00', ...o }), RULE); return (s.to - s.from) / 60_000; };
    expect(len({ kind: 'movie' })).toBe(180);
    expect(len({ kind: 'show' })).toBe(240);
    expect(len({ kind: 'dinner' })).toBe(120);
    expect(len({ kind: 'friends' })).toBe(240);
    expect(len({ kind: 'gym' })).toBe(90);
    expect(len({ kind: 'other' })).toBe(60);
    expect(len({ kind: 'wedding' })).toBe(6 * 60); // until 1:00
    expect(len({ kind: 'wedding', time: '11:00' })).toBe(13 * 60); // the whole day
    expect(len({ kind: 'movie', end_time: '21:40' })).toBe(160);
    expect(len({ kind: 'show', time: '22:00', end_time: '01:00' })).toBe(180);
  });
  it('has no day before in the app, only on the widgets', () => {
    const p = plan({ kind: 'movie', going_by: null, time: '21:30' });
    expect(planMoment([p], at('2027-02-04', '12:00'), RULE)).toBeNull();
    expect(planMoment([p], at('2027-02-04', '12:00'), RULE, true)).toMatchObject({ phase: 'eve', scene: 'cinema', pair: false });
    expect(planMoment([p], at('2027-02-05', '12:00'), RULE)).toMatchObject({ phase: 'today', scene: 'cinema' });
    expect(planMoment([p], at('2027-02-06', '00:29'), RULE)?.phase).toBe('now');
    expect(planMoment([p], at('2027-02-06', '00:30'), RULE)).toBeNull();
  });
  it('what is on now wins, then today, then the packing, then being away', () => {
    const dinner = plan({ id: 'd', title: 'Dinner', kind: 'dinner', going_by: null, start_date: '2027-02-06', time: '20:30' });
    const next = plan({ id: 'n', title: 'Train to Pune', going_by: 'train', start_date: '2027-02-07', time: '08:00' });
    const ids = (t: number) => planMoment([next, GOA, dinner], t, RULE)?.plan.id;
    expect(ids(at('2027-02-06', '12:00'))).toBe('d');
    expect(ids(at('2027-02-06', '23:00'))).toBe('n');
    expect(planMoment([GOA], at('2027-02-06', '12:00'), RULE)?.phase).toBe('away');
  });
});

describe('several days and every week', () => {
  const wedding = plan({ id: 'w', title: 'Riya’s wedding', kind: 'wedding', going_by: null, time: '18:00', start_date: '2027-02-11', end_date: '2027-02-13' });
  const gym = plan({ id: 'g', title: 'Gym', kind: 'gym', going_by: null, time: '08:00', start_date: '2027-02-01', repeat_weekly: true });
  it('a wedding is there on each of its days', () => {
    expect(['2027-02-10', '2027-02-11', '2027-02-12', '2027-02-13', '2027-02-14'].map((d) => plansOfDay([wedding], d, RULE).length)).toEqual([0, 1, 1, 1, 0]);
    expect(planMoment([wedding], at('2027-02-12', '12:00'), RULE)).toMatchObject({ phase: 'today', scene: 'wedding' });
  });
  it('the gym comes back every week, one line in the list, and has no eve', () => {
    expect(['2027-02-01', '2027-02-08', '2027-02-09', '2027-02-15', '2027-01-25'].map((d) => plansOfDay([gym], d, RULE).length)).toEqual([1, 1, 0, 1, 0]);
    expect(planPhase({ ...gym, start_date: '2027-02-08' }, at('2027-02-08', '08:30'), RULE)).toBe('now');
    expect(comingPlans([gym], at('2027-02-02', '12:00'), RULE).map((p) => p.start_date)).toEqual(['2027-02-08']);
    expect(comingPlans([gym], at('2027-02-08', '08:30'), RULE).map((p) => p.start_date)).toEqual(['2027-02-08']);
    expect(comingPlans([gym], at('2027-02-08', '12:00'), RULE).map((p) => p.start_date)).toEqual(['2027-02-15']);
    expect(comingPlans([gym], at('2026-12-01', '12:00'), RULE).map((p) => p.start_date)).toEqual(['2027-02-01']);
    expect(planMoment([gym], at('2027-02-07', '12:00'), RULE, true)).toBeNull();
  });
});

it('one quiet line, up to seven days before, never for a weekly one', () => {
  expect(nextLine([GOA], at('2027-01-28', '12:00'), RULE)).toBeNull();
  expect(nextLine([GOA], at('2027-01-29', '12:00'), RULE)).toMatchObject({ inDays: 7 });
  expect(nextLine([GOA], at('2027-02-04', '12:00'), RULE)).toMatchObject({ inDays: 1 });
  expect(nextLine([GOA], at('2027-02-05', '12:00'), RULE)).toBeNull();
});

it('the rest can wait on trips, weddings and comic con only', () => {
  expect(dayOff([GOA], at('2027-02-04', '12:00'), RULE)).toBeNull();
  expect(dayOff([GOA], at('2027-02-05', '08:00'), RULE)?.id).toBe('p');
  expect(dayOff([GOA], at('2027-02-07', '08:00'), RULE)?.id).toBe('p');
  expect(dayOff([plan({ kind: 'dinner' })], at('2027-02-05', '08:00'), RULE)).toBeNull();
  expect(dayOff([plan({ kind: 'comic_con', time: null })], at('2027-02-05', '08:00'), RULE)?.id).toBe('p');
});

it('no nudges while travelling, at a wedding or during a show', () => {
  expect(noNudgeSpans([GOA], at('2027-02-05', '09:00'), RULE)).toEqual([{ from: at('2027-02-05', '11:30'), to: at('2027-02-09', '00:00') }]);
  expect(noNudgeSpans([plan({ kind: 'dinner', going_by: null })], at('2027-02-05', '09:00'), RULE)).toEqual([]);
});

it('a calendar event has its scene only while it is on, and changes nothing else', () => {
  const e = plan({ event: true, end_date: null, end_time: '17:00' });
  expect(planMoment([e], at('2027-02-04', '12:00'), RULE, true)).toBeNull();
  expect(planMoment([e], at('2027-02-05', '12:00'), RULE)).toBeNull();
  expect(planMoment([e], at('2027-02-05', '15:00'), RULE)).toMatchObject({ phase: 'now', scene: 'flight' });
  expect(dayOff([e], at('2027-02-05', '15:00'), RULE)).toBeNull();
});

describe('30 more min', () => {
  const call = { id: 'cal:1', title: 'Client call', start_date: '2026-12-22', end_date: null, time: '14:00', end_time: '14:45', place: null, deleted_at: null } as unknown as TimedPlan & { id: string };
  const until = Date.parse('2026-12-22T15:20:00+05:30');
  it('what is on goes on until then, and only that', () => {
    expect(goesOn(call, { id: 'cal:1', until }).end_time).toBe('15:20');
    expect(goesOn(call, { id: 'cal:2', until })).toBe(call);
    expect(goesOn(call, null)).toBe(call);
    // It never makes it shorter.
    expect(goesOn(call, { id: 'cal:1', until: until - 60 * 60_000 })).toBe(call);
  });
});
