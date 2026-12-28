import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { FakeRemote } from './fakeRemote';

// The whole path a sign-in takes on a new install, with Supabase replaced by an in-memory server.
const USER = '11111111-1111-4111-8111-111111111111';
const server = vi.hoisted(() => ({
  remote: null as unknown,
  signIn: (_event: string, _session: unknown) => {},
  changed: {} as Record<string, () => void>,
}));
vi.mock('./supabase', () => {
  const channel = {
    on: (_e: string, f: { table: string }, cb: () => void) => {
      server.changed[f.table] = cb;
      return channel;
    },
    subscribe: () => channel,
  };
  const sb = {
    auth: {
      onAuthStateChange: (cb: typeof server.signIn) => {
        server.signIn = cb;
      },
      signOut: async () => {},
    },
    channel: () => channel,
    removeChannel: async () => {},
  };
  return {
    getSupabase: () => sb,
    SupabaseRemote: class {
      push = (...a: Parameters<FakeRemote['push']>) => (server.remote as FakeRemote).push(...a);
      fresh = () => (server.remote as FakeRemote).fresh();
      startFresh = (...a: Parameters<FakeRemote['startFresh']>) => (server.remote as FakeRemote).startFresh(...a);
      pull = (...a: Parameters<FakeRemote['pull']>) => (server.remote as FakeRemote).pull(...a);
    },
  };
});

const { bootSync, useSync } = await import('./syncStore');
const { ensureSeeded, getSettings } = await import('../base');
const { chooseTheme } = await import('../theme');
const { useThemeStore } = await import('../../theme/themeStore');

const remote = new FakeRemote();
server.remote = remote;
const online = () => remote.rows('profiles')[0].settings as { theme: string; targets: { steps: number } };
const saveOnline = (settings: object, updated_at: string) =>
  remote.push('profiles', [{ id: USER, user_id: USER, created_at: updated_at, updated_at, deleted_at: null, settings }]);

describe('signing in on a new install', () => {
  beforeAll(async () => {
    await saveOnline({ theme: 'firstlight', targets: { steps: 9000, pages: 12 } }, '2026-12-01T10:00:00.000Z');
    await ensureSeeded();
    await chooseTheme('skyline'); // onboarding, just now
    bootSync();
    server.signIn('SIGNED_IN', { user: { id: USER, email: 'me@example.com' } });
    await vi.waitFor(() => expect(useSync.getState().status).toBe('synced'), 3000);
  });

  it('brings back the saved settings and look, on screen too', async () => {
    expect(await getSettings()).toMatchObject({ theme: 'firstlight', targets: { steps: 9000, pages: 12 } });
    expect(useThemeStore.getState().theme).toBe('firstlight');
    expect(online()).toMatchObject({ theme: 'firstlight', targets: { steps: 9000 } });
  });

  it('a look picked here goes up', async () => {
    await chooseTheme('vice');
    await vi.waitFor(() => expect(online().theme).toBe('vice'), 4000);
  });

  it('a look picked on the other device shows here', async () => {
    await saveOnline({ ...online(), theme: 'skyline' }, new Date(Date.now() + 1000).toISOString());
    server.changed.profiles();
    await vi.waitFor(() => expect(useThemeStore.getState().theme).toBe('skyline'), 3000);
    expect((await getSettings()).theme).toBe('skyline');
    expect(online().theme).toBe('skyline');
  });
});

describe('start fresh, signed in', () => {
  it('clears online and here, and the sync goes on', async () => {
    const { startFresh } = await import('../freshRepo');
    const { addTask } = await import('../tasksRepo');
    const { db } = await import('../db');
    const add = (title: string) => addTask({ title, list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [] });
    await add('Old');
    await vi.waitFor(() => expect(remote.rows('tasks')).toHaveLength(1), 4000);
    await startFresh([]);
    expect(remote.rows('tasks')).toEqual([]);
    expect(await db.tasks.count()).toBe(0);
    await add('New');
    await vi.waitFor(() => expect(remote.rows('tasks').map((t) => t.title)).toEqual(['New']), 4000);
    await vi.waitFor(() => expect(useSync.getState()).toMatchObject({ status: 'synced' }), 4000);
    remote.online = false;
    await expect(startFresh([])).rejects.toThrow();
    expect(await db.tasks.count()).toBe(1);
    remote.online = true;
  });
});
