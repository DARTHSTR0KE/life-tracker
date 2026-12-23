import { describe, expect, it } from 'vitest';
import type { TimedPlan } from './planTime';
import type { RouteTask } from './route';
import { buildWatchPart, watchFaces, type WatchInput, type WatchSpecial } from './watch';

const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const iso = (s: string) => new Date(ist(s)).toISOString();
const task = (over: Partial<RouteTask> & { completed_at?: string }) => ({ id: 't', title: 'Lunch', quadrant: 1, status: 'open', due_date: null, plan_day: '2026-12-22', plan_time: '13:00', created_at: '', deleted_at: null, ...over }) as RouteTask;
const plan = (over: Partial<TimedPlan>) => ({ id: 'p', title: 'Dinner', start_date: '2026-12-22', end_date: null, time: '20:00', kind: 'dinner', deleted_at: null, ...over }) as TimedPlan;
const special = (over: Partial<WatchSpecial>) => ({ id: 'd', kind: 'date_day', date: '2026-12-22', month: null, day: null, repeat_yearly: false, title: 'Date day with {partner}', reminders: null, time: '17:00', started_at: null, plan: [], ...over }) as WatchSpecial;
const input = (over: Partial<WatchInput>): WatchInput => ({ now: new Date(ist('2026-12-22T10:24')), day: '2026-12-22', rolloverMin: 180, theme: 'vice', tasks: [], plans: [], specialDays: [], partner: 'Coony', ...over });
const today = (over: Partial<WatchInput>) => buildWatchPart(input(over)).days[0].plans;

describe('plans for the watch', () => {
  it('has today and tomorrow, from the start of the day to the next', () => {
    const { days } = buildWatchPart(input({ tasks: [task({}), task({ id: 'u', title: 'Call', plan_day: '2026-12-23', plan_time: '11:30' })] }));
    expect(days.map((d) => [d.from, d.to])).toEqual([
      [ist('2026-12-22T03:00'), ist('2026-12-23T03:00')],
      [ist('2026-12-23T03:00'), ist('2026-12-24T03:00')],
    ]);
    expect(days[0].plans).toEqual([{ id: 't', title: 'Lunch', at: ist('2026-12-22T13:00'), doneAt: null, until: null, route: 'tasks?task=t' }]);
    expect(days[1].plans.map((p) => p.title)).toEqual(['Call']);
  });

  it('puts 00:30 after 23:00, on the day it belongs to', () => {
    const list = today({ tasks: [task({ id: 'late', title: 'Upload', plan_time: '00:30' }), task({ plan_time: '23:00' })] });
    expect(list.map((p) => p.at)).toEqual([ist('2026-12-22T23:00'), ist('2026-12-23T00:30')]);
  });

  it('a ticked task is done from when he ticked it; without a time, a task is not on the road', () => {
    const list = today({ tasks: [task({ status: 'done', completed_at: iso('2026-12-22T09:50') }), task({ id: 'x', plan_time: null }), task({ id: 'y', deleted_at: iso('2026-12-22T09:00') }), task({ id: 'z', status: 'parked' })] });
    expect(list).toHaveLength(1);
    expect(list[0].doneAt).toBe(ist('2026-12-22T09:50'));
  });

  it('a plan is done when it is over', () => {
    const [p] = today({ plans: [plan({ end_time: '22:00' })] });
    expect(p).toMatchObject({ title: 'Dinner', at: ist('2026-12-22T20:00'), doneAt: ist('2026-12-22T22:00'), route: 'us/plans?open=p' });
  });

  it('calendar events are not asked for at all', () => {
    expect(Object.keys(input({}))).not.toContain('events');
  });

  it('on a date day its stops are the plans, and open tasks wait', () => {
    const d = special({ time: null, plan: [{ id: 'b', time: '19:30', title: 'Dinner with {partner}' }, { id: 'a', time: '17:00', title: 'Film' }, { id: 'c', time: null, title: 'Maybe ice cream' }] });
    const list = today({ specialDays: [d], tasks: [task({}), task({ id: 'v', title: 'Walk', plan_time: '09:30', status: 'done', completed_at: iso('2026-12-22T09:55') })] });
    expect(list.map((p) => [p.title, p.at, p.until])).toEqual([
      ['Walk', ist('2026-12-22T09:30'), null],
      ['Film', ist('2026-12-22T17:00'), ist('2026-12-22T19:30')],
      ['Dinner with Coony', ist('2026-12-22T19:30'), ist('2026-12-23T03:00')],
    ]);
  });
  it('a date day with only a time has their name', () => {
    expect(today({ specialDays: [special({})] })[0]).toMatchObject({ title: 'Coony', at: ist('2026-12-22T17:00') });
  });
});

describe('which face, and when', () => {
  const faces = (over: Partial<WatchInput>) => watchFaces(input(over)).map((f) => [f.from, f.kind]);
  const now = ist('2026-12-22T10:24');

  it('every day, when nothing is special', () => {
    expect(faces({})).toEqual([[now, '']]);
  });
  it('a date day from its first plan until the new day starts', () => {
    expect(faces({ specialDays: [special({})] })).toEqual([[now, ''], [ist('2026-12-22T17:00'), 'date'], [ist('2026-12-23T03:00'), '']]);
  });
  it('started early: from now', () => {
    expect(faces({ specialDays: [special({ started_at: iso('2026-12-22T10:00') })] })[0]).toEqual([now, 'date']);
  });
  it('without a time: from the morning', () => {
    expect(faces({ now: new Date(ist('2026-12-22T08:00')), specialDays: [special({ time: null })] })[1]).toEqual([ist('2026-12-22T09:00'), 'date']);
  });
  it('ended by hand: every day again, and it stays so', () => {
    expect(faces({ now: new Date(ist('2026-12-22T21:00')), ended: { id: 'd', day: '2026-12-22' }, specialDays: [special({})] })).toEqual([[ist('2026-12-22T21:00'), '']]);
  });
  it('a film for three hours, together or apart, also past midnight', () => {
    const film = special({ kind: 'movie_night', time: '23:30' });
    expect(faces({ specialDays: [film] })).toEqual([[now, ''], [ist('2026-12-22T23:30'), 'movie'], [ist('2026-12-23T02:30'), '']]);
    expect(faces({ specialDays: [{ ...film, apart: true }] })[1][1]).toBe('apart');
  });
  it('a film past midnight at 00:30 belongs to that evening', () => {
    expect(faces({ specialDays: [special({ kind: 'movie_night', time: '00:30' })] })[1][0]).toBe(ist('2026-12-23T00:30'));
  });
  it('a date day goes before the film in it', () => {
    expect(faces({ specialDays: [special({}), special({ id: 'm', kind: 'movie_night', time: '21:00' })] }).map((f) => f[1])).toEqual(['', 'date', '']);
  });
  it('knows them a month ahead, so the phone can stay closed', () => {
    expect(faces({ specialDays: [special({ date: '2027-01-15' })] })[1]).toEqual([ist('2027-01-15T17:00'), 'date']);
    expect(faces({ specialDays: [special({ date: '2027-03-15' })] })).toHaveLength(1);
  });
});
