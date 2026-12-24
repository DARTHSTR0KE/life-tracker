import { describe, expect, it } from 'vitest';
import { MY_DAY } from './myDay';
import type { TimedPlan } from './planTime';
import type { RouteTask } from './route';
import { buildWatchPart, watchFaces, type WatchInput, type WatchSpecial } from './watch';

const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const iso = (s: string) => new Date(ist(s)).toISOString();
const task = (over: Partial<RouteTask> & { completed_at?: string }) => ({ id: 't', title: 'Lunch', quadrant: 1, status: 'open', due_date: null, plan_day: '2026-12-22', plan_time: '13:00', created_at: '', deleted_at: null, ...over }) as RouteTask;
const plan = (over: Partial<TimedPlan>) => ({ id: 'p', title: 'Dinner', start_date: '2026-12-22', end_date: null, time: '20:00', kind: 'dinner', deleted_at: null, ...over }) as TimedPlan;
const special = (over: Partial<WatchSpecial>) => ({ id: 'd', kind: 'date_day', date: '2026-12-22', month: null, day: null, repeat_yearly: false, title: 'Date day with {partner}', reminders: null, time: '17:00', started_at: null, plan: [], ...over }) as WatchSpecial;
const input = (over: Partial<WatchInput>): WatchInput => ({ now: new Date(ist('2026-12-22T10:24')), day: '2026-12-22', rolloverMin: 0, myDay: MY_DAY, theme: 'vice', tasks: [], plans: [], specialDays: [], partner: 'Coony', ...over });
const today = (over: Partial<WatchInput>) => buildWatchPart(input(over)).days[0].plans;

