import 'fake-indexeddb/auto';
import { readChapter } from './seriesRepo';
import { beforeEach, describe, expect, it } from 'vitest';
import { applyHealthSteps, settleDays, updateHabits, updateToday } from './habitsRepo';
import { exportData, importData, parseBackup } from './backup';
import { ensureSeeded, getSettings, newRow, pointsBalance, SEED_TS, setClock, updateSettings } from './base';
import { db, LifeDb, ME } from './db';
import { noteWorld } from './factsRepo';
import { seedDemo } from './demo';
import { endClocks, finishRestart, freshHere } from './freshRepo';
import { addPartnerNote } from './partnerRepo';
import { addPlan } from './plansRepo';
import { findSecret } from './secretsRepo';
import { claimReward } from './shopRepo';
import { addSpecialDay, seedSpecialDays } from './specialDaysRepo';
import { SyncEngine } from './sync/engine';
import { FakeRemote } from './sync/fakeRemote';
import type { FreshAlso } from './sync/fresh';
import { ids } from './sync/ids';
import { SYNCED_TABLES } from './sync/tables';
import { addNote, addTask, completeTask, finishFocus, placeTask, startFocus } from './tasksRepo';
import { applyWidgetActions } from './widgetActions';

// Only pretend data and the fake server. The real rules of the server: supabase/tests.
const USER = '11111111-1111-4111-8111-111111111111';
let current = new Date();
setClock(() => current);
const at = (s: string) => (current = new Date(`${s}:00+05:30`));
let remote: FakeRemote;
let laptop: LifeDb;
let n = 0;
const phone = () => new SyncEngine(db, remote, USER);
const lap = () => new SyncEngine(laptop, remote, USER);
/** What the app does with the button: clear online, then here, then what every install starts with. */
const startFresh = async (also: FreshAlso[] = []) => {
  await phone().startFresh(also);
  await finishRestart();
  await phone().syncNow();
};
const counts = async (d: LifeDb) => Object.fromEntries((await Promise.all(SYNCED_TABLES.map(async (t) => [t, await d.table(t).filter((r) => !r.deleted_at).count()] as const))).filter(([, c]) => c));
const online = () => Object.fromEntries(SYNCED_TABLES.map((t) => [t, remote.rows(t).filter((r) => !r.deleted_at).length] as const).filter(([, c]) => c));
const points = async (d: LifeDb) => (await d.ledger.toArray()).reduce((s, r) => s + r.pts_delta, 0);
const plain = async (d: LifeDb) => JSON.stringify(await Promise.all(SYNCED_TABLES.map(async (t) => (await d.table(t).toArray()).map((r) => `${t} ${r.id} ${r.title ?? r.text ?? r.code ?? r.day ?? ''}`).sort())));

/** A life with something in every table. */
async function live() {
  at('2026-12-18T10:00');
  await ensureSeeded();
  await seedDemo();
  await seedSpecialDays();
  await updateSettings({ theme: 'skyline', targets: { steps: 8000, pages: 12 } });
  for (const d of ['2026-12-18', '2026-12-19', '2026-12-20']) {
    at(`${d}T18:00`);
    await settleDays();
    await updateToday({ pushups_done: true, plank_done: true, steps: 9000, pages_read: 12 });
  }
  const task = await addTask({ title: 'Old task', list: 'work', quadrant: 1, estimate_min: 25, due_date: null, steps: ['One'] });
  await completeTask(task.id);
  await addTask({ title: 'Old open', list: 'personal', quadrant: 3, estimate_min: 5, due_date: null, steps: [] });
  await finishFocus(await startFocus(task.id, 25), true);
  await db.ledger.add({ id: crypto.randomUUID(), user_id: null, created_at: current.toISOString(), updated_at: current.toISOString(), deleted_at: null, ts: current.toISOString(), kind: 'grant', xp_delta: 0, pts_delta: 5000, ref_type: 'test', ref_id: 'x', day: '2026-12-20', note: null });
  await claimReward(ids.reward('Good food order'));
  await readChapter((await db.series.filter((s) => s.title === 'The Last Ferryman').first())!.id);
  await addNote('An old note');
  await addPartnerNote('gifts', 'Polaroid camera');
  await addPlan({ title: 'Goa trip', start_date: '2027-01-02', end_date: null, time: null, place: 'Goa' });
  await findSecret('painted_egg');
  await noteWorld('skyline');
  await placeTask((await db.tasks.filter((t) => t.title === 'Old open').first())!.id, 'tomorrow').then((undo) => undo());
  await db.slips.toCollection().modify({ deleted_at: null });
  await db.tries.add({ ...newRow(), idea: 'Two minutes', reason: 'no_start', own_words: null, started_on: '2026-12-20', ends_on: '2027-01-03', verdict: null, before: null, after: null });
}

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  remote = new FakeRemote();
  laptop = new LifeDb(`fresh-laptop-${++n}`);
  await live();
  await phone().syncNow();
  await lap().syncNow();
  at('2026-12-22T13:30');
  remote.clock = () => current;
});

