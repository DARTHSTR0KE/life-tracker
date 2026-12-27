import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Answers from the closed phone (docs/FEATURE-ROUND-3.md § 12): each counts once, whichever app is open.
interface Row { id: string; act: { type: string; target: string; day: string }; at: string; applied_by: string | null }
const server = vi.hoisted(() => ({ rows: [] as unknown[], up: true, session: true }));
vi.mock('./sync/supabase', () => ({
  getSupabase: () => ({
    auth: { getSession: async () => ({ data: { session: server.session ? {} : null }, error: null }) },
    // As lt_take_answers in supabase/migrations/…_round3_live.sql.
    rpc: async (_: string, { app, mine }: { app: string; mine: { id: string; act: Row['act']; ts: number }[] }) => {
      if (!server.up) return { data: null, error: { message: 'offline' } };
      const rows = server.rows as Row[];
      for (const m of mine) if (!rows.some((r) => r.id === m.id)) rows.push({ id: m.id, act: m.act, at: new Date(m.ts).toISOString(), applied_by: null });
      for (const r of rows) r.applied_by ??= app;
      return { data: rows.filter((r) => r.applied_by === app), error: null };
    },
  }),
}));
const { appId, mayDo, takeAnswers } = await import('./answers');
const { ensureSeeded, now } = await import('./base');
const { db } = await import('./db');
const { SEEN } = await import('./remoteActions');
const { addTask } = await import('./tasksRepo');
const { applyWidgetActions } = await import('./widgetActions');

const id = (n: number) => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}`;
const tap = (n: number, target: string, sent = false) => ({ id: id(n), type: 'note' as const, target, day: '2026-12-28', ts: now().getTime() - 1000 + n, sent });
const row = (n: number, target: string, by: string | null = null): Row => ({ id: id(n), act: { type: 'note', target, day: '2026-12-28' }, at: now().toISOString(), applied_by: by });
const task = (over: object = {}) => addTask({ title: 'Report', list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [], ...over });
/** As useWidgets.ts does it on the phone. */
const phoneOpens = async (queue: unknown[]) => {
  const { now: list, elsewhere } = await mayDo(queue);
  const { handled } = await applyWidgetActions(list);
  return [...handled, ...elsewhere];
};

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureSeeded();
  Object.assign(server, { rows: [], up: true, session: true });
});

describe('an answer given while the app was closed', () => {
  it('is done by the app that opens first, and only there', async () => {
    const t = await task();
    server.rows = [row(1, `done:${t.id}`)];
    const got = await takeAnswers();
    expect(got).toMatchObject([{ id: id(1), type: 'note', target: `done:${t.id}` }]);
    await applyWidgetActions(got as object[]);
    expect((await db.tasks.get(t.id))?.status).toBe('done');
    const paid = await db.ledger.count();
    // Asked again: it comes once more, and is not done once more.
    await applyWidgetActions((await takeAnswers()) as object[]);
    expect(await db.ledger.count()).toBe(paid);
  });
  it('an hour later is one hour, however often it is told', async () => {
    const t = await task({ plan_day: '2099-01-01', plan_time: '10:00' });
    const one = tap(1, `hour:${t.id}`);
    await applyWidgetActions([one]);
    await applyWidgetActions([{ ...one, sent: true }]);
    await Promise.all([applyWidgetActions([one]), applyWidgetActions([one])]);
    expect((await db.tasks.get(t.id))?.plan_time).toBe('11:00');
  });
  it('the phone leaves alone what the laptop has done, and tells the watch', async () => {
    const t = await task({ plan_day: '2099-01-01', plan_time: '10:00' });
    const remote = `r:${JSON.stringify({ i: 'from-the-watch', a: 'done', id: t.id })}`;
    server.rows = [row(1, `hour:${t.id}`, 'the laptop'), row(3, remote, 'the laptop')];
    const gone = await phoneOpens([tap(1, `hour:${t.id}`, true), tap(2, 'walk'), tap(3, remote, true)]);
    expect(gone.sort()).toEqual([id(1), id(2), id(3)]);
    expect((await db.tasks.get(t.id))?.plan_time).toBe('10:00');
    expect((await db.meta.get(SEEN))?.value).toEqual(['from-the-watch']);
  });
  it('one that never arrived is done here after all', async () => {
    const t = await task({ plan_day: '2099-01-01', plan_time: '10:00' });
    expect(await phoneOpens([tap(1, `hour:${t.id}`, true)])).toEqual([id(1)]);
    expect((await db.tasks.get(t.id))?.plan_time).toBe('11:00');
    expect(server.rows).toMatchObject([{ id: id(1), applied_by: await appId() }]);
  });
  it('without internet the sent ones wait, the others don’t', async () => {
    server.up = false;
    const t = await task();
    expect(await phoneOpens([tap(1, `done:${t.id}`, true), tap(2, 'walk')])).toEqual([id(2)]);
    expect((await db.tasks.get(t.id))?.status).toBe('open');
  });
  it('signed out, everything is this phone’s own again', async () => {
    server.session = false;
    const t = await task();
    expect(await phoneOpens([tap(1, `done:${t.id}`, true)])).toEqual([id(1)]);
    expect((await db.tasks.get(t.id))?.status).toBe('done');
  });
  it('about a task that hasn’t come here yet, it waits for it', async () => {
    const t = await task();
    await db.tasks.delete(t.id);
    const a = tap(1, `done:${t.id}`);
    expect((await applyWidgetActions([a])).handled).toEqual([]);
    await db.tasks.put(t);
    expect((await applyWidgetActions([a])).handled).toEqual([id(1)]);
    expect((await db.tasks.get(t.id))?.status).toBe('done');
    // For ever it doesn't: after two days it is dropped.
    expect((await applyWidgetActions([{ ...a, id: id(2), target: 'done:unknown', ts: a.ts - 3 * 86_400_000 }])).handled).toEqual([id(2)]);
  });
});
