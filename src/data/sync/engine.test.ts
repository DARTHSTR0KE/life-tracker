import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { desiredHabitAwards, HABIT_KINDS } from '../../rules/habits';
import { reconcileAwards } from '../../rules/ledger';
import { ensureSeeded, getSettings, pointsBalance, SEED_TS, setClock, updateSettings } from '../base';
import { db, LifeDb, ME, type HabitDay } from '../db';
import { getOrCreateDay, updateToday } from '../habitsRepo';
import { addGame, deletePlayTime, logPlay } from '../gamesRepo';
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

/** A device installed today: the defaults it set up itself. */
async function installLaptop(settings: Record<string, unknown> = {}, updated_at = SEED_TS): Promise<void> {
  await laptop.profiles.add({ user_id: null, created_at: SEED_TS, deleted_at: null, updated_at, id: ME, settings });
}
const themeOn = async (d: LifeDb) => (await d.profiles.get(ME))?.settings.theme;

describe('the first sync of a new install', () => {
  it('online settings win over a theme picked a minute ago, and nothing is overwritten online', async () => {
    await updateSettings({ theme: 'firstlight', nudgeStyle: 'persistent', targets: { steps: 8000, pages: 20 } });
    await phone().syncNow();
    // Later, a new laptop: onboarding stamps its own choice as the newest change of all.
    at('2026-12-18T09:00:00Z');
    await installLaptop({ theme: 'skyline', targets: { steps: 6000, pages: 10 } }, current.toISOString());
    const seen: unknown[] = [];
    await new SyncEngine(laptop, remote, USER, (table, rows) => {
      if (table === 'profiles') seen.push((rows[0].settings as { theme: string }).theme);
    }).syncNow();
    expect((await laptop.profiles.get(ME))?.settings).toMatchObject({ theme: 'firstlight', nudgeStyle: 'persistent', targets: { steps: 8000, pages: 20 } });
    expect(seen[0]).toBe('firstlight');
    expect(remote.rows('profiles')[0].settings).toMatchObject({ theme: 'firstlight', targets: { steps: 8000, pages: 20 } });
    await phone().syncNow();
    expect(await themeOn(db)).toBe('firstlight');
  });

  it('what was added before signing in still goes up', async () => {
    await phone().syncNow();
    at('2026-12-18T09:00:00Z');
    await installLaptop({ theme: 'skyline' }, current.toISOString());
    await laptopTick({ pushups_done: true });
    await lap().syncNow();
    expect(remote.rows('habit_days')).toHaveLength(1);
    expect(await lap().pendingCount()).toBe(0);
  });

  it('a new account with nothing online takes the settings of this device', async () => {
    await updateSettings({ theme: 'skyline' });
    await phone().syncNow();
    expect(remote.rows('profiles')[0].settings).toMatchObject({ theme: 'skyline' });
  });

  it('a first sync that breaks off after the pull is not a first sync again: later changes count', async () => {
    await updateSettings({ theme: 'firstlight' });
    await phone().syncNow();
    await installLaptop();
    await laptopTick({ pushups_done: true });
    remote.push = async () => {
      throw new Error('offline');
    };
    await expect(lap().syncNow()).rejects.toThrow('offline');
    at('2026-12-18T09:00:00Z');
    await laptop.profiles.update(ME, { settings: { theme: 'vice' }, updated_at: current.toISOString() });
    delete (remote as Partial<FakeRemote>).push;
    await lap().syncNow();
    expect(remote.rows('profiles')[0].settings).toMatchObject({ theme: 'vice' });
  });

  it('a device that synced before this version is not treated as new', async () => {
    await phone().syncNow();
    await phone().syncNow(); // earlier versions always read back what they sent, which leaves a cursor
    await db.meta.delete(`synced:${USER}`);
    at('2026-12-18T09:00:00Z');
    await updateSettings({ theme: 'skyline' });
    await phone().syncNow();
    expect(await themeOn(db)).toBe('skyline');
    expect(remote.rows('profiles')[0].settings).toMatchObject({ theme: 'skyline' });
  });
});

describe('a theme change reaches the other device', () => {
  beforeEach(async () => {
    await updateSettings({ theme: 'vice' });
    await phone().syncNow();
    await installLaptop();
    await lap().syncNow();
  });
  const pickOnLaptop = async (theme: string) => {
    const settings = { ...(await laptop.profiles.get(ME))!.settings, theme } as never;
    await laptop.profiles.update(ME, { settings, updated_at: current.toISOString() });
  };

  it('both ways, one after the other', async () => {
    at('2026-12-18T09:00:00Z');
    await updateSettings({ theme: 'skyline' });
    await phone().syncNow();
    await lap().syncNow();
    expect(await themeOn(laptop)).toBe('skyline');
    at('2026-12-18T09:01:00Z');
    await pickOnLaptop('firstlight');
    await lap().syncNow();
    await phone().syncNow();
    expect(await themeOn(db)).toBe('firstlight');
  });

  it('even when the clock of the device that changes it last is behind', async () => {
    at('2026-12-18T09:03:00Z'); // the phone's clock runs three minutes fast
    await updateSettings({ theme: 'skyline' });
    await phone().syncNow();
    await lap().syncNow();
    at('2026-12-18T09:00:30Z');
    await pickOnLaptop('firstlight');
    await lap().syncNow();
    await phone().syncNow();
    expect(await themeOn(db)).toBe('firstlight');
    expect(await themeOn(laptop)).toBe('firstlight');
  });
});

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

  it('+1 h on one device is there once on the other, with its day, and so is its Undo', async () => {
    const g = await addGame({ title: 'A', est_hours: 10 });
    await phone().syncNow();
    await lap().syncNow();
    const s = await logPlay(g.id, 60);
    const both = async () => {
      for (let i = 0; i < 2; i++) {
        await phone().syncNow();
        await lap().syncNow();
      }
      return Promise.all([db, laptop].map(async (d) => [(await d.games.get(g.id))?.hours_logged, (await d.game_sessions.filter((x) => !x.deleted_at).toArray()).map((x) => [x.id, x.started_at, x.minutes])]));
    };
    const once = [1, [[s!.id, s!.started_at, 60]]];
    expect(await both()).toEqual([once, once]);
    expect(remote.rows('game_sessions')).toHaveLength(1);
    await deletePlayTime(s!.id);
    expect(await both()).toEqual([[0, []], [0, []]]);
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
    await updateSettings({ targets: { steps: 8000, pages: 20 } });
    await db.inventory.update(ME, { freezes_held: 2 });
    const food = ids.reward('Good food order');
    await db.rewards.update(food, { cost: 750 });
    await phone().syncNow();
    // The laptop was installed later and seeded its own defaults before signing in.
    at('2026-12-17T09:00:00Z');
    const ts = current.toISOString();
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
