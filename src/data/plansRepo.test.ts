import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { ensureSeeded } from './base';
import { db } from './db';
import { addPlan, addToBag, deletePlan, dropFromBag, onMyWay, restorePlan, startBag, tickBag, updatePlan } from './plansRepo';

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});
const goa = { title: ' Goa ', start_date: '2027-02-05', time: '14:35', end_date: '2027-02-08', kind: 'trip' as const, going_by: 'flight' as const };

describe('plans', () => {
  it('needs only what and when', async () => {
    const p = await addPlan({ title: 'Goa', start_date: '2027-02-05' });
    expect(await db.plans.get(p.id)).toMatchObject({ title: 'Goa', time: null, end_date: null, kind: null, bag: null, repeat_weekly: false, _dirty: 1 });
  });
  it('drops an end before the start, a way of travelling without a trip, and an end time without a start', async () => {
    expect(await addPlan({ ...goa, end_date: '2027-02-04' })).toMatchObject({ title: 'Goa', end_date: null });
    expect((await addPlan({ ...goa, kind: 'show' })).going_by).toBeNull();
    expect((await addPlan({ title: 'Dinner', start_date: '2027-02-05', end_time: '22:00' })).end_time).toBeNull();
  });
  it('"On my way" lasts until the day or time is changed', async () => {
    const p = await addPlan(goa);
    await onMyWay(p.id);
    await updatePlan(p.id, { title: 'Goa!' });
    expect((await db.plans.get(p.id))!.left_at).toBeTruthy();
    await updatePlan(p.id, { time: '16:00' });
    expect(await db.plans.get(p.id)).toMatchObject({ time: '16:00', left_at: null, end_date: '2027-02-08', going_by: 'flight' });
  });
  it('the bag list ticks, and earns nothing', async () => {
    const p = await addPlan(goa);
    await startBag(p.id);
    await Promise.all([addToBag(p.id, ' Tickets '), addToBag(p.id, 'Charger'), addToBag(p.id, '  ')]);
    const bag = (await db.plans.get(p.id))!.bag!;
    expect(bag.map((b) => b.title).sort()).toEqual(['Charger', 'Tickets']);
    await tickBag(p.id, bag[0].id);
    await dropFromBag(p.id, bag[1].id);
    expect((await db.plans.get(p.id))!.bag).toEqual([{ ...bag[0], done: true }]);
    expect(await db.ledger.count()).toBe(0);
    expect((await db.plans.get(p.id))!._dirty).toBe(1);
  });
  it('deleting can be undone', async () => {
    const p = await addPlan(goa);
    await deletePlan(p.id);
    expect((await db.plans.get(p.id))!.deleted_at).toBeTruthy();
    await restorePlan(p.id);
    expect((await db.plans.get(p.id))!.deleted_at).toBeNull();
  });
});
