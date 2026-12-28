import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { CalEvent } from '../rules/calendar';
import { ensureSeeded, getSettings, pointsBalance, setClock } from './base';
import { db } from './db';
import { factOf } from './factsRepo';
import { forMeAgain, meet, notForMe, setTravel, unmeet } from './meetingsRepo';
import { startFocus, addTask, completeTask, finishFocus, pauseFocus, takeUp, addStep } from './tasksRepo';
import { bringBack, tuckedLately, tuckOld, tuckSeen } from './tuckRepo';

let current = new Date('2026-12-22T10:00:00+05:30');
setClock(() => current);
const at = (s: string) => void (current = new Date(`2026-12-${s}:00+05:30`));
const add = (title: string, p: object = {}) => addTask({ title, list: 'work', quadrant: 3, estimate_min: 60, due_date: null, steps: [], plan_day: '2026-12-22', ...p });
const row = async (id: string) => (await db.tasks.get(id))!;
const waits = async () => (await getSettings()).focusPaused;
const running = async () => db.focus_sessions.filter((f) => f.actual_min === null && !f.deleted_at).toArray();

beforeEach(async () => {
  at('22T10:00');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

describe('taking something else up', () => {
  it('what is on waits: its minutes are written, its time left and the line are kept', async () => {
    const [a, b] = [await add('Annual report'), await add('Call the bank', { estimate_min: 15 })];
    await addStep(a.id, 'The numbers on page 3');
    await startFocus(a.id, 60);
    at('22T10:20');
    await takeUp(b, 25);
    expect(await waits()).toEqual({ taskId: a.id, leftMin: 40, line: 'The numbers on page 3', at: current.toISOString() });
    expect((await row(a.id)).actual_min).toBe(20);
    expect(await running()).toMatchObject([{ task_id: b.id, planned_min: 15 }]);
    // And back again, after Done.
    at('22T10:35');
    await completeTask(b.id);
    expect((await waits())?.taskId).toBe(a.id);
    await takeUp(a, 25);
    expect(await waits()).toBeNull();
    expect(await running()).toMatchObject([{ task_id: a.id, planned_min: 40 }]);
  });
  it('a third one: the first is on the list without a time, and says where he was', async () => {
    const [a, b, c] = [await add('A', { plan_time: '10:00' }), await add('B'), await add('C', { estimate_min: null })];
    await addStep(a.id, 'Page 3');
    await startFocus(a.id, 60);
    at('22T10:10');
    await takeUp(b, 25);
    at('22T10:20');
    await takeUp(c, 25);
    expect(await waits()).toMatchObject({ taskId: b.id, leftMin: 50, line: null });
    expect(await row(a.id)).toMatchObject({ plan_day: '2026-12-22', plan_time: null, hold_line: 'Page 3', status: 'open' });
    // No minute is lost.
    const min = (await db.focus_sessions.toArray()).filter((f) => f.actual_min !== null).map((f) => f.actual_min);
    expect(min).toEqual([10, 10]);
    // Going back to B puts C on the list, not on top of it.
    at('22T10:30');
    await takeUp(b, 25);
    expect(await waits()).toBeNull();
    expect(await row(c.id)).toMatchObject({ plan_day: '2026-12-22', plan_time: null });
  });
  it('Undo: as if nothing had happened', async () => {
    const [a, b, c] = [await add('A', { plan_time: '10:00' }), await add('B'), await add('C')];
    await startFocus(a.id, 60);
    at('22T10:10');
    await takeUp(b, 25);
    const before = await waits();
    at('22T10:20');
    const undo = await takeUp(c, 25);
    await undo();
    expect(await running()).toMatchObject([{ task_id: b.id, started_at: new Date('2026-12-22T10:10:00+05:30').toISOString() }]);
    expect(await waits()).toEqual(before);
    expect(await row(a.id)).toMatchObject({ plan_time: '10:00', hold_line: null });
  });
  it('Undo of an older one, when something newer runs: that one stays, and only that one', async () => {
    const [a, b, c] = [await add('A'), await add('B'), await add('C')];
    await startFocus(a.id, 60);
    at('22T10:10');
    const undo = await takeUp(b, 25);
    at('22T10:20');
    await takeUp(c, 25);
    await undo();
    expect(await running()).toMatchObject([{ task_id: c.id }]);
    expect((await waits())?.taskId).toBe(b.id);
  });
  it('a clock that was over has five minutes left; one that is done waits for nobody', async () => {
    const [a, b] = [await add('A'), await add('B')];
    const id = await startFocus(a.id, 10);
    at('22T10:30');
    await takeUp(b, 25);
    expect((await waits())?.leftMin).toBe(5);
    expect((await db.focus_sessions.get(id))?.actual_min).toBe(30);
    await completeTask(a.id);
    expect(await waits()).toBeNull();
  });
  it('a pause by hand puts the one that waited on the list', async () => {
    const [a, b] = [await add('A'), await add('B')];
    await startFocus(a.id, 60);
    await takeUp(b, 25);
    await pauseFocus((await running())[0].id);
    expect((await waits())?.taskId).toBe(b.id);
    await finishFocus((await running())[0]?.id ?? '', false);
  });
});

describe('meetings', () => {
  const e: CalEvent = { id: 'e1', link: 'l1', calendar: 'c', calendar_name: 'Work', colour: null, title: 'Morning sync', starts_at: '2026-12-22T05:30:00Z', ends_at: '2026-12-22T06:00:00Z', all_day: false, place: null };
  it('I was there: 15 points once, taken back with the tick', async () => {
    expect((await meet(e)).pts).toBe(15);
    expect((await meet(e)).pts).toBe(0);
    expect(await factOf('2026-12-22', 'met:l1')).not.toBeNull();
    await unmeet(e);
    expect(await factOf('2026-12-22', 'met:l1')).toBeNull();
    expect(await pointsBalance()).toBe(0);
    await meet(e);
    expect(await pointsBalance()).toBe(15);
  });
  it('not for me, today or every time, with Undo', async () => {
    const back = await notForMe(e);
    expect(await factOf('2026-12-22', 'notme:l1')).toBe('1');
    await back();
    expect(await factOf('2026-12-22', 'notme:l1')).toBeNull();
    await notForMe(e, true);
    expect((await getSettings()).notMine).toEqual({ 'c|morning sync': 'Morning sync' });
    await forMeAgain('c|morning sync');
    expect((await getSettings()).notMine).toEqual({});
  });
  it('time to get there, each time it comes', async () => {
    await setTravel(e, 30);
    expect((await getSettings()).travel).toEqual({ 'c|morning sync': 30 });
    await setTravel(e, null);
    expect((await getSettings()).travel).toEqual({});
  });
});

describe('old ones go to Someday', () => {
  it('without a slip, once told, and back with one tap', async () => {
    const old = await add('Old', { plan_day: '2026-12-22', plan_time: '15:00' });
    const star = await add('Star', { quadrant: 1 });
    at('28T10:00');
    await tuckOld();
    await tuckOld();
    expect(await row(old.id)).toMatchObject({ quadrant: 4, plan_day: null, plan_time: null, status: 'open' });
    expect((await row(star.id)).quadrant).toBe(1);
    expect(await db.slips.count()).toBe(0);
    expect(await tuckedLately()).toEqual({ ids: [old.id], fresh: true });
    await tuckSeen();
    expect(await tuckedLately()).toEqual({ ids: [old.id], fresh: false });
    const undo = await bringBack();
    expect(await row(old.id)).toMatchObject({ quadrant: 3, plan_day: '2026-12-28' });
    await undo();
    expect(await row(old.id)).toMatchObject({ quadrant: 4, plan_day: null });
  });
});
