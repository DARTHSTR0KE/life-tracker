import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { ensureSeeded, getSettings, pointsBalance, setClock } from './base';
import { factOf } from './factsRepo';
import { askedToday, closeAsk, holdTask, noteAsk, setEnough } from './mentorRepo';
import { longerOf, noteTarget } from './noteActions';
import { addPlan } from './plansRepo';
import { addTask, planTask } from './tasksRepo';
import { noteTalk } from './triesRepo';
import { RULES } from '../rules/config';
import { readSaid } from '../rules/slipWeeks';
import { applyWidgetActions } from './widgetActions';

const D = '2026-12-17';
const at = (hm: string, day = D) => new Date(`${day}T${hm}:00+05:30`);
let current = at('16:10');
setClock(() => current);
let n = 0;
const say = (target: string, ts = current) => applyWidgetActions([{ id: `n${n++}`, type: 'note', target, day: D, ts: ts.getTime() }]);
const openClock = () => db.focus_sessions.filter((f) => f.actual_min === null && !f.deleted_at).first();
let id = '';

beforeEach(async () => {
  current = at('16:10');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  id = (await addTask({ title: 'Report', list: 'work', quadrant: 1, steps: [], estimate_min: null, due_date: null })).id;
  await planTask(id, D, '15:00');
});

describe('answers from a note go through the same way as in the app', () => {
  it('reads what was said', () => {
    expect(noteTarget('good:abc')).toEqual({ act: 'good', id: 'abc' });
    expect(noteTarget('over:cal:12@34')).toEqual({ act: 'over', id: 'cal:12@34' });
    expect(noteTarget('walk')).toEqual({ act: 'walk', id: '' });
    expect(noteTarget('drop:abc')).toBeNull();
  });
  it('"Not today" for the talk about the week: it is over, and what he said stays', async () => {
    await noteTalk(D, { reason: 'too_big' });
    await say(`notalk:${D}`);
    expect(readSaid(await factOf(D, 'talk'))).toEqual({ reason: 'too_big', over: true });
  });
  it('Good: the next round began when he said so, and the question is closed', async () => {
    await noteAsk('round', id, at('16:00'));
    await say(`good:${id}`, at('16:05'));
    expect(await openClock()).toMatchObject({ task_id: id, started_at: at('16:05').toISOString() });
    expect((await askedToday()).open).toBe(false);
  });
  it('+15 min: fifteen more on the same task, from when he said so', async () => {
    await noteAsk('round', id, at('16:00'));
    await say(`more:${id}`, at('16:05'));
    expect(await openClock()).toMatchObject({ task_id: id, started_at: at('16:05').toISOString(), planned_min: 15 });
    expect((await askedToday()).open).toBe(false);
  });
  it('I’m there: the meeting is ticked, with its points, once', async () => {
    const e = { id: '7@1', event_id: '7', calendar: '1', title: 'Design review', starts_at: at('16:15').toISOString(), ends_at: at('16:45').toISOString(), all_day: false, place: null, link: null };
    await db.calendar_events.put(e as never);
    await say('there:cal:7@1');
    await say('there:cal:7@1');
    expect(await pointsBalance()).toBe(RULES.meeting.pts);
  });
  it('the end of his own clock is not one of the six; a quiet hour is', async () => {
    await noteAsk('round', id, at('15:00'));
    expect((await askedToday()).n).toBe(0);
    await closeAsk();
    await noteAsk('quiet', null, at('16:00'));
    expect((await askedToday()).n).toBe(1);
  });
  it('Good, heard three hours later, starts nothing', async () => {
    await say(`good:${id}`, at('13:00'));
    expect(await openClock()).toBeUndefined();
  });
  it('Done earns what a tick in the app earns; a part of it goes on tomorrow', async () => {
    await setEnough(id, 'part');
    await say(`done:${id}`);
    expect(await db.tasks.get(id)).toMatchObject({ status: 'open', plan_day: '2026-12-18' });
    expect(await pointsBalance()).toBe(0);
    await say(`done:${id}`);
    expect((await db.tasks.get(id))!.status).toBe('done');
    expect(await pointsBalance()).toBeGreaterThan(0);
  });
  it('Move 1 hour, Tomorrow, Later', async () => {
    await say(`hour:${id}`);
    expect(await db.tasks.get(id)).toMatchObject({ plan_day: D, plan_time: '16:00' });
    await planTask(id, D, '23:30');
    await say(`hour:${id}`);
    expect(await db.tasks.get(id)).toMatchObject({ plan_day: '2026-12-18', plan_time: '00:30' });
    await holdTask(id, at('16:10'), 'page 12');
    await say(`later:${id}`);
    expect(await db.tasks.get(id)).toMatchObject({ hold_at: at('17:10').toISOString(), hold_line: 'page 12' });
    await say(`tomorrow:${id}`);
    expect(await db.tasks.get(id)).toMatchObject({ plan_day: '2026-12-18', plan_time: null });
  });
  it('a call: over, or 30 more minutes', async () => {
    await say('longer:cal:12@34', at('14:55'));
    expect(longerOf(await factOf(D, 'longer'))).toEqual({ id: 'cal:12@34', until: at('15:25').getTime() });
    await say('over:cal:12@34');
    await say('walk');
    expect((await getSettings()).passed).toEqual({ day: D, ids: ['cal:12@34', 'walk'] });
  });
  it('On my way, and the bag in the morning', async () => {
    const p = await addPlan({ title: 'Dinner', start_date: D, time: '17:00', leave_at: '16:35' });
    await say(`left:${p.id}`);
    expect((await db.plans.get(p.id))!.left_at).not.toBeNull();
    await say(`morning:${p.id}`);
    expect(await factOf(D, 'pack')).toBe(p.id);
  });
  it('a question the phone showed by itself counts once', async () => {
    await say('asked:quiet:');
    await say('asked:quiet:');
    expect(await askedToday()).toMatchObject({ n: 1, open: true, why: 'quiet' });
  });
  it('something deleted in between is simply gone', async () => {
    await db.tasks.delete(id);
    for (const act of ['good', 'done', 'later', 'hour', 'tomorrow', 'two']) await say(`${act}:${id}`);
    await say('left:nope');
    expect(await openClock()).toBeUndefined();
  });
});