const KEPT = { profiles: 1, inventory: 1 };
describe('what goes and what stays', () => {
  it('everything he did goes, here, online and on the laptop; the rest stays', async () => {
    const before = await counts(db);
    for (const t of SYNCED_TABLES.filter((x) => x !== 'game_sessions')) expect(before[t], t).toBeGreaterThan(0);
    await startFresh();
    await lap().syncNow();
    const want = { ...KEPT, books: before.books, games: before.games, series: before.series, rewards: before.rewards, partner_notes: before.partner_notes, special_days: before.special_days };
    expect(await counts(db)).toEqual(want);
    expect(online()).toEqual(want);
    expect(await counts(laptop)).toEqual(want);
    expect(await pointsBalance()).toBe(0);
    expect(await getSettings()).toMatchObject({ theme: 'skyline', targets: { steps: 8000, pages: 12 } });
    for (const b of [...(await db.books.toArray()), ...(await laptop.books.toArray())]) expect(b).toMatchObject({ status: 'want', current_page: 0, started_at: null, finished_at: null });
    for (const g of await db.games.toArray()) expect(g).toMatchObject({ status: 'backlog', hours_logged: 0, finished_at: null });
    // Where he is in a series stays: he would never find it again.
    for (const d of [db, laptop]) expect((await d.series.toArray()).map((s) => [s.title, s.chapter]).sort()).toEqual([['Captain Monsoon', 12], ['Kite School', 86], ['The Last Ferryman', 214]]);
    expect(await db.inventory.get(ME)).toMatchObject({ freezes_held: 0, double_xp_until: null });
    // Settling the days again makes no missed days out of the past.
    await settleDays();
    expect((await db.habit_days.toArray()).map((d) => [d.day, d.status])).toEqual([['2026-12-22', 'open']]);
  });
  it('a film, a book or a game that runs in his settings ends with it, and nothing is written when none does', async () => {
    await endClocks();
    const before = (await db.profiles.get(ME))!.updated_at;
    await endClocks();
    expect((await db.profiles.get(ME))!.updated_at).toBe(before);
    const at0 = current.toISOString();
    await updateSettings({ outing: { k: 'walk', run: 'w', id: null, title: 'Walk', started_at: at0, min: null }, reading: { book: 'b', started_at: at0, min: null, run: 'r' }, playLimit: { session: 's', at: at0 } });
    await endClocks();
    expect(await getSettings()).toMatchObject({ outing: null, reading: null, playLimit: null, passed: null, targets: { steps: 8000, pages: 12 } });
  });
  it('each of the others can go too', async () => {
    const before = await counts(db);
    await startFresh(['settings']);
    expect(await getSettings()).toMatchObject({ theme: 'skyline', targets: { steps: 10000, pages: 10 }, myDay: null });
    expect(await counts(db)).toMatchObject({ books: before.books, special_days: before.special_days });
    at('2026-12-22T13:31');
    await startFresh(['special', 'notes', 'shelf', 'treats']);
    // The two treats every install starts with are there again.
    expect(await counts(db)).toEqual({ ...KEPT, rewards: 2 });
    await lap().syncNow();
    expect(await counts(laptop)).toEqual({ ...KEPT, rewards: 2 });
    // Special days that came with the app don't come back either.
    await seedSpecialDays();
    expect(await db.special_days.count()).toBe(0);
  });
  it('what he wants before the year starts: hours and pages stay, the notes go, the special days stay', async () => {
    const before = await counts(db);
    await db.games.toCollection().modify({ hours_logged: 41.5, status: 'playing' });
    await phone().syncNow();
    const shelf = async (d: LifeDb) => [(await d.books.orderBy('id').toArray()).map((b) => [b.status, b.current_page, b.started_at]), (await d.games.orderBy('id').toArray()).map((g) => [g.status, g.hours_logged])];
    const was = await shelf(db);
    // The laptop was off, with an older page and a fact it had not sent.
    await laptop.books.toCollection().modify({ current_page: 1, updated_at: '2026-12-22T20:00:00.000Z', _dirty: 1 });
    await laptop.day_facts.add({ ...newRow(), created_at: '2026-12-21T05:00:00.000Z', updated_at: '2026-12-21T05:00:00.000Z', id: ids.dayFact('2026-12-21', 'heart'), day: '2026-12-21', kind: 'heart', value: '1' });
    await startFresh(['notes', 'progress']);
    await lap().syncNow();
    await phone().syncNow();
    const want = { ...KEPT, books: before.books, games: before.games, series: before.series, rewards: before.rewards, special_days: before.special_days };
    for (const d of [db, laptop]) {
      expect(await counts(d)).toEqual(want);
      expect(await shelf(d)).toEqual(was);
      expect((await d.books.toArray()).every((b) => b.finished_at === null)).toBe(true);
    }
    expect(online()).toEqual(want);
  });
  it('an older app that sends "special" clears only the special days', async () => {
    const before = await counts(db);
    await startFresh(['special']);
    expect(await counts(db)).toMatchObject({ partner_notes: before.partner_notes });
    expect(await db.special_days.count()).toBe(0);
  });
  it('all or nothing: without a connection nothing is cleared', async () => {
    const before = await plain(db);
    const there = online();
    remote.online = false;
    await expect(phone().startFresh([])).rejects.toThrow();
    expect(await plain(db)).toBe(before);
    remote.online = true;
    expect(online()).toEqual(there);
  });
  it('signed out: this device only', async () => {
    const before = online();
    await freshHere([]);
    await finishRestart();
    expect(await counts(db)).toMatchObject({ profiles: 1, inventory: 1 });
    expect(await db.tasks.count() + (await db.ledger.count()) + (await db.plans.count()) + (await db.habit_days.count())).toBe(0);
    for (const b of await db.books.toArray()) expect(b).toMatchObject({ status: 'want', current_page: 0 });
    expect(online()).toEqual(before);
  });
});

