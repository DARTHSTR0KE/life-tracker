import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureSeeded, pointsBalance, updateSettings } from './base';
import { exportData, importData, parseBackup } from './backup';
import { db, LifeDb } from './db';
import { noteAsleep, noteWorld, setHeart } from './factsRepo';
import { updateHabits, updateToday } from './habitsRepo';
import { readSleep } from '../app/useSleep';
import { answerSlip, closeDay, slipSince } from './slipsRepo';
import { SyncEngine } from './sync/engine';
import { FakeRemote } from './sync/fakeRemote';
import { addTask, completeTask, deleteTask, parkTask, placeTask, planTask, updateTask } from './tasksRepo';

const USER = '11111111-1111-4111-8111-111111111111';
const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const facts = async (d: LifeDb = db) => Object.fromEntries((await d.day_facts.filter((f) => !f.deleted_at).toArray()).map((f) => [`${f.day} ${f.kind}`, f.value]));
const slips = async (d: LifeDb = db) => (await d.slips.filter((s) => !s.deleted_at).toArray()).sort((a, b) => a.day.localeCompare(b.day));
const MY_DAY = { wake: '09:00', sleep: '02:00', work: { start: '11:00', end: '23:00' }, workDays: [1, 2, 3, 4, 5], weekend: 'game' as const };
let n = 0;
let laptop: LifeDb;
let remote: FakeRemote;
const phone = () => new SyncEngine(db, remote, USER);
const lap = () => new SyncEngine(laptop, remote, USER);
const add = (title: string, o: object = {}) => addTask({ title, list: 'work', quadrant: 1, estimate_min: 25, due_date: null, steps: ['One'], plan_day: '2027-01-04', ...o });

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  at('2027-01-04T12:00');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  await updateSettings({ myDay: MY_DAY });
  remote = new FakeRemote();
  laptop = new LifeDb(`facts-laptop-${++n}`);
});
afterEach(() => vi.useRealTimers());

describe('what a day was like', () => {
  it('Skyline and later First Light: one row for the day, on both devices', async () => {
    await noteWorld('skyline');
    await phone().syncNow();
    await lap().syncNow();
    at('2027-01-04T18:00');
    await noteWorld('firstlight');
    await phone().syncNow();
    await lap().syncNow();
    for (const d of [db, laptop]) {
      expect(await d.day_facts.count()).toBe(1);
      expect(await facts(d)).toEqual({ '2027-01-04 world': 'firstlight' });
    }
    at('2027-01-05T00:10');
    await noteWorld('firstlight');
    expect(Object.keys(await facts())).toHaveLength(2);
  });
  it('the same world again writes nothing', async () => {
    await noteWorld('vice');
    const [row] = await db.day_facts.toArray();
    at('2027-01-04T19:00');
    await noteWorld('vice');
    expect(await db.day_facts.toArray()).toEqual([row]);
  });
  it('push-ups: his number at that moment; undo removes it, and it changes no points', async () => {
    await updateToday({ pushups_done: true });
    expect(await facts()).toEqual({ '2027-01-04 pushups': '20' });
    const pts = await pointsBalance();
    await updateToday({ pushups_done: false });
    expect(await facts()).toEqual({});
    await updateSettings({ pushupsADay: 35 });
    await updateToday({ pushups_done: true });
    expect(await facts()).toEqual({ '2027-01-04 pushups': '35' });
    expect(await pointsBalance()).toBe(pts);
    await updateSettings({ pushupsADay: 50 });
    await updateToday({ steps: 100 });
    expect(await facts()).toEqual({ '2027-01-04 pushups': '35' });
  });
  it('plank: 60 for a tick, the longest of the day, gone with Undo; for yesterday it is yesterday’s', async () => {
    await updateHabits({ plank_done: true }, { plankS: 95 });
    await updateHabits({ plank_done: true });
    expect(await facts()).toEqual({ '2027-01-04 plank_s': '95' });
    await updateHabits({ plank_done: false });
    expect(await facts()).toEqual({});
    at('2027-01-05T00:40');
    await updateHabits({ plank_done: true }, { day: '2027-01-04' });
    expect(await facts()).toEqual({ '2027-01-04 plank_s': '60' });
  });
  it('Goodnight at 01:20 on the 5th counts for the 4th; the watch wins, whichever comes first', async () => {
    at('2027-01-05T01:20');
    await noteAsleep(new Date(), 'goodnight');
    expect(await facts()).toEqual({ '2027-01-04 asleep': '2027-01-04T19:50:00.000Z', '2027-01-04 asleep_from': 'goodnight' });
    await noteAsleep(new Date('2027-01-05T01:48:00+05:30'), 'health', '2027-01-04');
    await noteAsleep(new Date(), 'goodnight');
    expect(await facts()).toEqual({ '2027-01-04 asleep': '2027-01-04T20:18:00.000Z', '2027-01-04 asleep_from': 'health' });
  });
  it('the heart can be taken back', async () => {
    await setHeart('2027-01-04', true);
    await setHeart('2027-01-04', false);
    expect(await facts()).toEqual({ '2027-01-04 heart': '0' });
  });
});

