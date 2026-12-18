import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { ledgerKey } from '../../rules/ledger';
import { LifeDb } from '../db';
import { ids } from './ids';

const V2 = {
  profiles: 'id',
  habit_days: 'id, &day, status',
  tasks: 'id, list, status',
  task_steps: 'id, task_id',
  brain_dump: 'id',
  focus_sessions: 'id, task_id',
  books: 'id, status',
  reading_logs: 'id, day',
  games: 'id, status',
  game_sessions: 'id, game_id',
  ledger: 'id, day, kind, &[kind+ref_type+ref_id+day]',
  inventory: 'id',
  rewards: 'id',
  redemptions: 'id',
  achievements: 'id, &code',
  meta: 'key',
};

describe('local schema v3 upgrade', () => {
  it('moves rows to stable ids, keeps links, and queues everything for the first push', async () => {
    const name = 'upgrade-test';
    const old = new Dexie(name);
    old.version(1).stores(V2);
    old.version(2).stores({});
    await old.open();
    const r = { user_id: null, created_at: '2026-12-16T05:00:00.000Z', updated_at: '2026-12-16T05:00:00.000Z', deleted_at: null };
    await old.table('habit_days').add({ ...r, id: 'random-day', day: '2026-12-16', steps: 0, steps_source: 'manual', steps_synced_at: null, pushups_done: true, plank_done: false, pages_read: 0, status: 'open' });
    const led = { ts: r.created_at, kind: 'habit', xp_delta: 30, pts_delta: 30, ref_type: 'habit', ref_id: 'pushups', day: '2026-12-16', note: null };
    await old.table('ledger').add({ ...r, ...led, id: 'random-ledger' });
    await old.table('rewards').add({ ...r, id: 'random-reward', name: 'Good food order', cost: 600, active: true, sort_order: 0 });
    await old.table('rewards').add({ ...r, id: 'my-reward', name: 'Cinema', cost: 900, active: true, sort_order: 1 });
    await old.table('redemptions').add({ ...r, id: 'red-1', reward_id: 'random-reward', cost: 600, claimed_at: r.created_at });
    await old.table('tasks').add({ ...r, id: 'task-1', list: 'work', quadrant: 1, title: 'T', estimate_min: null, due_date: null, status: 'open', sort_order: 0, completed_at: null, actual_min: null });
    old.close();

    const db = new LifeDb(name);
    await db.open();
    const day = await db.habit_days.get(ids.habitDay('2026-12-16'));
    expect(day).toMatchObject({ pushups_done: true, _dirty: 1, field_at: { pushups_done: r.updated_at } });
    expect(await db.ledger.get(ids.ledger(ledgerKey(led)))).toBeTruthy();
    expect(await db.rewards.get(ids.reward('Good food order'))).toBeTruthy();
    expect(await db.rewards.get('my-reward')).toBeTruthy();
    expect((await db.redemptions.get('red-1'))?.reward_id).toBe(ids.reward('Good food order'));
    expect((await db.tasks.get('task-1'))?._dirty).toBe(1);
    expect(await db.ledger.count()).toBe(1);
    db.close();
  });
});
