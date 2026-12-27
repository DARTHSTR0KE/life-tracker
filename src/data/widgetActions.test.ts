import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { ensureSeeded, pointsBalance, setClock } from './base';
import { addTask, deleteTask, startFocus } from './tasksRepo';
import { applyWidgetActions, type WidgetAction } from './widgetActions';

let current = new Date('2026-12-17T04:30:00Z'); // 10:00 IST
setClock(() => current);
const tap = (over: Partial<WidgetAction>): WidgetAction => ({ id: Math.random().toString(36), type: 'habit_done', target: 'pushups', day: '2026-12-17', ts: current.getTime(), ...over });

beforeEach(async () => {
  current = new Date('2026-12-17T04:30:00Z');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

describe('widget taps go through the rules engine', () => {
  it('a habit tick earns the same points as in the app, through the ledger', async () => {
    const { handled, outcome } = await applyWidgetActions([tap({ id: 'a' })]);
    expect(handled).toEqual(['a']);
    expect(outcome).toMatchObject({ xp: 30, pts: 30 });
    expect(await pointsBalance()).toBe(30);
    expect((await db.ledger.toArray()).filter((r) => r.pts_delta > 0)).toHaveLength(1);
  });

  it('the same tap read twice, or two taps on the same habit, count once', async () => {
    await applyWidgetActions([tap({ id: 'a' }), tap({ id: 'a' }), tap({ id: 'b' })]);
    await applyWidgetActions([tap({ id: 'a' })]);
    expect(await pointsBalance()).toBe(30);
  });

  it('a tick from yesterday does not count today', async () => {
    const { handled } = await applyWidgetActions([tap({ id: 'old', day: '2026-12-16' })]);
    expect(handled).toEqual(['old']);
    expect(await pointsBalance()).toBe(0);
  });

  it('steps and pages cannot be ticked from a widget', async () => {
    await applyWidgetActions([tap({ target: 'walk' }), tap({ target: 'read' })]);
    expect(await pointsBalance()).toBe(0);
  });

  it('Done on a task completes it once, even if the laptop got there first', async () => {
    const t = await addTask({ title: 'Send the deck', list: 'work', quadrant: 1, estimate_min: 15, due_date: null, steps: [] });
    const first = await applyWidgetActions([tap({ type: 'task_done', target: t.id })]);
    expect(first.outcome.pts).toBeGreaterThan(0);
    const before = await pointsBalance();
    await applyWidgetActions([tap({ type: 'task_done', target: t.id })]);
    expect(await pointsBalance()).toBe(before);
    expect((await db.tasks.get(t.id))?.status).toBe('done');
  });

  it('a task deleted elsewhere is dropped quietly', async () => {
    const t = await addTask({ title: 'Send the deck', list: 'work', quadrant: 1, estimate_min: 15, due_date: null, steps: [] });
    await deleteTask(t.id);
    const { handled, outcome } = await applyWidgetActions([tap({ id: 'gone', type: 'task_done', target: t.id })]);
    expect(handled).toEqual(['gone']);
    expect(outcome.pts).toBe(0);
  });

  it('Stop on the timer stops the focus session', async () => {
    const id = await startFocus(null, 25);
    current = new Date('2026-12-17T04:40:00Z');
    await applyWidgetActions([tap({ type: 'timer_stop', target: id })]);
    expect((await db.focus_sessions.get(id))?.actual_min).toBe(10);
  });

  it('bad entries are dropped so they cannot block the queue', async () => {
    const { handled } = await applyWidgetActions([{ id: 'junk', type: 'explode' }, null, 5]);
    expect(handled).toEqual(['junk']);
  });
});
