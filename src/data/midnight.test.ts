// The date changes at midnight; habits can count for yesterday until he sleeps (docs/RULES.md "The day").
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { lastNight, MY_DAY } from '../rules/myDay';
import { computeStats } from './achievementsRepo';
import { ensureSeeded, getInventory, getSettings, now, pointsBalance, setClock, today, updateSettings } from './base';
import { addBook, currentBook, readPages, restorePages } from './booksRepo';
import { db, ME, type HabitDay } from './db';
import { applyHealthSteps, settleDays, updateHabits, updateToday } from './habitsRepo';
import { saveMyDay } from './myDayRepo';
import { kept } from './reads';
import { SyncEngine } from './sync/engine';
import { FakeRemote } from './sync/fakeRemote';
import { markRemote } from './sync/track';
import { addTask } from './tasksRepo';
import { applyWidgetActions } from './widgetActions';

let current = new Date();
setClock(() => current);
const at = (s: string) => {
  current = new Date(`${s}:00+05:30`);
};
const Y = '2026-12-23';
const T = '2026-12-24';
const row = async (day: string) => (await db.habit_days.where('day').equals(day).first()) as HabitDay;
const pointsOf = async (day: string) => (await db.ledger.where('day').equals(day).toArray()).reduce((n, r) => n + r.pts_delta, 0);
const xpOf = async (day: string) => (await db.ledger.where('day').equals(day).toArray()).reduce((n, r) => n + r.xp_delta, 0);
const streak = async (day: string) => kept('streak', [day, 8000, 10, '', lastNight(current, 0, (await getSettings()).myDay) ?? '']).run();
const three = { steps: 9000, pushups_done: true, plank_done: true };

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-21T10:00');
  await ensureSeeded();
  await updateSettings({ targets: { steps: 8000, pages: 10 } });
  await saveMyDay(MY_DAY);
  for (const d of ['2026-12-21', '2026-12-22']) {
    at(`${d}T12:00`);
    await settleDays();
    await updateToday(three);
  }
  // On the 23rd: two of four, so the streak hangs on this night.
  at(`${Y}T12:00`);
  await settleDays();
  await updateToday({ steps: 9000, plank_done: true });
});

describe('the date', () => {
  it('a task added at 00:43 is saved for the date on the phone', async () => {
    at(`${T}T00:43`);
    expect(await today()).toBe(T);
    const t = await addTask({ title: 'Call', list: 'personal', quadrant: 1, estimate_min: null, due_date: null, steps: [], plan_day: await today(), plan_time: '00:50' });
    expect(await db.tasks.get(t.id)).toMatchObject({ plan_day: T, plan_time: '00:50' });
  });
  it('a tick after midnight counts for the new date unless he says yesterday', async () => {
    at(`${T}T00:30`);
    await updateToday({ pushups_done: true });
    expect((await row(T)).pushups_done).toBe(true);
    expect((await row(Y)).pushups_done).toBe(false);
  });
});

describe('Count for yesterday', () => {
  it('gives exactly what a tick before midnight gives, and undo takes exactly that back', async () => {
    at(`${Y}T23:58`);
    const before = { pts: await pointsOf(Y), xp: await xpOf(Y) };
    await updateToday({ pushups_done: true });
    const inTime = { pts: await pointsOf(Y), xp: await xpOf(Y), streak: (await computeStats()).streak };
    await updateToday({ pushups_done: false });

    at(`${T}T00:30`);
    await settleDays();
    const out = await updateHabits({ pushups_done: true }, { day: Y });
    expect(out.pts).toBe(inTime.pts - before.pts);
    expect({ pts: await pointsOf(Y), xp: await xpOf(Y), streak: (await computeStats()).streak }).toEqual(inTime);
    expect(await pointsOf(T)).toBe(0);
    expect((await row(T)).pushups_done).toBe(false);
    await updateHabits({ pushups_done: false }, { day: Y });
    expect({ pts: await pointsOf(Y), xp: await xpOf(Y) }).toEqual(before);
    await updateHabits({ pushups_done: true }, { day: Y });
    at(`${T}T02:00`);
    await settleDays();
    expect((await row(Y)).status).toBe('done');
    expect((await computeStats()).streak).toBe(3);
  });
  it('a double XP hour bought after midnight is not for yesterday', async () => {
    at(`${T}T00:30`);
    const xp = await xpOf(Y);
    await db.inventory.update(ME, { double_xp_until: new Date(current.getTime() + 3_600_000).toISOString() });
    await updateHabits({ pushups_done: true }, { day: Y });
    const single = (await xpOf(Y)) - xp;
    await updateHabits({ pushups_done: true }, { day: T });
    expect(await xpOf(T)).toBe(single * 2);
  });
  it('pages move the bookmark and count for the day he says', async () => {
    const book = await addBook({ title: 'A book', pages_total: 300 });
    at(`${T}T00:30`);
    await readPages(book.id, 12, Y);
    expect((await row(Y)).pages_read).toBe(12);
    expect((await row(T))?.pages_read ?? 0).toBe(0);
    expect((await currentBook())!.current_page).toBe(12);
    expect(await db.reading_logs.where('day').equals(Y).count()).toBe(1);
    await restorePages(book.id, 0, 0, Y);
    expect((await row(Y)).pages_read).toBe(0);
    expect((await currentBook())!.current_page).toBe(0);
  });
  it('is over when he sleeps, and never reaches further back or ahead', async () => {
    at(`${T}T02:10`);
    await settleDays();
    const before = await pointsBalance();
    for (const day of [Y, '2026-12-22', '2026-12-25']) await updateHabits({ pushups_done: true }, { day });
    expect(await pointsBalance()).toBe(before);
    expect((await row(Y)).pushups_done).toBe(false);
  });
  it('a tap on a screen that was a few seconds behind midnight counts for the date it showed', async () => {
    await updateSettings({ myDay: null });
    at(`${T}T00:00`);
    await settleDays();
    expect((await row(Y)).status).toBe('missed');
    await updateHabits({ pushups_done: true }, { day: Y });
    expect((await row(Y)).status).toBe('done');
    // And taken back it is settled as it was.
    await updateHabits({ pushups_done: false }, { day: Y });
    expect((await row(Y)).status).toBe('missed');
  });
});