describe('plans for the watch', () => {
  it('has today and tomorrow, from when he sleeps to when he sleeps again', () => {
    const { days } = buildWatchPart(input({ tasks: [task({}), task({ id: 'u', title: 'Call', plan_day: '2026-12-23', plan_time: '11:30' })] }));
    expect(days.map((d) => [d.from, d.to])).toEqual([
      [ist('2026-12-22T02:00'), ist('2026-12-23T02:00')],
      [ist('2026-12-23T02:00'), ist('2026-12-24T02:00')],
    ]);
    expect(days[0].plans).toEqual([{ id: 't', title: 'Lunch', at: ist('2026-12-22T13:00'), doneAt: null, until: null, route: 'tasks?task=t' }]);
    expect(days[1].plans.map((p) => p.title)).toEqual(['Call']);
  });

  it('puts 00:30 of the next date after 23:00, on the last part of the road', () => {
    const list = today({ tasks: [task({ id: 'late', title: 'Upload', plan_day: '2026-12-23', plan_time: '00:30' }), task({ plan_time: '23:00' })] });
    expect(list.map((p) => p.at)).toEqual([ist('2026-12-22T23:00'), ist('2026-12-23T00:30')]);
  });

  it('at 00:20 the road is still last night, and at 02:00 the next one begins', () => {
    const tasks = [task({ id: 'late', title: 'Upload', plan_day: '2026-12-23', plan_time: '00:50' }), task({ id: 'gym', title: 'Gym', plan_day: '2026-12-23', plan_time: '10:00' })];
    const at = (t: string) => buildWatchPart(input({ now: new Date(ist(t)), day: '2026-12-23', tasks })).days.map((d) => d.plans.map((p) => p.title));
    expect(at('2026-12-23T00:20')).toEqual([['Upload'], ['Gym']]);
    expect(at('2026-12-23T02:00')).toEqual([['Gym'], []]);
  });

  it('a task for tonight, after midnight, does not wait for the date day that begins then', () => {
    const tasks = [task({ id: 'late', title: 'Upload', plan_day: '2026-12-23', plan_time: '00:50' }), task({ id: 'gym', title: 'Gym', plan_day: '2026-12-23', plan_time: '10:00' })];
    const { days } = buildWatchPart(input({ tasks, specialDays: [special({ date: '2026-12-23' })] }));
    expect(days.map((d) => d.plans.map((p) => p.title))).toEqual([['Upload'], ['Date day']]);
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

  it('calendar events are there like plans, green when over; hidden titles say "Busy"; all day is not on the road', () => {
    const event = (o: object) => ({ id: 'x', event_id: '7', calendar: 'w', calendar_name: 'Work', colour: null, title: 'Client review', starts_at: iso('2026-12-22T15:00'), ends_at: iso('2026-12-22T16:00'), all_day: false, place: null, ...o });
    const events = [event({}), event({ id: 'y', event_id: '8', title: 'Holiday', all_day: true })];
    const want = { id: `cal:7@${ist('2026-12-22T15:00')}`, title: 'Client review', at: ist('2026-12-22T15:00'), doneAt: ist('2026-12-22T16:00'), until: null, route: 'today' };
    expect(today({ events })).toEqual([want]);
    expect(today({ events, hideTitles: true })).toEqual([{ ...want, title: 'Busy' }]);
    // Never where or whose.
    expect(JSON.stringify(buildWatchPart(input({ events: [event({ place: 'Studio' })] })))).not.toMatch(/Studio|Work/);
  });

  it('counts what is open on each date, and nothing from before', () => {
    const tasks = [
      task({}), task({ id: 'any', plan_time: null }), task({ id: 'old', plan_day: '2026-12-21' }), task({ id: 'some', plan_day: null, quadrant: 4 }),
      task({ id: 'did', status: 'done', completed_at: iso('2026-12-22T09:50') }), task({ id: 'next', plan_day: '2026-12-23', plan_time: null }),
    ];
    const { counts, say } = buildWatchPart(input({ tasks }));
    expect(counts.map((c) => [c.from, [...c.open].sort(), c.done])).toEqual([
      [ist('2026-12-22T00:00'), ['any', 't'], true],
      [ist('2026-12-23T00:00'), ['next'], false],
      [ist('2026-12-24T00:00'), [], false],
    ]);
    expect(say).toEqual({ todo: '{n} to do', left: '{n} left', done: 'All done', free: 'Free day' });
    // On a date day the tasks wait.
    expect(buildWatchPart(input({ tasks, specialDays: [special({})] })).counts[0].open).toEqual([]);
  });

  it('on a date day its stops are the plans, and open tasks wait', () => {
    const d = special({ time: null, plan: [{ id: 'b', time: '19:30', title: 'Dinner with {partner}' }, { id: 'a', time: '17:00', title: 'Film' }, { id: 'c', time: null, title: 'Maybe ice cream' }] });
    const list = today({ specialDays: [d], tasks: [task({}), task({ id: 'v', title: 'Walk', plan_time: '09:30', status: 'done', completed_at: iso('2026-12-22T09:55') })] });
    expect(list.map((p) => [p.title, p.at, p.until])).toEqual([
      ['Walk', ist('2026-12-22T09:30'), null],
      ['Film', ist('2026-12-22T17:00'), ist('2026-12-22T19:30')],
      ['Dinner', ist('2026-12-22T19:30'), ist('2026-12-23T02:00')],
    ]);
  });
  it('a date day or film without stops says what it is, never a name, and once it is on that they are at it', () => {
    const one = (over: Partial<WatchSpecial>) => today({ specialDays: [special({ with_name: 'Vicky', ...over })] })[0];
    expect(one({})).toMatchObject({ title: 'Date day', on: 'Together', at: ist('2026-12-22T17:00') });
    expect(one({ kind: 'movie_night' })).toMatchObject({ title: 'Movie night', on: 'Together' });
    expect(one({ kind: 'movie_night', apart: true })).toMatchObject({ title: 'Movie night', on: 'Each at home' });
    const official = special({ id: 'o', kind: 'anniversary', date: null, month: 5, day: 17, since_year: 2025, title: 'Made it official' } as Partial<WatchSpecial>);
    expect(today({ specialDays: [special({}), official] }).map((p) => p.on)).toContain('Day 584 together');
  });
});

describe('which face, and when', () => {
  const faces = (over: Partial<WatchInput>) => watchFaces(input(over)).map((f) => [f.from, f.kind]);
  const now = ist('2026-12-22T10:24');

  it('every day, when nothing is special', () => {
    expect(faces({})).toEqual([[now, '']]);
  });
  it('a date day from its first plan until he sleeps', () => {
    expect(faces({ specialDays: [special({})] })).toEqual([[now, ''], [ist('2026-12-22T17:00'), 'date'], [ist('2026-12-23T02:00'), '']]);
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
  it('ended by hand after midnight: it does not come back either', () => {
    const over = { now: new Date(ist('2026-12-23T00:40')), day: '2026-12-23', ended: { id: 'd', day: '2026-12-23' } };
    expect(faces({ ...over, specialDays: [special({})] })).toEqual([[ist('2026-12-23T00:40'), '']]);
    expect(faces({ ...over, specialDays: [special({ kind: 'movie_night', time: '23:30' })] })).toEqual([[ist('2026-12-23T00:40'), '']]);
  });
  it('a film for three hours, together or apart, also past midnight', () => {
    const film = special({ kind: 'movie_night', time: '23:30' });
    expect(faces({ specialDays: [film] })).toEqual([[now, ''], [ist('2026-12-22T23:30'), 'movie'], [ist('2026-12-23T02:30'), '']]);
    expect(faces({ specialDays: [{ ...film, apart: true }] })[1][1]).toBe('apart');
  });
  it('a film at 00:30 is on its own date', () => {
    expect(faces({ specialDays: [special({ kind: 'movie_night', date: '2026-12-23', time: '00:30' })] })[1][0]).toBe(ist('2026-12-23T00:30'));
  });
  it('a date day goes before the film in it', () => {
    expect(faces({ specialDays: [special({}), special({ id: 'm', kind: 'movie_night', time: '21:00' })] }).map((f) => f[1])).toEqual(['', 'date', '']);
  });
  it('knows them a month ahead, so the phone can stay closed', () => {
    expect(faces({ specialDays: [special({ date: '2027-01-15' })] })[1]).toEqual([ist('2027-01-15T17:00'), 'date']);
    expect(faces({ specialDays: [special({ date: '2027-03-15' })] })).toHaveLength(1);
  });
});
