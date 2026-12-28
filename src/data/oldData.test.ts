import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { importData, parseBackup } from './backup';
import { ensureSeeded, getSettings, pointsBalance, setClock } from './base';
import { db, LifeDb, ME } from './db';
import { findSecret } from './secretsRepo';
import { withDefaults } from './settings';
import { SyncEngine } from './sync/engine';
import { FakeRemote } from './sync/fakeRemote';
import { addTask } from './tasksRepo';

// Phase 8 changed what is saved. Nothing saved before it may be lost.
const USER = '11111111-1111-4111-8111-111111111111';
setClock(() => new Date('2026-12-22T04:30:00Z'));
const r = { user_id: null, created_at: '2026-12-16T05:00:00.000Z', updated_at: '2026-12-16T05:00:00.000Z', deleted_at: null };
const oldTask = { ...r, id: 'task-1', list: 'work', quadrant: 1, title: 'Send the invoice', estimate_min: null, due_date: null, status: 'open', sort_order: 0, completed_at: null, actual_min: null };
const oldMovie = { ...r, id: 'day-1', kind: 'movie_night', group: null, title: 'Movie night', date: '2026-12-24', time: '21:30', repeat_yearly: false, plan: [], plan_final: false, started_at: null };
const oldSettings = { theme: 'frontier', partnerName: 'Coony', appIcon: { mode: 'mix', mix: { character: 'ash' }, occasions: false, festivals: ['diwali'] } };
let n = 0;

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

describe('a phone that updates from the last version', () => {
  it('keeps its rows, gains the new fields, and has nothing to push again', async () => {
    const name = `v6-${++n}`;
    const now = new LifeDb(`${name}-shape`);
    await now.open();
    const stores = Object.fromEntries(now.tables.filter((t) => t.name !== 'secrets').map((t) => [t.name, [t.schema.primKey.src, ...t.schema.indexes.map((i) => i.src)].join(', ')]));
    now.close();
    const old = new Dexie(name);
    old.version(6).stores(stores);
    await old.open();
    await old.table('tasks').add({ ...oldTask, _dirty: 0 });
    await old.table('special_days').add({ ...oldMovie, _dirty: 0 });
    await old.table('profiles').add({ ...r, id: ME, settings: oldSettings, _dirty: 0 });
    const oldPlan = { ...r, id: 'plan-1', title: 'Weekend in Alibaug', start_date: '2026-12-01', end_date: '2026-12-03', time: null, place: 'Alibaug' };
    await old.table('plans').add({ ...oldPlan, _dirty: 0 });
    old.close();

    const next = new LifeDb(name);
    await next.open();
    expect(await next.tasks.get('task-1')).toEqual({ ...oldTask, plan_day: null, plan_time: null, calendar_event: null, calendar_event_at: null, wait: null, wait_who: null, enough: null, hold_at: null, hold_line: null, remind_again: false, _dirty: 0 });
    expect(await next.special_days.get('day-1')).toMatchObject({ title: 'Movie night', apart: false, _dirty: 0 });
    expect((await next.profiles.get(ME))?.settings).toMatchObject({ partnerName: 'Coony' });
    expect(await next.plans.get('plan-1')).toMatchObject({ ...oldPlan, kind: null, going_by: null, bag: null, left_at: null, _dirty: 0 });
    expect(await next.secrets.count()).toBe(0);
    next.close();
  });
});

describe('settings from any version', () => {
  it('Frontier becomes Vice Nights and the other themes stay', () => {
    expect(withDefaults(oldSettings as never).theme).toBe('vice');
    expect(withDefaults({ theme: 'skyline' }).theme).toBe('skyline');
    expect(withDefaults({ theme: 'firstlight' }).theme).toBe('firstlight');
  });
  it('the old icon picker becomes the two switches', () => {
    expect(withDefaults(oldSettings as never).appIcon).toEqual({ followTheme: true, specialDays: false });
    expect(withDefaults(undefined).appIcon).toEqual({ followTheme: true, specialDays: true });
  });
});

describe('a backup made before Phase 8', () => {
  it.each([1, 2, 3])('version %i opens with everything in it', async (version) => {
    const led = { ts: r.created_at, kind: 'habit', xp_delta: 30, pts_delta: 30, ref_type: 'habit', ref_id: 'pushups', day: '2026-12-16', note: null };
    const file = JSON.stringify({ app: 'life-tracker', version, exported_at: r.created_at, tables: { tasks: [oldTask], special_days: [oldMovie], ledger: [{ ...r, ...led, id: 'l-1' }], profiles: [{ ...r, id: ME, updated_at: '2027-01-01T00:00:00.000Z', settings: oldSettings }] } });
    await importData(parseBackup(file));
    expect(await db.tasks.get('task-1')).toMatchObject({ title: 'Send the invoice', plan_day: null, plan_time: null });
    expect(await db.special_days.get('day-1')).toMatchObject({ apart: false });
    expect(await pointsBalance()).toBe(30);
    expect(await getSettings()).toMatchObject({ theme: 'vice', partnerName: 'Coony' });
  });
});

describe('sync between an old and a new version', () => {
  it('rows without the new fields arrive whole', async () => {
    const remote = new FakeRemote();
    await remote.push('tasks', [{ ...oldTask, id: '22222222-2222-4222-8222-222222222222', user_id: USER }] as never);
    await new SyncEngine(db, remote, USER).syncNow();
    expect((await db.tasks.toArray())[0]).toMatchObject({ title: 'Send the invoice', plan_day: null, plan_time: null });
  });
  it('a planned time reaches the other device', async () => {
    const remote = new FakeRemote();
    const laptop = new LifeDb(`laptop-old-${++n}`);
    await addTask({ title: 'Call the bank', list: 'work', quadrant: 1, estimate_min: 15, due_date: null, steps: [], plan_day: '2026-12-22', plan_time: '16:00' });
    await new SyncEngine(db, remote, USER).syncNow();
    await new SyncEngine(laptop, remote, USER).syncNow();
    expect((await laptop.tasks.toArray())[0]).toMatchObject({ plan_day: '2026-12-22', plan_time: '16:00' });
  });
  it('a secret found on both devices is kept once and gives no points', async () => {
    const remote = new FakeRemote();
    const laptop = new LifeDb(`laptop-old-${++n}`);
    expect(await findSecret('painted_egg')).toBe(true);
    expect(await findSecret('painted_egg')).toBe(false);
    const mine = (await db.secrets.toArray())[0];
    await laptop.secrets.add({ ...mine, found_at: '2026-12-20T00:00:00.000Z' });
    await new SyncEngine(db, remote, USER).syncNow();
    await new SyncEngine(laptop, remote, USER).syncNow();
    await new SyncEngine(db, remote, USER).syncNow();
    expect(await db.secrets.count()).toBe(1);
    expect(await laptop.secrets.count()).toBe(1);
    expect(await pointsBalance()).toBe(0);
  });
});
