import { describe, expect, it } from 'vitest';
import { firstOpenStep, moveItem, nowStepTask, orderedSteps, sortOrdersFor, type StepLike } from './steps';
import type { TaskLike } from './tasks';

const step = (id: string, sort_order: number, done = false, task_id = 't1', extra: Partial<StepLike> = {}): StepLike => ({
  id,
  task_id,
  title: id,
  done,
  sort_order,
  ...extra,
});

const task = (id: string, quadrant: 1 | 2 | 3 | 4, extra: Partial<TaskLike> = {}) => ({
  id,
  title: id,
  list: 'work' as const,
  quadrant,
  status: 'open' as const,
  due_date: null,
  completed_at: null,
  sort_order: 0,
  ...extra,
});

describe('steps you add yourself', () => {
  it('keeps steps in their order and drops removed ones', () => {
    const list = [step('c', 2), step('a', 0), step('gone', 1, false, 't1', { deleted_at: 'x' }), step('b', 1)];
    expect(orderedSteps(list).map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });

  it('shows only the first open step; ticking it reveals the next', () => {
    const list = [step('a', 0), step('b', 1), step('c', 2)];
    expect(firstOpenStep(list)?.id).toBe('a');
    list[0] = { ...list[0], done: true };
    expect(firstOpenStep(list)?.id).toBe('b');
    expect(firstOpenStep(list.map((s) => ({ ...s, done: true })))).toBeNull();
  });

  it('filters by task', () => {
    const list = [step('x', 0, false, 't2'), step('a', 1)];
    expect(firstOpenStep(list, 't1')?.id).toBe('a');
  });

  it('moves a step up or down and clamps at the ends', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b', 'c'], 1, 9)).toEqual(['a', 'c', 'b']);
    expect(moveItem(['a', 'b', 'c'], 5, 0)).toEqual(['a', 'b', 'c']);
  });

  it('renumbers sort orders from 0', () => {
    expect([...sortOrdersFor(['c', 'a'])]).toEqual([
      ['c', 0],
      ['a', 1],
    ]);
  });
});

describe('the step Today shows', () => {
  it('picks the most important open task that has an open step', () => {
    const tasks = [task('plan', 2), task('do', 1), task('nosteps', 1, { sort_order: -1 })];
    const steps = [step('p1', 0, false, 'plan'), step('d1', 0, true, 'do'), step('d2', 1, false, 'do')];
    const now = nowStepTask(tasks, steps);
    expect(now?.task.id).toBe('do');
    expect(now?.step.id).toBe('d2');
    expect(now).toMatchObject({ index: 1, total: 2 });
  });

  it('skips done and parked tasks, and is null when nothing has an open step', () => {
    const tasks = [task('a', 1, { status: 'done' }), task('b', 1, { status: 'parked' })];
    expect(nowStepTask(tasks, [step('s', 0, false, 'a'), step('t', 0, false, 'b')])).toBeNull();
  });
});
