import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { desiredHabitAwards, HABIT_KINDS } from '../../rules/habits';
import { reconcileAwards } from '../../rules/ledger';
import { ensureSeeded, getSettings, pointsBalance, setClock } from '../base';
import { db, LifeDb, ME, type HabitDay } from '../db';
import { getOrCreateDay, updateToday } from '../habitsRepo';
import { addTask } from '../tasksRepo';
import { SyncEngine } from './engine';
import { FakeRemote } from './fakeRemote';
import { ids } from './ids';

const USER = '11111111-1111-4111-8111-111111111111';
let current = new Date('2026-12-17T04:30:00Z'); // 10:00 IST
setClock(() => current);
const at = (iso: string) => {
  current = new Date(iso);
};
const DAY = '2026-12-17';

let remote: FakeRemote;
let laptop: LifeDb;
let n = 0;

beforeEach(async () => {
  at('2026-12-17T04:30:00Z');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  remote = new FakeRemote();
  laptop = new LifeDb(`laptop-${++n}`);
  await laptop.open();
});

const phone = () => new SyncEngine(db, remote, USER);
const lap = () => new SyncEngine(laptop, remote, USER);

async function balance(d: LifeDb): Promise<number> {
  let pts = 0;
  await d.ledger.each((r) => {
    pts += r.pts_delta;
  });
  return pts;
}

/** What the habits repo does, on the laptop's database: change the day, then reconcile the ledger. */
async function laptopTick(patch: Partial<HabitDay>): Promise<void> {
  const settings = await getSettings();
  const id = ids.habitDay(DAY);
  const row = (await laptop.habit_days.get(id)) ?? {
    id, user_id: null, created_at: current.toISOString(), updated_at: current.toISOString(), deleted_at: null,
    day: DAY, steps: 0, steps_source: 'manual' as const, steps_synced_at: null, pushups_done: false, plank_done: false, pages_read: 0, status: 'open' as const,
  };
  if (await laptop.habit_days.get(id)) await laptop.habit_days.update(id, { ...patch, updated_at: current.toISOString() });
  else await laptop.habit_days.add({ ...row, ...patch });
  const next = { ...row, ...patch };
  const existing = await laptop.ledger.where('day').equals(DAY).toArray();
  const drafts = reconcileAwards({ desired: desiredHabitAwards(next, settings.targets, DAY), existing, managedKinds: HABIT_KINDS, day: DAY, ts: current.toISOString() });
  const { ledgerKey } = await import('../../rules/ledger');
  await laptop.ledger.bulkAdd(drafts.map((d) => ({ ...d, id: ids.ledger(ledgerKey(d)), user_id: null, created_at: d.ts, updated_at: d.ts, deleted_at: null })));
}