describe('what slipped', () => {
  it('to tomorrow: one row with how the task was; Undo removes it, a deleted task keeps it', async () => {
    const t = await add('Edit the reel', { plan_time: '15:00' });
    const pts = await pointsBalance();
    const undo = await planTask(t.id, '2027-01-05', '10:00');
    expect(await slips()).toMatchObject([{ task_id: t.id, day: '2027-01-04', reason: null, easier: null, nth: 1, title: 'Edit the reel', list: 'work', est_min: 25, had_steps: true, plan_time: '15:00', moved_to: '2027-01-05' }]);
    await undo();
    expect(await slips()).toEqual([]);
    await placeTask(t.id, 'someday');
    await deleteTask(t.id);
    expect(await slips()).toMatchObject([{ moved_to: 'someday' }]);
    expect(await pointsBalance()).toBe(pts);
  });
  it('a later time today, a task for next week, one without a day: nothing', async () => {
    await planTask((await add('A')).id, '2027-01-04', '20:00');
    await planTask((await add('B', { plan_day: '2027-01-08' })).id, '2027-01-09', null);
    await parkTask((await add('C', { quadrant: 4, plan_day: null })).id);
    expect(await slips()).toEqual([]);
  });
  it('two devices: still one row, and the reason stays', async () => {
    const t = await add('Bank');
    await phone().syncNow();
    await lap().syncNow();
    await planTask(t.id, '2027-01-05', null);
    const [row] = await slips();
    await laptop.slips.add({ ...row, reason: null });
    await phone().syncNow();
    await lap().syncNow();
    at('2027-01-04T12:05');
    await answerSlip(row.id, { reason: 'came_up' });
    await phone().syncNow();
    await lap().syncNow();
    for (const d of [db, laptop]) expect(await slips(d)).toMatchObject([{ reason: 'came_up', day: '2027-01-04' }]);
    expect(remote.rows('slips')).toHaveLength(1);
  });
  it('the second time counts as the second; moved on again the same day it is the same one', async () => {
    const t = await add('Bank');
    await planTask(t.id, '2027-01-05', null);
    await planTask(t.id, '2027-01-04', null);
    expect(await slips()).toEqual([]);
    await planTask(t.id, '2027-01-05', null);
    at('2027-01-06T10:00');
    await planTask(t.id, '2027-01-07', null);
    expect((await slips()).map((s) => [s.day, s.nth, s.moved_to])).toEqual([['2027-01-04', 1, '2027-01-05'], ['2027-01-05', 2, '2027-01-07']]);
  });
  it('Goodnight: what is still open slipped, once; done after all, it did not', async () => {
    const a = await add('A');
    const b = await add('B');
    await planTask((await add('C')).id, '2027-01-05', null);
    await add('Next week', { plan_day: '2027-01-08' });
    at('2027-01-04T23:30');
    await closeDay('2027-01-04');
    await closeDay('2027-01-04');
    expect((await slips()).map((s) => [s.title, s.moved_to]).sort()).toEqual([['A', null], ['B', null], ['C', '2027-01-05']]);
    await completeTask(b.id);
    expect((await slips()).map((s) => s.title).sort()).toEqual(['A', 'C']);
    at('2027-01-05T10:00');
    await placeTask(a.id, 'today');
    expect((await slips()).find((s) => s.title === 'A')).toMatchObject({ day: '2027-01-04', nth: 1, moved_to: '2027-01-05' });
  });
  it('another "done by" day moves it only when that was its day', async () => {
    await updateTask((await add('A', { plan_day: null, due_date: '2027-01-04' })).id, { due_date: '2027-01-09' });
    await updateTask((await add('B', { plan_day: null })).id, { due_date: '2027-01-09' });
    expect((await slips()).map((s) => [s.title, s.moved_to])).toEqual([['A', '2027-01-09']]);
  });
  it('there is something to ask only right after a move, and only once', async () => {
    const t = await add('Bank');
    const since = new Date().toISOString();
    expect(await slipSince(t.id, since)).toBeNull();
    await planTask(t.id, '2027-01-05', null);
    const s = (await slipSince(t.id, since))!;
    await answerSlip(s.id, { reason: 'forgot' });
    expect(await slipSince(t.id, since)).toBeNull();
  });
});

it('the backup has it all, and a file from before still imports', async () => {
  await setHeart('2027-01-04', true);
  await planTask((await add('Bank')).id, '2027-01-05', null);
  const file = JSON.stringify(await exportData());
  const other = new LifeDb(`facts-import-${n}`);
  await importData(parseBackup(file), other);
  await importData(parseBackup(file), other);
  expect(await facts(other)).toEqual({ '2027-01-04 heart': '1' });
  expect(await slips(other)).toHaveLength(1);
  const old = parseBackup(file);
  for (const t of ['day_facts', 'slips', 'tries'] as const) delete old.tables[t];
  const older = new LifeDb(`facts-older-${n}`);
  await importData(old, older);
  expect([await older.tasks.count(), await older.slips.count()]).toEqual([1, 0]);
});

it('the watch: the last nights, on the evening they end; a night without a record keeps Goodnight', async () => {
  at('2027-01-04T01:30');
  await noteAsleep(new Date(), 'goodnight');
  at('2027-01-05T01:10');
  await noteAsleep(new Date(), 'goodnight');
  at('2027-01-05T10:00');
  await readSleep(async () => [{ start: Date.parse('2027-01-05T01:40:00+05:30'), end: Date.parse('2027-01-05T08:30:00+05:30') }]);
  expect(await facts()).toEqual({
    '2027-01-03 asleep': '2027-01-03T20:00:00.000Z',
    '2027-01-03 asleep_from': 'goodnight',
    '2027-01-04 asleep': '2027-01-04T20:10:00.000Z',
    '2027-01-04 asleep_from': 'health',
  });
});
