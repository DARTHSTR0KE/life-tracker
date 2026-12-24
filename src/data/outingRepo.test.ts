import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { PARTNER } from '../rules/planKinds';
import { ensureSeeded, getSettings } from './base';
import { db } from './db';
import { deleteOuting, saveOuting, saveStops, saveTravel, tickStop, type OutingDraft } from './outingRepo';

const draft = (p: Partial<OutingDraft>): OutingDraft => ({ what: 'dinner', title: 'Dinner', who: 'both', name: null, day: '2026-12-26', time: '20:00', endDay: null, endTime: null, place: null, film: null, apart: false, travel: null, leave: null, goingBy: null, weekly: false, tickets: null, stops: [], bag: null, calendar: null, reminders: null, ...p });
const stop = (id: string, time: string | null, title = id) => ({ id, time, title, place: null, link: null, pay: null }) as unknown as OutingDraft['stops'][number];

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

describe('saving a plan', () => {
  it('goes to plans, with who goes, and remembers that for the next one', async () => {
    const s = await saveOuting(draft({ who: 'friends', name: 'Vicky', travel: 40 }));
    expect(s.table).toBe('plan');
    expect(await db.plans.get(s.id)).toMatchObject({ title: 'Dinner', who: 'friends', with_name: 'Vicky', travel_min: 40, leave_at: '19:10' });
    expect((await getSettings()).whoFor.dinner).toBe('friends');
  });
  it('a day out and a movie night for both are special days', async () => {
    const a = await saveOuting(draft({ what: 'day_out', title: 'Day out', stops: [stop('b', '13:00'), stop('a', '11:00')] }));
    expect(a.table).toBe('day');
    expect((await db.special_days.get(a.id))!.plan.map((x) => x.id)).toEqual(['a', 'b']);
    const m = await saveOuting(draft({ what: 'movie_night', title: 'Movie night', film: 'Up', apart: true }));
    expect(await db.special_days.get(m.id)).toMatchObject({ kind: 'movie_night', film: 'Up', apart: true, who: 'both' });
  });
  it('someone else goes: it moves to the other table with its stops, and only once', async () => {
    const a = await saveOuting(draft({ what: 'day_out', title: 'Day out', stops: [stop('a', '11:00')] }));
    const b = await saveOuting(draft({ what: 'day_out', title: 'Day out', who: 'me', stops: [stop('a', '11:00')] }), a);
    expect(b.table).toBe('plan');
    expect((await db.special_days.get(a.id))!.deleted_at).toBeTruthy();
    expect(await db.plans.get(b.id)).toMatchObject({ kind: 'day_out', who: 'me', with_name: null });
    expect((await db.plans.get(b.id))!.stops).toHaveLength(1);
  });
  it('with the partner is remembered without their name in the title', async () => {
    const s = await saveOuting(draft({}));
    expect(await db.plans.get(s.id)).toMatchObject({ title: 'Dinner', with_name: PARTNER });
  });
});

describe('stops and the way there', () => {
  it('are kept in order, tick, and move the time to leave', async () => {
    const s = await saveOuting(draft({ what: 'friends', title: 'Friends', who: 'friends', time: null }));
    await saveStops(s, [stop('late', '18:00'), stop('early', '16:00')]);
    await saveTravel(s, 30);
    const p = (await db.plans.get(s.id))!;
    expect(p.stops!.map((x) => x.id)).toEqual(['early', 'late']);
    expect(p.leave_at).toBe('15:20');
    await tickStop({ ...s, stops: p.stops! }, 'early');
    expect((await db.plans.get(s.id))!.stops!.map((x) => !!x.done)).toEqual([true, false]);
  });
});

it('deleting gives an undo, in both tables', async () => {
  for (const d of [draft({}), draft({ what: 'day_out', title: 'Day out' })]) {
    const s = await saveOuting(d);
    const row = async () => (s.table === 'plan' ? await db.plans.get(s.id) : await db.special_days.get(s.id))!;
    const undo = await deleteOuting(s);
    expect((await row()).deleted_at).toBeTruthy();
    await undo();
    expect((await row()).deleted_at).toBeNull();
  }
});
