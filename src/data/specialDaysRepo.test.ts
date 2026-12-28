import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { ensureSeeded, getSettings, pointsBalance, setClock } from './base';
import { addTask } from './tasksRepo';
import {
  addSpecialDay,
  addStop,
  clearTheDay,
  endLive,
  
  setPlanFinal,
  startLive,
  updateSpecialDay,
} from './specialDaysRepo';

let current = new Date('2026-12-22T06:30:00Z');
setClock(() => current);

beforeEach(async () => {
  current = new Date('2026-12-22T06:30:00Z');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

describe('special days', () => {
  it('a new install has none', async () => expect(await db.special_days.count()).toBe(0));

  it('adds a date day with a starting plan, and a yearly birthday by month and day', async () => {
    const date = await addSpecialDay({ kind: 'date_day', title: 'Date day with {partner}', date: '2026-12-27' });
    expect(date).toMatchObject({ date: '2026-12-27', repeat_yearly: false, plan_final: false });
    expect(date.plan.map((s) => s.title)).toEqual(['Brunch', 'Movie', 'Walk and coffee', 'Dinner']);
    const bday = await addSpecialDay({ kind: 'birthday', title: "Asha's birthday", date: '2027-03-09' });
    expect(bday).toMatchObject({ date: null, month: 3, day: 9, repeat_yearly: true, group: 'friend' });
    const movie = await addSpecialDay({ kind: 'movie_night', title: 'Movie night', date: '2026-12-29' });
    expect(movie).toMatchObject({ time: '21:00', all_day: false });
  });

  it('edits, moving between one-off and yearly', async () => {
    const d = await addSpecialDay({ kind: 'other', title: ' Trip ', date: '2027-01-05' });
    await updateSpecialDay(d.id, { title: 'Goa trip ', repeat_yearly: true });
    expect(await db.special_days.get(d.id)).toMatchObject({ title: 'Goa trip', repeat_yearly: true, date: null, month: 1, day: 5 });
    await updateSpecialDay(d.id, { date: '2027-02-10', repeat_yearly: false });
    expect(await db.special_days.get(d.id)).toMatchObject({ repeat_yearly: false, date: '2027-02-10', month: null });
  });

  it('keeps the plan sorted and marks it final', async () => {
    const d = await addSpecialDay({ kind: 'date_day', title: 'Date day', date: '2026-12-27' });
    await addStop(d.id, { time: '09:30', title: 'Coffee', place: 'Kala Ghoda' });
    const first = (await db.special_days.get(d.id))!.plan[0];
    expect(first.title).toBe('Coffee');
    expect((await db.special_days.get(d.id))!.plan).toHaveLength(5);
    await setPlanFinal(d.id, true);
    expect((await db.special_days.get(d.id))!.plan_final).toBe(true);
  });

  it('clears the day: jobs move to the next day and back, with no points', async () => {
    const before = await pointsBalance();
    const a = await addTask({ title: 'Reply to vendor', list: 'work', quadrant: 1, estimate_min: 10, due_date: '2026-12-27', steps: [] });
    const b = await addTask({ title: 'Tidy drive', list: 'work', quadrant: 2, estimate_min: null, due_date: '2026-12-26', steps: [] });
    const p = await addTask({ title: 'Call Asha', list: 'work', quadrant: 1, estimate_min: 10, plan_day: '2026-12-27', plan_time: '11:00', due_date: '2026-12-28', steps: [] });
    const undo = await clearTheDay('2026-12-27');
    expect(await db.tasks.get(p.id)).toMatchObject({ plan_day: '2026-12-28', plan_time: '11:00', due_date: '2026-12-28' });
    expect((await db.tasks.get(a.id))!.due_date).toBe('2026-12-28');
    expect((await db.tasks.get(b.id))!.due_date).toBe('2026-12-26');
    await undo();
    expect(await db.tasks.get(p.id)).toMatchObject({ plan_day: '2026-12-27', plan_time: '11:00', due_date: '2026-12-28' });
    expect((await db.tasks.get(a.id))!.due_date).toBe('2026-12-27');
    expect(await pointsBalance()).toBe(before);
    expect(await db.ledger.count()).toBe(0);
  });

  it('starting a movie night records the time', async () => {
    const m = await addSpecialDay({ kind: 'movie_night', title: 'Movie night', date: '2026-12-22' });
    await startLive(m.id);
    expect((await db.special_days.get(m.id))!.started_at).toBe('2026-12-22T06:30:00.000Z');
  });

  it('a day ended by hand stays ended, until it is started again', async () => {
    const { id } = await addSpecialDay({ kind: 'date_day', title: 'Day out', date: '2026-12-22' });
    await startLive(id);
    await endLive(id);
    expect((await db.special_days.get(id))!.started_at).toBeNull();
    expect((await getSettings()).liveEnded).toEqual({ id, day: '2026-12-22' });
    await startLive(id);
    expect((await getSettings()).liveEnded).toBeNull();
  });
});
