import { describe, expect, it } from 'vitest';
import { deskClearAward, sortBoxTasks, stepAward, taskAward, taskPoints, type TaskLike } from './tasks';

const day = '2026-12-17';
let n = 0;
const task = (p: Partial<TaskLike>): TaskLike => ({
  id: `t${n++}`,
  list: 'work',
  quadrant: 1,
  status: 'open',
  due_date: null,
  completed_at: null,
  completed_day: null,
  sort_order: n,
  ...p,
});

describe('task points by box', () => {
  it.each([
    [1, 40],
    [2, 30],
    [3, 15],
    [4, 5],
  ] as const)('box %i gives %i points', (q, v) => {
    const a = taskAward({ id: 'x', quadrant: q }, day);
    expect(a.pts).toBe(v);
  });
  it('Also today gives 15 up to 15 minutes, 25 above', () => {
    expect([null, 5, 15, 16, 120].map((estimate_min) => taskPoints({ quadrant: 3, estimate_min }))).toEqual([15, 15, 15, 25, 25]);
    expect(taskPoints({ quadrant: 1, estimate_min: 5 })).toBe(40);
  });
  it('a ticked step gives 5 points', () => expect(stepAward('s1', day).pts).toBe(5));
});

describe('ordering', () => {
  it('overdue first, undated last, never removed', () => {
    const a = task({ due_date: '2026-12-20' });
    const b = task({ due_date: '2026-12-10' });
    const c = task({});
    expect(sortBoxTasks([c, a, b]).map((t) => t.id)).toEqual([b.id, a.id, c.id]);
  });
});

describe('clean desk / clear home', () => {
  it('+100 points when every work task due by today is done', () => {
    const tasks = [task({ due_date: day, status: 'done', completed_day: day }), task({ due_date: '2026-12-10', status: 'done', completed_day: day })];
    const a = deskClearAward(tasks, 'work', day)!;
    expect([a.kind, a.pts]).toEqual(['clean_desk', 100]);
  });
  it('not while one is still open', () => {
    expect(deskClearAward([task({ due_date: day, status: 'done', completed_day: day }), task({ due_date: day })], 'work', day)).toBeNull();
  });
  it('ignores Park it, parked, future and undated tasks', () => {
    const tasks = [
      task({ due_date: day, status: 'done', completed_day: day }),
      task({ due_date: day, quadrant: 4 }),
      task({ due_date: day, status: 'parked' }),
      task({ due_date: '2026-12-18' }),
      task({}),
    ];
    expect(deskClearAward(tasks, 'work', day)).not.toBeNull();
  });
  it('a task planned for today or earlier counts too, one with a later day does not', () => {
    const done = task({ due_date: null, plan_day: day, status: 'done', completed_day: day });
    expect(deskClearAward([done], 'work', day)).not.toBeNull();
    expect(deskClearAward([done, task({ due_date: null, plan_day: '2026-12-10' })], 'work', day)).toBeNull();
    expect(deskClearAward([done, task({ due_date: null, plan_day: '2026-12-31' })], 'work', day)).not.toBeNull();
  });
  it('needs at least one finished today (an empty board earns nothing)', () => {
    expect(deskClearAward([], 'work', day)).toBeNull();
    expect(deskClearAward([task({ due_date: '2026-12-10', status: 'done', completed_day: '2026-12-10' })], 'work', day)).toBeNull();
  });
  it('personal list gives +50 points', () => {
    const a = deskClearAward([task({ list: 'personal', due_date: day, status: 'done', completed_day: day })], 'personal', day)!;
    expect([a.kind, a.pts]).toEqual(['clear_home', 50]);
  });
});
