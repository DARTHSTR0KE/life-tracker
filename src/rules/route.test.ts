import { describe, expect, it } from 'vitest';
import { aboutTime, clearedBySix, dayRoute, hourRange, minutesLeft, stackRows, suggestTimes, taskView, todayTasks, wrapUpTime, type RouteTask } from './route';

const today = '2026-12-22';
const task = (id: string, p: Partial<RouteTask> = {}): RouteTask => ({
  id, title: id, list: 'work', quadrant: 1, status: 'open', due_date: null, sort_order: 0, completed_day: null, completed_at: null, deleted_at: null, estimate_min: null, plan_day: null, plan_time: null, ...p,
});

describe('where a task shows', () => {
  it('follows the box when it has no day', () => {
    expect([1, 2, 3, 4].map((q) => taskView(task('t', { quadrant: q as 1 }), today))).toEqual(['today', 'week', 'today', 'someday']);
    expect(taskView(task('t', { status: 'parked' }), today)).toBe('someday');
  });
  it('a planned day wins: later is this week, today or gone is today', () => {
    expect(taskView(task('t', { plan_day: '2026-12-23' }), today)).toBe('week');
    expect(taskView(task('t', { quadrant: 2, plan_day: today }), today)).toBe('today');
    expect(taskView(task('t', { quadrant: 4, plan_day: '2026-12-20' }), today)).toBe('today');
  });
  it('due today or earlier is for today', () => {
    expect(taskView(task('t', { quadrant: 2, due_date: today }), today)).toBe('today');
    expect(taskView(task('t', { quadrant: 2, due_date: '2026-12-24' }), today)).toBe('week');
  });
});

describe('the route', () => {
  const steps = [
    { id: 's1', task_id: 'a', title: 'x', done: true, sort_order: 0, est_min: 10 },
    { id: 's2', task_id: 'a', title: 'y', done: false, sort_order: 1, est_min: 20 },
  ];
  const tasks = [
    task('quick', { quadrant: 3, estimate_min: 15 }),
    task('a', { estimate_min: 60 }),
    task('late', { plan_day: today, plan_time: '18:30' }),
    task('early', { quadrant: 2, plan_day: today, plan_time: '16:00', estimate_min: 45 }),
    task('week', { quadrant: 2 }),
  ];
  const input = { tasks, steps, events: [{ id: 'p', kind: 'plan' as const, title: 'Dinner', time: '17:00' }, { id: 'q', kind: 'date' as const, title: 'Date day', time: null }], today, nowId: null, doneToday: [task('z', { status: 'done' })] };
  it('is now, then timed things in order, then whenever', () => {
    const r = dayRoute(input);
    expect(r.now?.id).toBe('a');
    expect(r.later.map((s) => s.id)).toEqual(['early', 'p', 'late']);
    expect(r.whenever.map((s) => s.id)).toEqual(['quick', 'q']);
    expect([r.left, r.leftMin, r.done.length]).toEqual([4, 80, 1]);
  });
  it('the running or pinned task is now, from any box', () => {
    const r = dayRoute({ ...input, nowId: 'week' });
    expect(r.now?.id).toBe('week');
    expect(r.whenever.map((s) => s.id)).toEqual(['a', 'quick', 'q']);
  });
  it('is empty on an empty day', () => expect(dayRoute({ ...input, tasks: [], events: [], doneToday: [] })).toEqual({ done: [], now: null, later: [], whenever: [], left: 0, leftMin: null }));
  it('orders today by what matters, then quick ones', () => expect(todayTasks(tasks, today).map((t) => t.id)).toEqual(['a', 'late', 'early', 'quick']));
  it('uses the open steps for the time left when they all have one', () => {
    expect(minutesLeft(task('a', { estimate_min: 60 }), steps)).toBe(20);
    expect(minutesLeft(task('a', { estimate_min: 60 }), [{ ...steps[1], est_min: null }])).toBe(60);
  });
  it('says about how long', () => expect([null, 12, 45, 55, 90, 120, 130].map(aboutTime)).toEqual(['', 'about 10 min', 'about 45 min', 'about 1 hour', 'about 1½ hours', 'about 2 hours', 'about 2 hours']));
});