describe('settling', () => {
  it('every minute from 23:55 to 02:05: open until he sleeps, then settled once', async () => {
    await db.inventory.update(ME, { freezes_held: 1 });
    let changes = 0;
    let last = 'open';
    for (let m = -5; m <= 125; m++) {
      current = new Date(Date.parse(`${T}T00:00:00+05:30`) + m * 60_000);
      const out = await settleDays();
      const s = (await row(Y)).status;
      if (s !== last) changes++;
      last = s;
      expect(s).toBe(m < 120 ? 'open' : 'frozen');
      expect((await getInventory()).freezes_held).toBe(m < 120 ? 1 : 0);
      if (m < 120) expect(out.moment).toBeNull();
      // Nothing says that the streak is gone.
      expect((await streak(await today())).streak).toBe(2);
      expect((await streak(await today())).repairable).toBeNull();
    }
    expect(changes).toBe(1);
    expect(await db.habit_days.where('day').equals(Y).count()).toBe(1);
  });
  it('without My day it is midnight', async () => {
    await updateSettings({ myDay: null });
    at(`${T}T00:00`);
    await settleDays();
    expect((await row(Y)).status).toBe('missed');
  });
  it('the app was closed over midnight: all is settled the next morning, days in between too', async () => {
    at('2026-12-26T01:00');
    await settleDays();
    expect(await db.habit_days.orderBy('day').toArray().then((d) => d.map((x) => [x.day.slice(8), x.status]))).toEqual([['21', 'done'], ['22', 'done'], ['23', 'missed'], ['24', 'missed'], ['26', 'open']]);
    at('2026-12-26T02:00');
    await settleDays();
    expect((await row('2026-12-25')).status).toBe('missed');
  });
});

describe('steps go by the calendar date', () => {
  it('the last steps before midnight still reach yesterday until he sleeps', async () => {
    at(`${T}T00:20`);
    await applyHealthSteps(40, current, T);
    await applyHealthSteps(10_500, current, Y);
    expect([(await row(Y)).steps, (await row(T)).steps]).toEqual([10_500, 40]);
    at(`${T}T02:05`);
    await applyHealthSteps(12_000, current, Y);
    expect((await row(Y)).steps).toBe(10_500);
  });
});

describe('a tick in a widget', () => {
  const tick = (day: string, ts: string, target = 'pushups') => ({ id: `${day}${ts}${target}`, type: 'habit_done', target, day, ts: Date.parse(`${ts}:00+05:30`) });
  it('counts for the date the widget showed, also when the app opens much later', async () => {
    at(`${T}T09:30`);
    await settleDays();
    expect((await row(Y)).status).toBe('missed');
    await applyWidgetActions([tick(Y, `${Y}T23:50`), tick(T, `${T}T00:30`)]);
    expect((await row(Y)).status).toBe('done');
    expect((await row(T)).pushups_done).toBe(true);
    expect((await streak(T)).streak).toBe(3);
    // Read twice: once is enough.
    const pts = await pointsBalance();
    await applyWidgetActions([tick(Y, `${Y}T23:50`)]);
    expect(await pointsBalance()).toBe(pts);
  });
  it('but not one that was made after the day was over', async () => {
    at(`${T}T09:30`);
    await applyWidgetActions([tick(Y, `${T}T09:00`)]);
    expect((await row(Y)).pushups_done).toBe(false);
  });
});

