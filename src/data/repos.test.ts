import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, ME } from './db';
import { ensureSeeded, getInventory, getSettings, pointsBalance, setClock } from './base';
import { applyHealthSteps, settleDays, updateToday } from './habitsRepo';
import { addTask, BoxFullError, completeTask, deleteTask, parkTask, pinNow, toggleStep, addStep, updateStep, reorderSteps, deleteStep } from './tasksRepo';
import { addBook, currentBook, finishBook, readPages, restorePages, setPage, startReading } from './booksRepo';
import { firstOpenStep } from '../rules/steps';
import { buyPowerUp, claimReward, NotEnoughPointsError } from './shopRepo';
import { checkAchievements } from './achievementsRepo';

// 10:00 IST on 17 Dec 2026
let current = new Date('2026-12-17T04:30:00Z');
setClock(() => current);
const at = (iso: string) => {
  current = new Date(iso);
};

async function xpBalance() {
  let xp = 0;
  await db.ledger.each((r) => {
    xp += r.xp_delta;
  });
  return xp;
}

beforeEach(async () => {
  at('2026-12-17T04:30:00Z');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

describe('steps from Health Connect', () => {
  it('a reading ticks the walk habit once and marks the source', async () => {
    const out = await applyHealthSteps(10_250, current);
    expect(out).toMatchObject({ xp: 50, pts: 50 });
    const row = (await db.habit_days.toArray())[0];
    expect(row).toMatchObject({ steps: 10_250, steps_source: 'health_connect', steps_synced_at: current.toISOString() });
    expect(await applyHealthSteps(10_400, current)).toMatchObject({ xp: 0, pts: 0 });
    expect(await pointsBalance()).toBe(50);
  });

  it('never lowers steps; a manual entry stays until the watch passes it', async () => {
    await updateToday({ steps: 8000 });
    await applyHealthSteps(6000, current);
    let row = (await db.habit_days.toArray())[0];
    expect(row).toMatchObject({ steps: 8000, steps_source: 'manual' });
    expect(row.steps_synced_at).toBe(current.toISOString());
    await applyHealthSteps(8500, current);
    row = (await db.habit_days.toArray())[0];
    expect(row).toMatchObject({ steps: 8500, steps_source: 'health_connect' });
  });
});

describe('habits through the ledger', () => {
  it('ticking gives points and XP; undo reverses with a new row', async () => {
    const out = await updateToday({ pushups_done: true });
    expect(out).toMatchObject({ xp: 30, pts: 30, moment: 'win' });
    await updateToday({ pushups_done: false });
    expect(await pointsBalance()).toBe(0);
    expect(await db.ledger.count()).toBe(2);
  });

  it('4 of 4 gives the full-day bonus', async () => {
    await updateToday({ steps: 10_000, pushups_done: true, plank_done: true });
    const out = await updateToday({ pages_read: 12 });
    expect(out.moment).toBe('full_day');
    expect(await pointsBalance()).toBe(50 + 30 + 30 + 30 + 4 + 50);
  });

  it('double-XP hour doubles XP only', async () => {
    await db.ledger.add({ id: 'seed', user_id: null, created_at: '', updated_at: '', deleted_at: null, ts: '', kind: 'seed', xp_delta: 0, pts_delta: 250, ref_type: 'x', ref_id: 'x', day: 'x', note: null });
    await buyPowerUp('doubleXp');
    await updateToday({ plank_done: true });
    expect(await xpBalance()).toBe(60);
    expect(await pointsBalance()).toBe(30);
  });
});

describe('day rollover', () => {
  it('settles yesterday, uses a freeze, and keeps the streak', async () => {
    await updateToday({ steps: 10_000, pushups_done: true, plank_done: true });
    await db.inventory.update(ME, { freezes_held: 1 });
    at('2026-12-18T04:30:00Z');
    await settleDays();
    at('2026-12-19T04:30:00Z');
    const out = await settleDays();
    expect(out.moment).toBe('miss');
    const days = await db.habit_days.orderBy('day').toArray();
    expect(days.map((d) => [d.day, d.status])).toEqual([
      ['2026-12-17', 'done'],
      ['2026-12-18', 'frozen'],
      ['2026-12-19', 'open'],
    ]);
    expect((await getInventory()).freezes_held).toBe(0);
  });

  it('fills days the app was not opened as missed', async () => {
    await updateToday({ pushups_done: true });
    at('2026-12-20T04:30:00Z');
    await settleDays();
    const statuses = (await db.habit_days.orderBy('day').toArray()).map((d) => d.status);
    expect(statuses).toEqual(['missed', 'missed', 'missed', 'open']);
  });

  it('03:59 still counts as the same day', async () => {
    at('2026-12-17T22:29:00Z'); // 03:59 IST on the 18th
    await settleDays();
    expect(await db.habit_days.count()).toBe(1);
  });

  it('a repair restores a streak broken yesterday', async () => {
    await updateToday({ steps: 10_000, pushups_done: true, plank_done: true });
    at('2026-12-19T04:30:00Z');
    await settleDays();
    await db.ledger.add({ id: 'seed', user_id: null, created_at: '', updated_at: '', deleted_at: null, ts: '', kind: 'seed', xp_delta: 0, pts_delta: 800, ref_type: 'x', ref_id: 'x', day: 'x', note: null });
    await buyPowerUp('repair');
    const y = await db.habit_days.where('day').equals('2026-12-18').first();
    expect(y?.status).toBe('repaired');
    expect(await pointsBalance()).toBe(110);
  });
});

describe('tasks', () => {
  const base = { list: 'work' as const, quadrant: 1 as const, estimate_min: 15, due_date: '2026-12-17', steps: [] };

  it('the 6th task in a box is refused', async () => {
    for (let i = 0; i < 5; i++) await addTask({ ...base, title: `t${i}` });
    await expect(addTask({ ...base, title: 'six' })).rejects.toBeInstanceOf(BoxFullError);
    await expect(addTask({ ...base, list: 'personal', title: 'other list' })).resolves.toBeTruthy();
  });

  it('completing gives box points and the clean desk bonus once', async () => {
    const a = await addTask({ ...base, title: 'a' });
    const b = await addTask({ ...base, quadrant: 3, title: 'b' });
    expect((await completeTask(a.id)).pts).toBe(40);
    expect((await completeTask(b.id)).pts).toBe(15 + 100);
    expect(await completeTask(b.id)).toMatchObject({ pts: 0 });
    expect(await pointsBalance()).toBe(155);
  });

  it('a step gives +5 XP and unticking reverses it', async () => {
    const t = await addTask({ ...base, title: 'x' });
    await addStep(t.id, 'first');
    const step = (await db.task_steps.toArray())[0];
    await toggleStep(step.id);
    expect(await xpBalance()).toBe(5);
    await toggleStep(step.id);
    expect(await xpBalance()).toBe(0);
  });
});

describe('break it up (steps typed by hand)', () => {
  const base = { list: 'work' as const, quadrant: 1 as const, estimate_min: 15, due_date: '2026-12-17' };
  const stepsOf = async (taskId: string) => (await db.task_steps.where('task_id').equals(taskId).sortBy('sort_order')).filter((x) => !x.deleted_at);

  it('saves steps with optional times from the New task sheet', async () => {
    const t = await addTask({ ...base, title: 'proposal', steps: [{ title: 'Open last month', est_min: 2 }, 'Write headings', '  '] });
    const steps = await stepsOf(t.id);
    expect(steps.map((x) => [x.title, x.est_min, x.sort_order])).toEqual([
      ['Open last month', 2, 0],
      ['Write headings', null, 1],
    ]);
  });

  it('edits, reorders and removes steps on an existing task', async () => {
    const t = await addTask({ ...base, title: 'x', steps: ['a', 'b'] });
    await addStep(t.id, 'c', 10);
    let steps = await stepsOf(t.id);
    await updateStep(steps[0].id, { title: 'a2', est_min: 5 });
    await reorderSteps(t.id, [steps[2].id, steps[0].id, steps[1].id]);
    await deleteStep(steps[1].id);
    steps = await stepsOf(t.id);
    expect(steps.map((x) => [x.title, x.est_min])).toEqual([
      ['c', 10],
      ['a2', 5],
    ]);
    await updateStep(steps[0].id, { title: '   ' });
    expect((await stepsOf(t.id)).map((x) => x.title)).toEqual(['a2']);
  });

  it('ticking the first open step reveals the next, +5 XP each through the ledger', async () => {
    const t = await addTask({ ...base, title: 'x', steps: ['one', 'two'] });
    let steps = await stepsOf(t.id);
    expect(firstOpenStep(steps)?.title).toBe('one');
    expect((await toggleStep(steps[0].id)).xp).toBe(5);
    steps = await stepsOf(t.id);
    expect(firstOpenStep(steps)?.title).toBe('two');
    await toggleStep(steps[1].id);
    expect(await xpBalance()).toBe(10);
    expect((await db.ledger.where('kind').equals('step').toArray()).every((r) => r.pts_delta === 0)).toBe(true);
  });
});

describe('books', () => {
  it('the first book becomes the current read, the next ones queue up', async () => {
    const a = await addBook({ title: 'A', author: 'X', pages_total: 300 });
    const b = await addBook({ title: 'B', pages_total: 200 });
    expect(a.status).toBe('reading');
    expect(b.status).toBe('want');
    await startReading(b.id);
    expect((await currentBook())?.id).toBe(b.id);
    expect((await db.books.get(a.id))?.status).toBe('want');
  });

  it('+1 / +5 / set page move the bookmark and count for the reading habit', async () => {
    const b = await addBook({ title: 'A', pages_total: 300 });
    await readPages(b.id, 5);
    await readPages(b.id, 1);
    const out = await setPage(b.id, 20);
    expect((await db.books.get(b.id))?.current_page).toBe(20);
    expect((await db.habit_days.where('day').equals('2026-12-17').first())?.pages_read).toBe(20);
    expect(out.moment).toBe('win'); // crossing 10 pages ticks the habit
    expect(await pointsBalance()).toBe(30 + 10 * 2); // habit + 10 extra pages
    await setPage(b.id, 5); // moving back keeps the pages read
    expect((await db.habit_days.where('day').equals('2026-12-17').first())?.pages_read).toBe(20);
    await restorePages(b.id, 0, 0); // undo
    expect(await pointsBalance()).toBe(0);
  });

  it('finishing gives +500 once and unlocks First chapter', async () => {
    const b = await addBook({ title: 'A', pages_total: 100 });
    const out = await finishBook(b.id);
    expect(out.unlocked).toContain('first_book');
    expect(out.pts).toBe(500 + 100);
    expect(await finishBook(b.id)).toMatchObject({ pts: 0 });
    expect((await db.books.get(b.id))?.current_page).toBe(100);
  });
});

describe('shop', () => {
  it('cannot spend more than the balance', async () => {
    await expect(buyPowerUp('freeze')).rejects.toBeInstanceOf(NotEnoughPointsError);
  });

  it('buys a freeze and claims a reward', async () => {
    await db.ledger.add({ id: 'seed', user_id: null, created_at: '', updated_at: '', deleted_at: null, ts: '', kind: 'seed', xp_delta: 0, pts_delta: 1000, ref_type: 'x', ref_id: 'x', day: 'x', note: null });
    await buyPowerUp('freeze');
    expect((await getInventory()).freezes_held).toBe(1);
    const food = (await db.rewards.toArray()).find((r) => r.cost === 600)!;
    await claimReward(food.id);
    expect(await pointsBalance()).toBe(100);
    expect(await db.redemptions.count()).toBe(1);
  });
});

describe('achievements', () => {
  it('a 7-day streak unlocks the first milestone once', async () => {
    for (let i = 10; i <= 16; i++) {
      await db.habit_days.add({ id: `d${i}`, user_id: null, created_at: '', updated_at: '', deleted_at: null, day: `2026-12-${i}`, steps: 0, steps_source: 'manual', steps_synced_at: null, pushups_done: true, plank_done: true, pages_read: 10, status: 'done' });
    }
    const first = await checkAchievements();
    expect(first.unlocked).toContain('streak_7');
    expect(first.pts).toBe(100);
    expect((await checkAchievements()).unlocked).toEqual([]);
  });
});

describe('testing aid', () => {
  it('sample history goes through the rules and leads to a 7-day streak', async () => {
    const { addSampleHistory } = await import('./habitsRepo');
    expect(await addSampleHistory()).toBe(true);
    expect(await pointsBalance()).toBe(6 * 190);
    const out = await updateToday({ steps: 10_000, pushups_done: true, plank_done: true });
    expect(out.unlocked).toContain('streak_7');
    expect(await addSampleHistory()).toBe(false);
  });
});

describe('pinned NOW', () => {
  const base = { list: 'work' as const, quadrant: 2 as const, estimate_min: null, due_date: null, steps: [] };

  it('pinning is stored in the synced profile settings and marked for push', async () => {
    const t = await addTask({ ...base, title: 'Trip' });
    await pinNow(t.id);
    const profile = await db.profiles.get(ME);
    expect(profile?.settings.nowPin).toMatchObject({ taskId: t.id });
    expect(profile?._dirty).toBe(1);
    expect((await getSettings()).nowPin?.taskId).toBe(t.id);
  });

  it('done, parked or deleted: the pin is dropped; another task keeps its pin', async () => {
    const a = await addTask({ ...base, title: 'a' });
    const b = await addTask({ ...base, title: 'b' });
    await pinNow(a.id);
    await completeTask(b.id);
    expect((await getSettings()).nowPin?.taskId).toBe(a.id);
    await completeTask(a.id);
    expect((await getSettings()).nowPin).toBeNull();

    const c = await addTask({ ...base, title: 'c' });
    await pinNow(c.id);
    await parkTask(c.id);
    expect((await getSettings()).nowPin).toBeNull();

    const d = await addTask({ ...base, title: 'd' });
    await pinNow(d.id);
    await deleteTask(d.id);
    expect((await getSettings()).nowPin).toBeNull();
  });
});
