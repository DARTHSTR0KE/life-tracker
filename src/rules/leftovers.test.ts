import { describe, expect, it } from 'vitest';
import { RULES } from './config';
import { panelPlan, switchChoices } from './panel';
import { dayRoute, todayTasks, type RouteTask } from './route';
import { canAddToBox, deskClearAward, isLeftover, leftoverSince, leftovers } from './tasks';

const today = '2026-12-24';
let n = 0;
const task = (p: Partial<RouteTask>): RouteTask => ({
  id: `t${n++}`,
  title: 'x',
  list: 'work',
  quadrant: 1,
  status: 'open',
  due_date: null,
  plan_day: null,
  plan_time: null,
  completed_at: null,
  sort_order: n,
  created_at: '2026-12-24T05:00:00Z',
  ...p,
});

describe('what a leftover is', () => {
  it('the planned day counts first, then the date it has to be done by, then the day it was added', () => {
    expect(leftoverSince(task({ plan_day: '2026-12-22' }), today)).toBe('2026-12-22');
    expect(leftoverSince(task({ plan_day: '2026-12-22', due_date: '2026-12-30' }), today)).toBe('2026-12-22');
    expect(leftoverSince(task({ plan_day: today, due_date: '2026-12-20' }), today)).toBeNull();
    expect(leftoverSince(task({ due_date: '2026-12-23' }), today)).toBe('2026-12-23');
    expect(leftoverSince(task({ created_at: '2026-12-23T18:29:00Z' }), today)).toBe('2026-12-23'); // 23:59
    expect(leftoverSince(task({ created_at: '2026-12-23T18:31:00Z' }), today)).toBeNull(); // 00:01 on the 24th
  });
  it('without a day, only what sits in Today: not This week or Someday', () => {
    const old = '2026-12-01T05:00:00Z';
    expect(isLeftover(task({ quadrant: 1, created_at: old }), today)).toBe(true);
    expect(isLeftover(task({ quadrant: 3, created_at: old }), today)).toBe(true);
    expect(isLeftover(task({ quadrant: 2, created_at: old }), today)).toBe(false);
    expect(isLeftover(task({ quadrant: 4, created_at: old }), today)).toBe(false);
    // With a day they are.
    expect(isLeftover(task({ quadrant: 2, plan_day: '2026-12-20' }), today)).toBe(true);
  });
  it('only open ones', () => {
    const p = { plan_day: '2026-12-22' };
    expect(isLeftover(task({ ...p, status: 'done' }), today)).toBe(false);
    expect(isLeftover(task({ ...p, status: 'parked' }), today)).toBe(false);
    expect(isLeftover(task({ ...p, deleted_at: 'x' }), today)).toBe(false);
  });
  it('the oldest first', () => {
    const a = task({ plan_day: '2026-12-23' });
    const b = task({ due_date: '2026-12-20' });
    const c = task({ plan_day: today });
    expect(leftovers([a, b, c], today).map((t) => t.id)).toEqual([b.id, a.id]);
  });
});

describe('they do not count today', () => {
  const old = task({ title: 'old', plan_day: '2026-12-22', estimate_min: 60 });
  const mine = task({ title: 'mine', plan_day: today, estimate_min: 15 });
  const route = (nowId: string | null = null, tasks = [old, mine]) => dayRoute({ tasks, steps: [], events: [], today, nowId, doneToday: [] });

  it('not in the list, the number or the minutes', () => {
    expect(todayTasks([old, mine], today)).toEqual([mine]);
    expect(route()).toMatchObject({ now: { title: 'mine' }, left: 1, leftMin: 15 });
    expect(route(null, [old])).toMatchObject({ now: null, left: 0, leftMin: null });
  });
  it('one you pick is what is now, and still is not one of today’s', () => {
    expect(route(old.id)).toMatchObject({ now: { title: 'old' }, left: 1, leftMin: 15 });
  });
  it('the panel does not offer them by itself, but Switch has them, last', () => {
    const at = new Date('2026-12-24T08:00:00Z');
    const done = { walk: true, pushups: true, plank: true, read: true };
    const p = { steps: [], habitsDone: done, now: at, workHours: { start: '09:00', end: '18:00', days: [1, 2, 3, 4, 5] }, today };
    expect(panelPlan({ ...p, tasks: [old] }).now).toBeNull();
    expect(panelPlan({ ...p, tasks: [old, mine] })).toMatchObject({ now: { task: { title: 'mine' } }, upNext: [] });
    expect(switchChoices([old, mine], [], 'work', 8, today).map((c) => c.task.title)).toEqual(['mine', 'old']);
  });
});

describe('seven per box', () => {
  it('is seven', () => expect(RULES.tasks.capPerBox).toBe(7));
  it('leftovers take no place in it', () => {
    const six = Array.from({ length: 6 }, () => task({ plan_day: today }));
    const old = Array.from({ length: 5 }, () => task({ plan_day: '2026-12-22' }));
    expect(canAddToBox([...six, ...old], 'work', 1, undefined, today)).toBe(true);
    expect(canAddToBox([...six, ...old, task({ plan_day: today })], 'work', 1, undefined, today)).toBe(false);
  });
});

it('the bonus for a clear list still waits for the older ones', () => {
  const done = { ...task({ due_date: today, status: 'done' }), completed_day: today };
  const old = task({ due_date: '2026-12-20' });
  expect(deskClearAward([done, old], 'work', today)).toBeNull();
  expect(deskClearAward([done, { ...old, status: 'done', completed_day: today }], 'work', today)).toMatchObject({ kind: 'clean_desk', pts: 100, xp: 50 });
});