describe('planning the day', () => {
  const work = { start: '10:00', end: '19:00' };
  it('fills free gaps in work hours, in order, on the quarter hour', () => {
    expect(suggestTimes([60, 30, null], [{ time: '11:00', minutes: 60 }], work, 9 * 60)).toEqual(['10:00', '12:00', '12:30']);
    expect(suggestTimes([45], [], work, 13 * 60 + 7)).toEqual(['13:15']);
  });
  it('leaves out what does not fit, and moves to the evening after work', () => {
    expect(suggestTimes([600], [], work, 9 * 60)).toEqual([null]);
    expect(suggestTimes([30], [], work, 20 * 60)).toEqual(['20:00']);
    expect(suggestTimes([30], [], work, 23 * 60)).toEqual([null]);
  });
  it('widens the hours only when it has to', () => {
    expect(hourRange(['10:00', '18:30'])).toEqual([8, 22]);
    expect(hourRange(['06:30', '23:15'])).toEqual([6, 24]);
  });
  it('stacks things that would overlap', () => expect(stackRows([{ x: 0, w: 100 }, { x: 50, w: 100 }, { x: 110, w: 100 }, { x: 120, w: 50 }])).toEqual([0, 1, 0, 2]));
  it('knows a day finished by six, and when to offer the wrap up', () => {
    expect(clearedBySix(0, [17 * 60])).toBe(true);
    expect(clearedBySix(0, [])).toBe(false);
    expect(clearedBySix(0, [18 * 60])).toBe(false);
    expect(clearedBySix(1, [600])).toBe(false);
    expect([21 * 60 + 29, 21 * 60 + 30, 60].map((m) => wrapUpTime(m, 240))).toEqual([false, true, true]);
  });
});

describe('up until 2:00, with dates that change at midnight', () => {
  const work = { start: '11:00', end: '23:00', wake: '09:00', sleep: '02:00' };
  it('finds gaps until sleep, but none that starts on the next date', () => {
    expect(suggestTimes([30, 60], [], work, 22 * 60 + 50)).toEqual(['23:00', '23:30']);
    expect(suggestTimes([30, 60], [], work, 23 * 60 + 40)).toEqual(['23:45', null]);
    expect(suggestTimes([30], [], { ...work, sleep: '23:30' }, 23 * 60 + 10)).toEqual([null]);
  });
});

describe('a day that ends at 3:00', () => {
  const from = 180;
  it('00:30 comes after 23:00, and is not now at noon', () => {
    const at = (id: string, plan_time: string) => task(id, { plan_day: today, plan_time });
    const r = dayRoute({ tasks: [at('night', '00:30'), at('eve', '23:00'), at('noon', '12:00')], steps: [], events: [], today, nowId: null, doneToday: [], nowMin: 12 * 60 + 5, from });
    expect([r.now?.id, ...r.later.map((s) => s.id)]).toEqual(['noon', 'eve', 'night']);
    expect(dayRoute({ tasks: [at('night', '00:30')], steps: [], events: [], today, nowId: null, doneToday: [], nowMin: 40, from }).now?.id).toBe('night');
  });
  it('finds gaps after work until sleep, and all day when there is no work', () => {
    const work = { start: '11:00', end: '23:00', wake: '09:00', sleep: '02:00' };
    expect(suggestTimes([30, 60], [], work, 23 * 60 + 40, { from })).toEqual(['23:45', '00:15']);
    expect(suggestTimes([30], [], work, 30, { from })).toEqual(['00:30']);
    expect(suggestTimes([60, 60], [{ time: '09:30', minutes: 60 }], work, 8 * 60, { from, off: true })).toEqual(['10:30', '11:30']);
  });
  it('the line on the laptop reaches past midnight', () => {
    expect(hourRange(['12:00', '01:30'], 9, 26, from)).toEqual([9, 26]);
    expect(hourRange(['02:30'], 9, 26, from)).toEqual([9, 27]);
  });
});