describe('sync between two devices', () => {
  it('a change on one device appears on the other', async () => {
    await updateToday({ pushups_done: true });
    await addTask({ title: 'Send the invoice', list: 'work', quadrant: 1, estimate_min: 15, due_date: null, steps: ['Open it'] });
    await phone().syncNow();
    await lap().syncNow();
    expect((await laptop.habit_days.get(ids.habitDay(DAY)))?.pushups_done).toBe(true);
    expect((await laptop.tasks.toArray()).map((t) => t.title)).toEqual(['Send the invoice']);
    expect(await laptop.task_steps.count()).toBe(1);
    expect(await balance(laptop)).toBe(30);
    expect(await lap().pendingCount()).toBe(0);
  });

  it('the same tick on both devices offline gives points once', async () => {
    await updateToday({ pushups_done: true });
    await laptopTick({ pushups_done: true });
    await phone().syncNow();
    await lap().syncNow();
    await phone().syncNow();
    expect(remote.rows('ledger')).toHaveLength(1);
    expect(await balance(laptop)).toBe(30);
    expect(await pointsBalance()).toBe(30);
  });

  it('ticks made offline on each device merge field by field', async () => {
    await updateToday({ pushups_done: true }); // phone, 10:00
    at('2026-12-17T05:30:00Z');
    await laptopTick({ plank_done: true }); // laptop, 11:00, never touched push-ups
    await lap().syncNow();
    await phone().syncNow();
    await lap().syncNow();
    for (const d of [db, laptop]) {
      const row = await d.habit_days.get(ids.habitDay(DAY));
      expect(row).toMatchObject({ pushups_done: true, plank_done: true });
    }
    expect(await balance(laptop)).toBe(60);
    expect(await pointsBalance()).toBe(60);
  });

  it('an untick wins only when it is the later change', async () => {
    await updateToday({ pushups_done: true });
    await phone().syncNow();
    await lap().syncNow();
    at('2026-12-17T06:00:00Z');
    await laptopTick({ pushups_done: false });
    await lap().syncNow();
    await phone().syncNow();
    expect((await getOrCreateDay(DAY)).pushups_done).toBe(false);
    expect(await pointsBalance()).toBe(0);
    expect(await balance(laptop)).toBe(0);
  });

  it('offline changes wait in the outbox and go up when back online', async () => {
    remote.online = false;
    await updateToday({ plank_done: true });
    await expect(phone().syncNow()).rejects.toThrow('offline');
    expect(await phone().pendingCount()).toBeGreaterThan(0);
    remote.online = true;
    await phone().syncNow();
    expect(await phone().pendingCount()).toBe(0);
    await lap().syncNow();
    expect((await laptop.habit_days.get(ids.habitDay(DAY)))?.plank_done).toBe(true);
  });

  it('last write wins for tasks, and deletes sync', async () => {
    const t = await addTask({ title: 'Draft', list: 'personal', quadrant: 2, estimate_min: null, due_date: null, steps: [] });
    await phone().syncNow();
    await lap().syncNow();
    at('2026-12-17T05:00:00Z');
    await laptop.tasks.update(t.id, { title: 'Laptop title', updated_at: current.toISOString() });
    at('2026-12-17T05:10:00Z');
    await db.tasks.update(t.id, { title: 'Phone title', updated_at: current.toISOString() });
    await lap().syncNow();
    await phone().syncNow();
    await lap().syncNow();
    expect((await laptop.tasks.get(t.id))?.title).toBe('Phone title');
    expect((await db.tasks.get(t.id))?.title).toBe('Phone title');
    at('2026-12-17T05:20:00Z');
    await laptop.tasks.update(t.id, { deleted_at: current.toISOString() });
    await lap().syncNow();
    await phone().syncNow();
    expect((await db.tasks.get(t.id))?.deleted_at).toBe('2026-12-17T05:20:00.000Z');
  });

  it('a second device signing in does not duplicate default rewards, profile or inventory', async () => {
    await laptop.transaction('rw', laptop.rewards, laptop.profiles, laptop.inventory, async () => {
      const ts = current.toISOString();
      const row = { user_id: null, created_at: ts, updated_at: ts, deleted_at: null };
      await laptop.rewards.add({ ...row, id: ids.reward('Good food order'), name: 'Good food order', cost: 600, active: true, sort_order: 0 });
      await laptop.profiles.add({ ...row, id: ME, settings: {} });
      await laptop.inventory.add({ ...row, id: ME, freezes_held: 0, freeze_slots: 2, double_xp_until: null });
    });
    await phone().syncNow();
    await lap().syncNow();
    expect(await laptop.rewards.count()).toBe(2);
    expect(remote.rows('profiles').map((r) => r.id)).toEqual([USER]);
    expect(remote.rows('inventory').map((r) => r.id)).toEqual([USER]);
    expect(await laptop.inventory.get(ME)).toBeTruthy();
  });

  it('a fresh device never overwrites real settings, freezes or edited rewards with its defaults', async () => {
    const { updateSettings } = await import('../base');
    await updateSettings({ targets: { steps: 8000, pages: 20 } });
    await db.inventory.update(ME, { freezes_held: 2 });
    const food = ids.reward('Good food order');
    await db.rewards.update(food, { cost: 750 });
    await phone().syncNow();
    // The laptop was installed later and seeded its own defaults before signing in.
    at('2026-12-17T09:00:00Z');
    const ts = current.toISOString();
    const { SEED_TS } = await import('../base');
    const seed = { user_id: null, created_at: SEED_TS, updated_at: SEED_TS, deleted_at: null };
    await laptop.profiles.add({ ...seed, id: ME, settings: {} });
    await laptop.inventory.add({ ...seed, id: ME, freezes_held: 0, freeze_slots: 2, double_xp_until: null });
    await laptop.rewards.add({ ...seed, id: food, name: 'Good food order', cost: 600, active: true, sort_order: 0 });
    expect(ts > SEED_TS).toBe(true);
    await lap().syncNow();
    await phone().syncNow();
    expect((await laptop.profiles.get(ME))?.settings.targets).toEqual({ steps: 8000, pages: 20 });
    expect((await laptop.inventory.get(ME))?.freezes_held).toBe(2);
    expect((await laptop.rewards.get(food))?.cost).toBe(750);
    expect((await db.rewards.get(food))?.cost).toBe(750);
  });

  it('reports profile rows that came down, so the theme can follow', async () => {
    const { updateSettings } = await import('../base');
    await updateSettings({ theme: 'firstlight' });
    await phone().syncNow();
    const seen: string[] = [];
    await new SyncEngine(laptop, remote, USER, (table, rows) => {
      if (table === 'profiles') seen.push(String((rows[0].settings as { theme: string }).theme));
    }).syncNow();
    expect(seen).toEqual(['firstlight']);
  });

  it('rows pulled from the server are not sent back', async () => {
    await updateToday({ pushups_done: true });
    await phone().syncNow();
    await lap().syncNow();
    const before = remote.pushes;
    await lap().push();
    expect(remote.pushes).toBe(before);
  });
});
