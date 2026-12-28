import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
import { dayKey } from '../rules/day';
import { balances } from '../rules/ledger';
import { ensureSeeded } from './base';
import { db } from './db';
import { addTask, completeTask, reopenTask } from './tasksRepo';

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});
const sum = async () => balances(await db.ledger.toArray());

it('Undo after Done: open again, points back to where they were, nothing deleted', async () => {
  const t = await addTask({ title: 'Call the framer', list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [] });
  const before = await sum();
  const got = await completeTask(t.id);
  expect(got.pts).toBeGreaterThan(0);
  const rows = await db.ledger.count();
  await reopenTask(t.id);
  expect((await db.tasks.get(t.id))?.status).toBe('open');
  expect((await db.tasks.get(t.id))?.completed_at).toBeNull();
  const after = await sum();
  expect(after.earned).toBe(before.earned);
  expect(await db.ledger.count()).toBeGreaterThan(rows);
  // Done again: paid once more, not twice.
  const again = await completeTask(t.id);
  expect(again.pts).toBe(40);
});
it('Undo twice changes nothing more', async () => {
  const t = await addTask({ title: 'A', list: 'personal', quadrant: 3, estimate_min: null, due_date: null, steps: [] });
  await completeTask(t.id);
  await reopenTask(t.id);
  const x = await sum();
  await reopenTask(t.id);
  expect(await sum()).toEqual(x);
});
it('reopened after midnight: the points of the day it was done go back, and only once', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-22T23:58:00+05:30'));
  const t = await addTask({ title: 'Late one', list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [] });
  const before = await sum();
  await completeTask(t.id);
  vi.setSystemTime(new Date('2026-12-23T00:03:00+05:30'));
  await reopenTask(t.id);
  expect((await sum()).pts - before.pts).toBe((await db.ledger.where('kind').equals('achievement').toArray()).reduce((n, e) => n + e.pts_delta, 0));
  vi.useRealTimers();
});
it('points spent meanwhile: the balance is lower by them, as after unticking a habit', async () => {
  const t = await addTask({ title: 'A', list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [] });
  await completeTask(t.id);
  const back = await reopenTask(t.id);
  expect(back.pts).toBe(-(await db.ledger.where('kind').equals('task').toArray())[0].pts_delta);
  expect(back.unlocked).toEqual([]);
});
it('the cleared desk goes with it', async () => {
  const day = dayKey(new Date());
  const t = await addTask({ title: 'The last one', list: 'work', quadrant: 1, estimate_min: null, due_date: null, plan_day: day, steps: [] });
  const before = await sum();
  await completeTask(t.id);
  expect((await db.ledger.toArray()).some((e) => e.kind === 'clean_desk')).toBe(true);
  await reopenTask(t.id);
  expect((await sum()).pts - before.pts).toBe((await db.ledger.where('kind').equals('achievement').toArray()).reduce((n, e) => n + e.pts_delta, 0));
  expect((await sum()).pts - before.pts).toBe((await db.ledger.where('kind').equals('achievement').toArray()).reduce((n, e) => n + e.pts_delta, 0));
});
