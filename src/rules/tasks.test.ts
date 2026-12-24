import { describe, expect, it } from 'vitest';
import { canAddToBox, deskClearAward, sortBoxTasks, stepAward, taskAward, type TaskLike } from './tasks';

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
  ] as const)('box %i gives %i XP and points', (q, v) => {
    const a = taskAward({ id: 'x', quadrant: q }, day);
    expect([a.xp, a.pts]).toEqual([v, v]);
  });
  it('a ticked step gives +5 XP and no points', () => {
    const a = stepAward('s1', day);
    expect([a.xp, a.pts]).toEqual([5, 0]);
  });
});

describe('7 per box cap', () => {
  const seven = Array.from({ length: 7 }, () => task({}));
  it('blocks an 8th open task in the same box and list', () => {
    expect(canAddToBox(seven.slice(0, 6), 'work', 1)).toBe(true);
    expect(canAddToBox(seven, 'work', 1)).toBe(false);
  });
  it('counts per list and per box', () => {
    expect(canAddToBox(seven, 'personal', 1)).toBe(true);
    expect(canAddToBox(seven, 'work', 2)).toBe(true);
  });
  it('done, parked and deleted tasks do not count', () => {
    const mixed = [...seven.slice(0, 6), task({ status: 'done' }), task({ status: 'parked' }), task({ deleted_at: 'x' })];
    expect(canAddToBox(mixed, 'work', 1)).toBe(true);
  });
  it('moving a task within its own box is allowed', () => {
    expect(canAddToBox(seven, 'work', 1, seven[0].id)).toBe(true);
  });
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
  it('+100 points and +50 XP when every work task due by today is done', () => {
    const tasks = [task({ due_date: day, status: 'done', completed_day: day }), task({ due_date: '2026-12-10', status: 'done', completed_day: day })];
    const a = deskClearAward(tasks, 'work', day)!;
    expect([a.kind, a.pts, a.xp]).toEqual(['clean_desk', 100, 50]);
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
  it('personal list gives +50 points and +25 XP', () => {
    const a = deskClearAward([task({ list: 'personal', due_date: day, status: 'done', completed_day: day })], 'personal', day)!;
    expect([a.kind, a.pts, a.xp]).toEqual(['clear_home', 50, 25]);
  });
});

describe('box layout', () => {
  it('reads Plan it, Do first, Park it, Quick hit (important on top, urgent on the right)', async () => {
    const { BOX_DISPLAY_ORDER } = await import('./tasks');
    expect(BOX_DISPLAY_ORDER).toEqual([2, 1, 4, 3]);
  });
});
