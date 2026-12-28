import { describe, expect, it } from 'vitest';
import { room } from './mentor';
import { isForToday, mentorDay, mentorTask, pastOfTasks, type MentorTask } from './mentorDay';
import { MY_DAY } from './myDay';

const D = '2026-12-22'; // a Tuesday
const T = (o: Partial<MentorTask> = {}): MentorTask =>
  ({ id: 't', title: 'Annual report', list: 'work', quadrant: 1, status: 'open', due_date: null, completed_at: null, plan_day: D, created_at: '2026-12-22T04:00:00Z', sort_order: 0, deleted_at: null, estimate_min: 60, wait: null, wait_who: null, hold_at: null, ...o }) as MentorTask;

describe('what is on his list', () => {
  it('today, before, due soon, and what someone waits for', () => {
    expect(isForToday(T(), D)).toBe(true);
    expect(isForToday(T({ plan_day: '2026-12-20' }), D)).toBe(true);
    expect(isForToday(T({ plan_day: null, quadrant: 2, due_date: '2026-12-26' }), D)).toBe(true);
    expect(isForToday(T({ plan_day: null, quadrant: 2, wait: 'stuck' }), D)).toBe(true);
  });
  it('not what has another day, is for someday, far off, done or deleted', () => {
    expect(isForToday(T({ plan_day: '2026-12-23' }), D)).toBe(false);
    expect(isForToday(T({ plan_day: '2026-12-23', due_date: '2026-12-24' }), D)).toBe(false);
    expect(isForToday(T({ plan_day: null, quadrant: 2, due_date: '2027-01-26' }), D)).toBe(false);
    expect(isForToday(T({ plan_day: null, quadrant: 4, wait: 'stuck' }), D)).toBe(false);
    expect(isForToday(T({ plan_day: null, quadrant: 2, wait: 'nothing' }), D)).toBe(false);
    expect(isForToday(T({ status: 'done' }), D)).toBe(false);
    expect(isForToday(T({ deleted_at: 'x' }), D)).toBe(false);
  });
});
describe('a task as the rules read it', () => {
  const slip = (day: string, reason: string | null = null) => ({ task_id: 't', day, reason, easier: null });
  it('its time, its day in words, how often it moved, and what it learned', () => {
    const m = mentorTask(T({ due_date: '2026-12-24', wait: 'stuck', wait_who: 'Meera' }), { today: D, steps: [], slips: [slip('2026-12-20'), slip('2026-12-21', 'longer'), { ...slip('2026-12-19'), deleted_at: 'x' }], order: 3 });
    expect(m).toMatchObject({ est: 60, kind: 'work', due: 2, dueOn: 'Thursday', mine: true, wait: 'stuck', who: 'Meera', carried: 2, held: false, more: 1.15, order: 3 });
  });
  it('without a guess it counts as half an hour; steps say it better', () => {
    expect(mentorTask(T({ estimate_min: null }), { today: D, steps: [], slips: [], order: 0 }).est).toBe(30);
    const step = (id: string, est_min: number, done = false) => ({ id, task_id: 't', title: id, est_min, done, sort_order: 0 });
    expect(mentorTask(T(), { today: D, steps: [step('a', 10), step('b', 15), step('c', 30, true)] as never, slips: [], order: 0 }).est).toBe(25);
  });
  it('one from before has moved once, also when nobody closed the day', () => {
    expect(mentorTask(T({ plan_day: '2026-12-20' }), { today: D, steps: [], slips: [], order: 0 })).toMatchObject({ carried: 1, mine: false });
    expect(mentorTask(T({ due_date: '2026-12-20', plan_day: null }), { today: D, steps: [], slips: [], order: 0 }).due).toBe(0);
  });
  it('his past: only finished ones with a guess and a clock', () => {
    const s = (task_id: string, actual_min: number) => ({ task_id, started_at: '2026-12-21T06:00:00Z', planned_min: 25, actual_min });
    const p = pastOfTasks([T({ id: 'a', status: 'done', estimate_min: 30 }), T({ id: 'b', status: 'done', estimate_min: null }), T({ id: 'c', status: 'open' })], [s('a', 45), s('b', 45), s('c', 45)], Date.parse('2026-12-22T06:00:00Z'));
    expect(p).toEqual({ work: { x: 1.5, n: 1 } });
  });
});
describe('his day', () => {
  const at = (clockMin: number, o: object = {}) => mentorDay({ day: D, from: 0, clockMin, hours: MY_DAY, hasHours: true, share: 0.7, lunch: { at: '13:30', min: 45 }, events: [], rule: 0 as never, ...o });
  it('a work day: his work hours, lunch and what is on', () => {
    const call = { id: 'e', title: 'Client review', kind: 'other', start_date: D, end_date: null, time: '16:00', end_time: '17:00', leave_at: '15:30', left_at: null };
    const all = { ...call, title: 'Holiday', time: null, end_time: null };
    const d = at(646, { events: [call, all] as never });
    expect(d).toMatchObject({ start: 660, end: 1380, lunch: 810, off: false, share: 0.7 });
    expect(d.events).toEqual([{ title: 'Client review', from: 960, to: 1020, leave: 930 }]);
    expect(room(d, 660).free).toBe(720 - 45 - 100);
  });
  it('after work: what is left before he sleeps', () => {
    expect(at(1390)).toMatchObject({ start: 1380, end: 1500 });
  });
  it('a day off: an hour after waking until two hours before sleep', () => {
    expect(at(700, { day: '2026-12-26' })).toMatchObject({ start: 600, end: 1440, off: true });
    expect(at(700, { day: '2026-12-26', hasHours: false }).off).toBe(false);
  });
});