describe('two devices', () => {
  const USER = '11111111-1111-4111-8111-111111111111';
  let remote: FakeRemote;
  type Shelf = Record<string, unknown[]>;
  const shelves: Record<string, Shelf> = {};
  let on = 'phone';
  /** The repositories work on one database: put this device away and take the other one out. */
  const use = async (device: string) => {
    const all: Shelf = {};
    for (const t of db.tables) all[t.name] = await t.toArray();
    shelves[on] = all;
    on = device;
    await db.transaction('rw', db.tables, async (tx) => {
      markRemote(tx);
      for (const t of db.tables) {
        await t.clear();
        await t.bulkPut(shelves[device]?.[t.name] ?? []);
      }
    });
  };
  const sync = () => new SyncEngine(db, remote, USER).syncNow();
  beforeEach(async () => {
    remote = new FakeRemote();
    on = 'phone';
    for (const k of Object.keys(shelves)) delete shelves[k];
    await sync();
    await use('laptop');
    await ensureSeeded();
    await sync();
    await sync();
  });
  const both = async (check: () => Promise<void>) => {
    // Three rounds, as the two hear about each other.
    for (let i = 0; i < 3; i++)
      for (const d of ['phone', 'laptop']) {
        await use(d);
        await sync();
        await settleDays();
        await sync();
      }
    for (const d of ['phone', 'laptop']) {
      await use(d);
      await check();
    }
  };

  it('ticking for yesterday on both, apart from each other: once', async () => {
    at(`${T}T00:30`);
    for (const d of ['phone', 'laptop']) {
      await use(d);
      await updateHabits({ pushups_done: true }, { day: Y });
    }
    const pts = await pointsBalance();
    at(`${T}T02:01`);
    await both(async () => {
      expect((await row(Y)).status).toBe('done');
      expect(await pointsBalance()).toBe(pts);
      expect((await computeStats()).streak).toBe(3);
    });
    expect(remote.rows('ledger').filter((r) => r.day === Y && r.kind === 'habit' && r.ref_id === 'pushups')).toHaveLength(1);
  });

  it('a phone that was off over midnight brings its ticks: the day turns good, and the freeze comes back once', async () => {
    await use('phone');
    await db.inventory.update(ME, { freezes_held: 1, updated_at: now().toISOString(), _dirty: 1 } as never);
    await sync();
    await use('laptop');
    await sync();
    expect((await getInventory()).freezes_held).toBe(1);
    // The phone has no signal, and he does his push-ups.
    await use('phone');
    at(`${Y}T23:30`);
    await updateToday({ pushups_done: true });
    // The laptop doesn't know. It settles the day with a freeze.
    await use('laptop');
    at(`${T}T02:00`);
    await settleDays();
    await sync();
    expect((await row(Y)).status).toBe('frozen');
    expect((await getInventory()).freezes_held).toBe(0);
    at(`${T}T09:30`);
    await both(async () => {
      expect((await row(Y)).status).toBe('done');
      expect((await getInventory()).freezes_held).toBe(1);
      expect((await computeStats()).streak).toBe(3);
    });
  });

  it('the version from before closes the day at midnight: he can still tick, and nothing goes back and forth', async () => {
    await use('phone');
    await db.inventory.update(ME, { freezes_held: 1, updated_at: now().toISOString(), _dirty: 1 } as never);
    await sync();
    await use('laptop');
    await sync();
    // What the old app does at 00:00.
    at(`${T}T00:00`);
    await db.habit_days.update((await row(Y)).id, { status: 'frozen', updated_at: now().toISOString() });
    await db.inventory.update(ME, { freezes_held: 0, updated_at: now().toISOString() });
    await sync();
    await use('phone');
    for (let m = 1; m < 30; m++) {
      at(`${T}T00:${String(m).padStart(2, '0')}`);
      await sync();
      await settleDays();
    }
    expect((await getInventory()).freezes_held).toBe(0);
    expect((await streak(T)).streak).toBe(2);
    await updateHabits({ pushups_done: true }, { day: Y });
    at(`${T}T02:01`);
    await both(async () => {
      expect((await row(Y)).status).toBe('done');
      expect((await getInventory()).freezes_held).toBe(1);
      expect((await computeStats()).streak).toBe(3);
    });
  });
});
