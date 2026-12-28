import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded, pointsBalance } from './base';
import { db } from './db';
import { addTask, allToSomeday, allToToday, completeTask, moveTask, placeTask, planTask, unparkTask, parkTask } from './tasksRepo';

const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const base = { list: 'work' as const, quadrant: 1 as const, estimate_min: null, due_date: null, steps: [] };
const add = (title: string, p: object = {}) => addTask({ ...base, title, ...p });
const row = async (id: string) => (await db.tasks.get(id))!;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-22T12:00');
  await ensureSeeded();
});
afterEach(() => vi.useRealTimers());

it('there is no limit: thirty others keep nothing out', async () => {
  for (let i = 0; i < 30; i++) await add(`new ${i}`, { plan_day: '2026-12-22' });
  const t = await add('one more', { quadrant: 2 });
  await planTask(t.id, '2026-12-22', '15:00');
  await placeTask(t.id, 'matters');
  expect(await row(t.id)).toMatchObject({ quadrant: 1, plan_day: '2026-12-22' });
});

it('Today: planned for today, with Undo', async () => {
  const t = await add('old', { due_date: '2026-12-22', plan_day: '2026-12-22', plan_time: '15:00' });
  at('2026-12-24T12:00');
  const undo = await planTask(t.id, '2026-12-24', null);
  expect(await row(t.id)).toMatchObject({ plan_day: '2026-12-24', plan_time: null, quadrant: 1, status: 'open' });
  await undo();
  expect(await row(t.id)).toMatchObject({ plan_day: '2026-12-22', plan_time: '15:00', due_date: '2026-12-22' });
});

it('Bring all to today: all of them, one Undo', async () => {
  const old = [];
  for (let i = 0; i < 4; i++) old.push(await add(`old ${i}`));
  const other = await add('personal', { list: 'personal' });
  at('2026-12-24T12:00');
  for (let i = 0; i < 5; i++) await add(`new ${i}`);
  const r = await allToToday();
  expect(r.moved).toBe(5);
  expect((await row(other.id)).plan_day).toBe('2026-12-24');
  await r.undo();
  for (const t of [...old, other]) expect((await row(t.id)).plan_day).toBeNull();
});

it('Move all to Someday: all of them, and Undo', async () => {
  const old = [await add('a', { due_date: '2026-12-22' })];
  at('2026-12-22T12:01');
  old.push(await add('b'));
  for (let i = 0; i < 6; i++) await add(`idea ${i}`, { quadrant: 4 });
  at('2026-12-24T12:00');
  const r = await allToSomeday();
  expect(r.moved).toBe(2);
  expect(await row(old[0].id)).toMatchObject({ quadrant: 4, status: 'open', plan_day: null, due_date: null });
  expect(await row(old[1].id)).toMatchObject({ quadrant: 4, status: 'open' });
  await r.undo();
  expect(await row(old[0].id)).toMatchObject({ quadrant: 1, status: 'open', due_date: '2026-12-22' });
  expect(await row(old[1].id)).toMatchObject({ quadrant: 1, status: 'open' });
});

it('something from This week, Someday or parked that you move to Today is for today, not from before', async () => {
  const week = await add('week', { quadrant: 2 });
  const some = await add('some', { quadrant: 4 });
  const parked = await add('parked');
  await parkTask(parked.id);
  at('2026-12-24T12:00');
  await placeTask(week.id, 'matters');
  await moveTask(some.id, 3);
  await unparkTask(parked.id);
  for (const t of [week, some, parked]) expect((await row(t.id)).plan_day).toBe('2026-12-24');
});

it('finishing one gives its normal points', async () => {
  const t = await add('old');
  at('2026-12-24T12:00');
  expect((await completeTask(t.id)).pts).toBe(40);
  expect(await pointsBalance()).toBe(40);
});
