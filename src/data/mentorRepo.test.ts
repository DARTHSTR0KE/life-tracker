import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded } from './base';
import { db } from './db';
import { factOf } from './factsRepo';
import { holdTask, nextStart, partDone, setEnough, takeBreak } from './mentorRepo';
import { answerSlip } from './slipsRepo';
import { addTask, planTask, startFocus } from './tasksRepo';

const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const add = (title: string, more = {}) => addTask({ title, list: 'work', quadrant: 1, estimate_min: 60, due_date: null, steps: [], plan_day: '2026-12-22', ...more });
const get = async (id: string) => (await db.tasks.get(id))!;
const slips = async () => (await db.slips.toArray()).filter((s) => !s.deleted_at);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-22T11:00');
  await ensureSeeded();
});
afterEach(() => void vi.useRealTimers());

it('something came up: the clock stops, it comes back at its time with the line, and no slip today', async () => {
  const t = await add('Report');
  await startFocus(t.id, 20);
  at('2026-12-22T11:12');
  const undo = await holdTask(t.id, new Date('2026-12-22T17:10:00+05:30'), ' page 12 ');
  expect(await get(t.id)).toMatchObject({ plan_day: '2026-12-22', plan_time: '17:10', hold_at: '2026-12-22T11:40:00.000Z', hold_line: 'page 12', actual_min: 12 });
  expect((await db.focus_sessions.toArray()).every((f) => f.actual_min !== null)).toBe(true);
  expect(await slips()).toEqual([]);
  await undo();
  expect(await get(t.id)).toMatchObject({ plan_time: null, hold_at: null, hold_line: null });
});

it('held until tomorrow: it slipped, the reason is known, and nobody asks', async () => {
  const t = await add('Report');
  await holdTask(t.id, new Date('2026-12-23T11:00:00+05:30'), '');
  expect(await get(t.id)).toMatchObject({ plan_day: '2026-12-23', plan_time: '11:00', hold_line: null });
  expect(await slips()).toMatchObject([{ reason: 'came_up', moved_to: '2026-12-23' }]);
});

it('back in it: nothing is held any more; the finish line stays for the day, not for the next one', async () => {
  const t = await add('Report');
  await startFocus(t.id, 20, 'rough');
  await holdTask(t.id, new Date('2026-12-22T17:10:00+05:30'), 'x');
  await startFocus(t.id, 20);
  expect(await get(t.id)).toMatchObject({ hold_at: null, hold_line: null, enough: 'rough' });
  at('2026-12-23T11:00');
  await startFocus(t.id, 20);
  expect((await get(t.id)).enough).toBeNull();
});

it('today’s part is finished: tomorrow it goes on, and it did not slip', async () => {
  const t = await add('Report');
  await setEnough(t.id, 'rough');
  const undo = await partDone(t.id, '2026-12-23');
  expect(await get(t.id)).toMatchObject({ status: 'open', plan_day: '2026-12-23', enough: null });
  expect(await slips()).toEqual([]);
  await undo();
  expect(await get(t.id)).toMatchObject({ plan_day: '2026-12-22', enough: 'rough' });
});

it('ten minutes off: the clock stops, and the end of the break is written down', async () => {
  const t = await add('Report');
  await startFocus(t.id, 20);
  at('2026-12-22T11:20');
  await takeBreak(10);
  expect((await db.focus_sessions.toArray())[0].actual_min).toBe(20);
  expect(await factOf('2026-12-22', 'rest')).toBe('2026-12-22T06:00:00.000Z');
});

it('what he said about a slip counts for the next start, once', async () => {
  const t = await add('Report');
  await planTask(t.id, '2026-12-23', null);
  await answerSlip((await slips())[0].id, { reason: 'too_big' });
  expect(await nextStart(t.id)).toMatchObject({ piece: true });
  at('2026-12-23T11:00');
  await startFocus(t.id, 10);
  expect(await nextStart(t.id)).toMatchObject({ piece: false });
});