describe('nothing old comes back', () => {
  /** The laptop was off with things it had not sent yet. */
  async function laptopOffline() {
    const old = { user_id: null, created_at: '2026-12-21T05:00:00.000Z', updated_at: '2026-12-21T05:00:00.000Z', deleted_at: null };
    const t = (await laptop.tasks.toArray())[0];
    await laptop.tasks.add({ ...t, ...old, id: crypto.randomUUID(), title: 'Offline old' });
    await laptop.ledger.add({ ...(await laptop.ledger.toArray())[0], ...old, id: crypto.randomUUID(), ref_id: 'offline' });
    await laptop.habit_days.add({ ...old, id: ids.habitDay('2026-12-22'), day: '2026-12-22', steps: 0, steps_source: 'manual', steps_synced_at: null, pushups_done: true, plank_done: false, pages_read: 0, status: 'open' });
    await laptop.books.toCollection().modify({ current_page: 200, status: 'reading', updated_at: '2026-12-22T20:00:00.000Z' });
  }
  it('from a laptop that was off, not even what it changes afterwards without knowing', async () => {
    await laptopOffline();
    await startFresh();
    // Still offline, later: ticks an old task and today's plank, and adds something new.
    at('2026-12-22T15:00');
    const t = (await laptop.tasks.filter((x) => x.title === 'Offline old').first())!;
    await laptop.tasks.update(t.id, { status: 'done', updated_at: current.toISOString() });
    await laptop.habit_days.update(ids.habitDay('2026-12-22'), { plank_done: true, updated_at: current.toISOString() });
    await laptop.tasks.add({ ...t, id: crypto.randomUUID(), title: 'New on the laptop', status: 'open', created_at: current.toISOString(), updated_at: current.toISOString() });
    at('2026-12-22T16:00');
    await lap().syncNow();
    await phone().syncNow();
    for (const d of [db, laptop]) {
      expect((await d.tasks.toArray()).map((x) => x.title)).toEqual(['New on the laptop']);
      expect(await points(d)).toBe(0);
      expect((await d.books.toArray()).every((b) => b.current_page === 0)).toBe(true);
      // Today's plank was ticked after the fresh start, the push-ups before it.
      expect(await d.habit_days.toArray()).toMatchObject([{ day: '2026-12-22', plank_done: true, pushups_done: false }]);
    }
    expect(remote.rows('tasks').map((r) => r.title)).toEqual(['New on the laptop']);
  });
  it('from an app that does not know about it: refused, without an error', async () => {
    await laptopOffline();
    const rows = (await laptop.tasks.toArray()).map(({ _dirty: _, ...r }) => ({ ...r, user_id: USER }));
    const ledger = (await laptop.ledger.toArray()).map(({ _dirty: _, ...r }) => ({ ...r, user_id: USER }));
    await startFresh();
    await remote.push('tasks', [...rows, { ...rows[0], id: crypto.randomUUID(), title: 'New from the old app', created_at: '2026-12-22T09:00:00.000Z' }]);
    await remote.push('ledger', ledger);
    expect(remote.rows('tasks').map((r) => r.title)).toEqual(['New from the old app']);
    expect(remote.rows('ledger')).toEqual([]);
  });
  it('from an old copy of the whole phone (Android restores one on a new install)', async () => {
    const before = await Promise.all([...SYNCED_TABLES, 'meta' as const].map(async (t) => [t, await db.table(t).toArray()] as const));
    await startFresh();
    const want = await counts(db);
    await Promise.all(db.tables.map((t) => t.clear()));
    for (const [t, rows] of before) await db.table(t).bulkPut(rows);
    await phone().syncNow();
    expect(await counts(db)).toEqual(want);
    expect(online()).toEqual(want);
  });
  it('from a new install and what it sets up by itself', async () => {
    await startFresh(['special', 'treats']);
    const want = await counts(db);
    const tablet = new LifeDb(`fresh-tablet-${n}`);
    const seed = { user_id: null, created_at: SEED_TS, updated_at: SEED_TS, deleted_at: null };
    await tablet.profiles.add({ ...seed, id: ME, settings: { theme: 'vice' } });
    await tablet.special_days.add({ ...(await laptop.special_days.toArray())[0], ...seed });
    await new SyncEngine(tablet, remote, USER).syncNow();
    expect(await counts(tablet)).toEqual(want);
    expect(online()).toEqual(want);
  });
  it('from the queue of the widgets', async () => {
    await startFresh();
    const ts = current.getTime();
    const tick = (id: string, when: number, target: string) => ({ id, type: 'habit_done', target, day: '2026-12-22', ts: when });
    const { handled } = await applyWidgetActions([tick('a', ts - 60_000, 'pushups'), tick('b', ts + 60_000, 'plank')]);
    expect(handled).toEqual(['a', 'b']);
    expect((await db.habit_days.toArray())[0]).toMatchObject({ pushups_done: false, plank_done: true });
  });
  it('a device whose clock runs behind still sends its new things', async () => {
    await startFresh();
    at('2026-12-22T13:20');
    await addTask({ title: 'Clock is slow', list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [] });
    await updateToday({ pushups_done: true });
    await phone().syncNow();
    expect(remote.rows('tasks').map((r) => r.title)).toEqual(['Clock is slow']);
    expect(remote.rows('habit_days')).toMatchObject([{ pushups_done: true }]);
    await lap().syncNow();
    expect(await points(laptop)).toBe(await points(db));
    expect(await pointsBalance()).toBeGreaterThan(0);
  });
});

