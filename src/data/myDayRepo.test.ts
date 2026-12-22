import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MY_DAY, MY_DAY_ROLLOVER } from '../rules/myDay';
import { completeTask, addTask } from './tasksRepo';
import { ensureSeeded, getInventory, getSettings, pointsBalance, setClock, today, updateSettings } from './base';
import { db, ME } from './db';
import { applyHealthSteps, settleDays, updateToday } from './habitsRepo';
import { computeStats } from './achievementsRepo';
import { changeDayStart, saveMyDay, setQuietAsleep } from './myDayRepo';
import { withDefaults } from './settings';

let current = new Date();
setClock(() => current);
const at = (s: string) => {
  current = new Date(`${s}:00+05:30`);
};
const days = async () => Object.fromEntries((await db.habit_days.orderBy('day').toArray()).map((d) => [d.day, d.status]));
const xp = async () => (await db.ledger.toArray()).reduce((n, r) => n + r.xp_delta, 0);
const full = { steps: 10_000, pushups_done: true, plank_done: true, pages_read: 10 };

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-20T20:00');
  await ensureSeeded();
  // Three good days with days that start at midnight.
  for (const d of ['2026-12-20', '2026-12-21', '2026-12-22']) {
    at(`${d}T00:20`);
    await settleDays();
    await updateToday(full);
  }
});

describe('changing when a day starts', () => {
  for (const time of ['00:30', '02:30', '10:00'])
    it(`at ${time} on a day already begun: nothing is lost, doubled or closed early`, async () => {
      at(`2026-12-23T${time}`);
      await settleDays();
      await updateToday({ pushups_done: true, plank_done: true, pages_read: 10 });
      const t = await addTask({ title: 'Call', list: 'personal', quadrant: 1, estimate_min: null, due_date: null, steps: [] });
      await completeTask(t.id);
      const before = { pts: await pointsBalance(), xp: await xp(), rows: await db.ledger.count(), days: await days(), streak: (await computeStats()).streak };
      expect(before.streak).toBe(4);

      await saveMyDay(MY_DAY, MY_DAY_ROLLOVER);
      await settleDays();
      expect(await today()).toBe('2026-12-23');
      // Ticking again changes nothing; nothing is awarded twice.
      await updateToday({ pushups_done: true, plank_done: true, pages_read: 10 });
      expect({ pts: await pointsBalance(), xp: await xp(), rows: await db.ledger.count(), days: await days(), streak: (await computeStats()).streak }).toEqual(before);
      // Undo still finds the award of this morning.
      await updateToday({ pushups_done: false });
      expect(await pointsBalance()).toBeLessThan(before.pts);
      await updateToday({ pushups_done: true });
      expect(await pointsBalance()).toBe(before.pts);

      // That night at 00:30 it is still the 23rd, and it closes at 03:00.
      at('2026-12-24T00:30');
      await settleDays();
      expect(await today()).toBe('2026-12-23');
      await updateToday({ steps: 10_000 });
      at('2026-12-24T03:00');
      await settleDays();
      expect(await days()).toEqual({ '2026-12-20': 'full', '2026-12-21': 'full', '2026-12-22': 'full', '2026-12-23': 'full', '2026-12-24': 'open' });
      expect((await computeStats()).streak).toBe(4);
    });

  it('back to midnight at 01:00, still in last night: the running day stays open until 03:00', async () => {
    at('2026-12-22T12:00');
    await saveMyDay(MY_DAY, MY_DAY_ROLLOVER);
    at('2026-12-23T01:00');
    expect(await today()).toBe('2026-12-22');
    await changeDayStart(0);
    await settleDays();
    expect(await today()).toBe('2026-12-22');
    expect((await days())['2026-12-22']).toBe('open');
    at('2026-12-23T03:00');
    expect(await today()).toBe('2026-12-23');
    at('2026-12-24T00:00');
    expect(await today()).toBe('2026-12-24');
  });

  it('steps stay after midnight and start again with the new day', async () => {
    await saveMyDay(MY_DAY, MY_DAY_ROLLOVER);
    at('2026-12-22T23:50');
    await applyHealthSteps(12_345, current);
    at('2026-12-23T00:10');
    // The reading after midnight is still of the 22nd (rules/health.ts stepsRange), never lower.
    await applyHealthSteps(0, current);
    expect((await db.habit_days.where('day').equals(await today()).first())?.steps).toBe(12_345);
    at('2026-12-23T03:05');
    await settleDays();
    expect((await db.habit_days.where('day').equals(await today()).first())?.steps).toBe(0);
  });

  it('a day another device closed too early opens again, with its freeze back', async () => {
    await saveMyDay(MY_DAY, MY_DAY_ROLLOVER);
    at('2026-12-23T00:30');
    const row = (await db.habit_days.where('day').equals('2026-12-22').first())!;
    await db.habit_days.update(row.id, { status: 'frozen' });
    await db.inventory.update(ME, { freezes_held: 0 });
    await settleDays();
    expect((await days())['2026-12-22']).toBe('open');
    expect((await getInventory()).freezes_held).toBe(1);
  });
});

describe('My day', () => {
  it('saves his hours for everything that reads them, and keeps the rest', async () => {
    await updateSettings({ nudgeStyle: 'persistent', focusMin: 40 });
    await saveMyDay(MY_DAY, MY_DAY_ROLLOVER);
    expect(await getSettings()).toMatchObject({ myDay: MY_DAY, rolloverMin: 180, quietHours: { start: '02:00', end: '09:00' }, workHours: { start: '11:00', end: '23:00' }, nudgeStyle: 'persistent', focusMin: 40 });
  });
  it('"Quiet while I sleep" off means no quiet hours; on brings his back', async () => {
    await saveMyDay(MY_DAY);
    await setQuietAsleep(false);
    expect((await getSettings()).quietHours).toEqual({ start: '00:00', end: '00:00' });
    await saveMyDay({ ...MY_DAY, sleep: '01:00' });
    expect((await getSettings()).quietHours).toEqual({ start: '00:00', end: '00:00' });
    await setQuietAsleep(true);
    expect((await getSettings()).quietHours).toEqual({ start: '01:00', end: '09:00' });
  });
  it('settings from before are read as they were', () => {
    const s = withDefaults({ quietHours: { start: '23:00', end: '06:00' }, rolloverMin: 240 });
    expect(s).toMatchObject({ myDay: null, rolloverPast: [], quietAsleep: true, rolloverMin: 240, quietHours: { start: '23:00', end: '06:00' } });
  });
});
