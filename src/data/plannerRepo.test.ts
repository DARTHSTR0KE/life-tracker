import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded } from './base';
import { db } from './db';
import { factOf, setFact } from './factsRepo';
import { savePlan, toTomorrow } from './plannerRepo';
import { addStep, addTask, startFocus } from './tasksRepo';

const DAY = '2026-12-22';
const add = (title: string, p: object = {}) => addTask({ title, list: 'work', quadrant: 3, estimate_min: 30, due_date: null, steps: [], plan_day: DAY, ...p });
const get = async (id: string) => (await db.tasks.get(id))!;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${DAY}T11:00:00+05:30`));
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});
afterEach(() => void vi.useRealTimers());

it('everything he moved is written together, and one Undo brings all of it back', async () => {
  const [a, b, c] = [await add('A'), await add('B', { plan_time: '14:00' }), await add('C', { quadrant: 2, plan_day: null })];
  const undo = await savePlan({ tasks: [{ id: a.id, plan_day: DAY, plan_time: '14:00' }, { id: b.id, plan_day: DAY, plan_time: '14:30' }, { id: c.id, title: 'C, the long one', estimate_min: 45, plan_day: DAY, plan_time: '16:00' }], lunch: { at: '13:30', min: 45 } }, DAY);
  expect([(await get(a.id)).plan_time, (await get(b.id)).plan_time]).toEqual(['14:00', '14:30']);
  expect(await get(c.id)).toMatchObject({ title: 'C, the long one', estimate_min: 45, plan_day: DAY, plan_time: '16:00' });
  expect(await factOf(DAY, 'lunch')).toBe('13:30/45');
  // Making a plan of the day is no slip.
  expect(await db.slips.count()).toBe(0);
  await undo();
  expect([(await get(a.id)).plan_time, (await get(b.id)).plan_time]).toEqual([null, '14:00']);
  expect(await get(c.id)).toMatchObject({ title: 'C', estimate_min: 30, plan_day: null, plan_time: null });
  expect(await factOf(DAY, 'lunch')).toBeNull();
});

it('another length goes into its open steps, and back; lunch that was moved before stays so on Undo', async () => {
  const t = await add('Film', { steps: [{ title: 'Cut', est_min: 20 }, { title: 'Sound', est_min: 10 }] });
  await addStep(t.id, 'x').catch(() => undefined);
  await db.task_steps.filter((s) => s.title === 'x').delete();
  await setFact(DAY, 'lunch', '14:00/60');
  const mins = async () => (await db.task_steps.toArray()).sort((x, y) => (x.title < y.title ? -1 : 1)).map((s) => s.est_min);
  const undo = await savePlan({ tasks: [{ id: t.id, estimate_min: 60 }], lunch: null }, DAY);
  expect(await mins()).toEqual([40, 20]);
  expect(await factOf(DAY, 'lunch')).toBe('off');
  await undo();
  expect(await mins()).toEqual([20, 10]);
  expect(await factOf(DAY, 'lunch')).toBe('14:00/60');
});

it('"Move 2 to tomorrow" asks nothing, and comes back', async () => {
  const [a, b] = [await add('A', { plan_time: '18:00' }), await add('B')];
  await startFocus((await add('On')).id, 20);
  const undo = await toTomorrow([a.id, b.id], DAY);
  expect((await db.tasks.bulkGet([a.id, b.id])).map((t) => [t!.plan_day, t!.plan_time])).toEqual([['2026-12-23', null], ['2026-12-23', null]]);
  expect((await db.slips.toArray()).filter((s) => s.reason)).toEqual([]);
  await undo();
  expect((await db.tasks.bulkGet([a.id, b.id])).map((t) => [t!.plan_day, t!.plan_time])).toEqual([[DAY, '18:00'], [DAY, null]]);
  expect((await db.slips.toArray()).filter((s) => !s.deleted_at)).toEqual([]);
});