describe('steps', () => {
  it('start again from the number of today; the past gives nothing', async () => {
    at('2026-12-23T00:30');
    await updateSettings({ myDay: { wake: '09:00', sleep: '02:00', work: { start: '10:00', end: '19:00' }, workDays: [1, 2, 3, 4, 5], weekend: 'out' } });
    await startFresh();
    // Yesterday is still open at 00:30, but it was before the fresh start.
    await applyHealthSteps(12000, current, '2026-12-22');
    await updateHabits({ pushups_done: true }, { day: '2026-12-22' });
    expect(await pointsBalance()).toBe(0);
    expect((await db.habit_days.toArray()).filter((d) => d.day < '2026-12-23')).toEqual([]);
    await applyHealthSteps(8200, current);
    expect((await db.habit_days.toArray()).map((d) => [d.day, d.steps])).toEqual([['2026-12-23', 8200]]);
    expect(await pointsBalance()).toBeGreaterThan(0);
  });
});

describe('the file is the way back', () => {
  it('brings everything back, once, on all devices', async () => {
    const days = (await db.habit_days.orderBy('day').toArray()).map((d) => [d.day, d.status, d.steps]);
    const before = { rows: await counts(db), pts: await pointsBalance(), settings: await getSettings(), books: (await db.books.orderBy('id').toArray()).map((b) => [b.status, b.current_page]) };
    const file = JSON.stringify(await exportData());
    await startFresh(['settings', 'special', 'notes', 'shelf', 'treats']);
    at('2026-12-22T14:00');
    await addTask({ title: 'After', list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [] });
    await importData(parseBackup(file));
    await importData(parseBackup(file));
    await phone().syncNow();
    await lap().syncNow();
    for (const d of [db, laptop]) {
      expect(await counts(d)).toEqual({ ...before.rows, tasks: before.rows.tasks + 1 });
      expect(await points(d)).toBe(before.pts);
      expect((await d.books.orderBy('id').toArray()).map((b) => [b.status, b.current_page])).toEqual(before.books);
    }
    expect(online()).toEqual({ ...before.rows, tasks: before.rows.tasks + 1 });
    expect((await getSettings()).targets).toEqual(before.settings.targets);
    expect((await db.habit_days.orderBy('day').toArray()).map((d) => [d.day, d.status, d.steps])).toEqual(days);
  });
  it('books he kept get their page back, unless he read on since', async () => {
    const file = parseBackup(JSON.stringify(await exportData()));
    const was = (await db.books.toArray()).find((b) => b.current_page > 0)!;
    await startFresh();
    await importData(file);
    expect((await db.books.get(was.id))!.current_page).toBe(was.current_page);
    at('2026-12-22T17:00');
    await startFresh();
    at('2026-12-22T18:00');
    await db.books.update(was.id, { current_page: 7, status: 'reading', updated_at: current.toISOString() });
    await importData(file);
    expect((await db.books.get(was.id))!.current_page).toBe(7);
  });
  it('a task from Monday is still from Monday', async () => {
    const file = parseBackup(JSON.stringify(await exportData()));
    await startFresh();
    await importData(file);
    await phone().syncNow();
    expect((await db.tasks.toArray()).find((t) => t.title === 'Old open')).toMatchObject({ plan_day: '2026-12-20' });
  });
});

it('a day is kept apart from special days added after', async () => {
  await startFresh(['special']);
  await addSpecialDay({ kind: 'birthday', title: 'New birthday', date: '2026-12-30' });
  await phone().syncNow();
  await lap().syncNow();
  expect((await laptop.special_days.toArray()).map((d) => d.title)).toEqual(['New birthday']);
});
