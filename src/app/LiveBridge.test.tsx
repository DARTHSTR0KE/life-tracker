import 'fake-indexeddb/auto';
import { act, render, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

const cloud = vi.hoisted(() => ({ phone: true as boolean | null, saved: [] as { body: string; mine: string }[], woke: [] as (boolean | undefined)[], answers: [] as unknown[], here: () => {} }));
vi.mock('../data/live', () => ({
  phoneListens: async () => cloud.phone,
  saveLive: async (_: string, body: string, mine: string) => (cloud.saved.push({ body, mine }), true),
  wake: async (o: { urgent?: boolean }) => (cloud.woke.push(o.urgent), { set: true, sent: 1 }),
}));
vi.mock('../data/answers', () => ({ takeAnswers: async () => cloud.answers.splice(0) }));
vi.mock('../data/sync/syncStore', async (real) => ({ ...(await real<object>()), syncNow: async () => undefined, signedIn: () => 'made-up-person', onLocalWrites: (f: () => void) => ((cloud.here = f), () => undefined) }));

const { useSync } = await import('../data/sync/syncStore');
const { db } = await import('../data/db');
const { ensureSeeded, now } = await import('../data/base');
const { addTask, startFocus } = await import('../data/tasksRepo');
const { dayKey } = await import('../rules/day');
const { LiveBridge } = await import('./LiveBridge');

const today = () => dayKey(now(), 0);
const task = (title: string) => addTask({ title, list: 'work', quadrant: 1, estimate_min: 15, due_date: today(), steps: [] });
const show = () => render(<MemoryRouter><LiveBridge /></MemoryRouter>);
const last = () => cloud.saved.at(-1);

beforeEach(async () => {
  Object.assign(cloud, { phone: true, saved: [], woke: [], answers: [] });
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  useSync.setState({ email: 'made-up@example.com', status: 'synced', pending: 0, lastSyncedAt: new Date().toISOString() });
});

it('writes what the phone needs, in both versions, and says at once when a clock starts', async () => {
  const t = await task('Slides for Thursday');
  const { unmount } = show();
  await waitFor(() => expect(last()?.body).toContain('Slides for Thursday'), { timeout: 5000 });
  expect((JSON.parse(last()!.body) as { onlyMine: boolean }).onlyMine).toBe(false);
  expect((JSON.parse(last()!.mine) as { onlyMine: boolean }).onlyMine).toBe(true);
  await act(async () => {
    cloud.here();
    await startFocus(t.id, 25);
  });
  await waitFor(() => expect((JSON.parse(last()!.body) as { watch: { clock: { id: string } | null } }).watch.clock?.id).toBe(t.id), { timeout: 5000 });
  await waitFor(() => expect(cloud.woke).toContain(true), { timeout: 5000 });
  unmount();
}, 20_000);

it('an answer from the wrist is done here, once', async () => {
  const t = await task('Call the plumber');
  cloud.phone = false;
  cloud.answers = [{ id: 'a1', type: 'note', target: `done:${t.id}`, day: today(), ts: Date.now() }];
  const { unmount } = show();
  await waitFor(async () => expect((await db.tasks.get(t.id))?.status).toBe('done'), { timeout: 5000 });
  const rows = await db.ledger.count();
  cloud.answers = [{ id: 'a1', type: 'note', target: `done:${t.id}`, day: today(), ts: Date.now() }];
  await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
  await waitFor(() => expect(cloud.answers).toEqual([]));
  expect(await db.ledger.count()).toBe(rows);
  // Nobody listens: nothing is written.
  expect(cloud.saved).toEqual([]);
  unmount();
}, 20_000);

it('signed out it does nothing', async () => {
  useSync.setState({ email: null });
  const { unmount } = show();
  await new Promise((r) => setTimeout(r, 300));
  expect(cloud.saved).toEqual([]);
  unmount();
});
