import 'fake-indexeddb/auto';
import { beforeEach, expect, it } from 'vitest';
import { helpsOf, isOn, NO_HELPS } from '../rules/tries';
import { ensureSeeded, setClock } from './base';
import { db } from './db';
import { startOn } from './mentorRepo';
import { addTask } from './tasksRepo';
import { dropTry, judgeTry, startTry, stopTry } from './triesRepo';

const SUN = '2026-12-27';
let current = new Date(`${SUN}T19:00:00+05:30`);
setClock(() => current);
beforeEach(async () => {
  current = new Date(`${SUN}T19:00:00+05:30`);
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});
const start = (idea: Parameters<typeof startTry>[0]['idea'], own: string | null = null, day = SUN) => startTry({ idea, reason: 'too_big', own, day, before: 5 });
const on = async () => (await db.tries.toArray()).filter(isOn).map((t) => t.idea);

it('one at a time, over New Year; the one before makes room, what he kept stays', async () => {
  const a = await start('cut');
  expect(await db.tries.get(a)).toMatchObject({ started_on: SUN, ends_on: '2027-01-03', verdict: null, before: 5, after: null });
  await judgeTry(a, 'keep', 2, '2027-01-03');
  const b = await start('own_hour', ' 16:00 ', '2027-01-03');
  expect(await db.tries.get(b)).toMatchObject({ own_words: '16:00' });
  await start('two_big', null, '2027-01-05');
  expect(await db.tries.get(b)).toMatchObject({ verdict: 'else', ends_on: '2027-01-05' });
  expect(await db.tries.get(a)).toMatchObject({ verdict: 'keep', after: 2 });
  expect(await on()).toEqual(expect.arrayContaining(['cut', 'two_big']));
  expect(await on()).toHaveLength(2);
});
it('stopped, and everything is as before; Undo brings it back', async () => {
  const id = await start('cut');
  const undo = await stopTry(id);
  expect(helpsOf(await db.tries.toArray())).toEqual(NO_HELPS);
  expect(await db.tries.get(id)).toMatchObject({ verdict: 'stop' });
  await undo();
  expect(await db.tries.get(id)).toMatchObject({ verdict: null, ends_on: '2027-01-03' });
  await judgeTry(id, 'keep', 1, '2027-01-03');
  await stopTry(id);
  expect(await db.tries.get(id)).toMatchObject({ verdict: 'ended', after: 1 });
});
it('taken back right away it is gone', async () => {
  await dropTry(await start('cut'));
  expect(helpsOf(await db.tries.toArray())).toEqual(NO_HELPS);
});
it('never touches points', async () => {
  const id = await start('treat', 'r');
  await judgeTry(id, 'stop', 9, SUN);
  expect(await db.ledger.count()).toBe(0);
});
it('ten minutes first, and what is enough: they change how the clock starts, and only while they are on', async () => {
  const t = await addTask({ title: 'Report', list: 'work', quadrant: 1, estimate_min: 90, due_date: null, steps: [], plan_day: SUN });
  const id = await start('good_enough');
  expect(await startOn(t, 45)).toBe(`/plan/enough?task=${t.id}`);
  expect(await db.focus_sessions.count()).toBe(0);
  await stopTry(id);
  expect(await startOn(t, 45)).toBeNull();
  expect(await db.focus_sessions.toArray()).toEqual([expect.objectContaining({ planned_min: 45, actual_min: null })]);
});
