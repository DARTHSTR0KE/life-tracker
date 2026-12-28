import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, ME } from './db';
import { ensureSeeded, getInventory, getSettings, pointsBalance, setClock } from './base';
import { applyHealthSteps, settleDays, updateToday } from './habitsRepo';
import { addTask, completeTask, deleteTask, extendFocus, finishFocus, parkTask, pinNow, startFocus, toggleStep, addStep, updateStep, reorderSteps, deleteStep } from './tasksRepo';
import { addPartnerNote, deletePartnerNote, updatePartnerNote } from './partnerRepo';
import { addBook, currentBook, finishBook, readPages, restorePages, setPage, startReading } from './booksRepo';
import { firstOpenStep } from '../rules/steps';
import { claimReward, NotEnoughPointsError, payBackDoubleXp } from './shopRepo';
import { checkAchievements } from './achievementsRepo';

// 10:00 IST on 17 Dec 2026
let current = new Date('2026-12-17T04:30:00Z');
setClock(() => current);
const at = (iso: string) => {
  current = new Date(iso);
};

beforeEach(async () => {
  at('2026-12-17T04:30:00Z');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

describe('steps from Health Connect', () => {
  it('a reading ticks the walk habit once and marks the source', async () => {
    const out = await applyHealthSteps(10_250, current);
    expect(out).toMatchObject({ pts: 50 });
    const row = (await db.habit_days.toArray())[0];
    expect(row).toMatchObject({ steps: 10_250, steps_source: 'health_connect', steps_synced_at: current.toISOString() });
    expect(await applyHealthSteps(10_400, current)).toMatchObject({ pts: 0 });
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
  it('ticking gives points; undo reverses with a new row', async () => {
    const out = await updateToday({ pushups_done: true });
    expect(out).toMatchObject({ pts: 30 });
    await updateToday({ pushups_done: false });
    expect(await pointsBalance()).toBe(0);
    expect(await db.ledger.count()).toBe(2);
  });

  it('4 of 4 gives the full-day bonus', async () => {
    await updateToday({ steps: 10_000, pushups_done: true, plank_done: true });
    await updateToday({ pages_read: 12 });
    expect(await pointsBalance()).toBe(50 + 30 + 30 + 30 + 4 + 50);
  });

  it('a double-XP hour that still ran comes back as its price, once', async () => {
    const inv = await getInventory();
    await db.inventory.update(inv.id, { double_xp_until: '2026-12-17T05:00:00Z' });
    await payBackDoubleXp();
    await payBackDoubleXp();
    await db.inventory.update(inv.id, { double_xp_until: '2026-12-17T05:00:00Z' });
    await payBackDoubleXp();
    expect(await pointsBalance()).toBe(250);
    // One that is over was used.
    await db.inventory.update(inv.id, { double_xp_until: '2026-12-17T04:00:00Z' });
    await payBackDoubleXp();
    expect(await pointsBalance()).toBe(250);
  });
});

describe('midnight boundary (00:00 India time)', () => {
  it('a tick at 23:59 counts for that day, and the day settles at 00:00', async () => {
    await updateToday({ steps: 10_000, pushups_done: true });
    at('2026-12-17T18:29:00Z'); // 23:59 IST on the 17th
    await updateToday({ plank_done: true });
    let days = await db.habit_days.orderBy('day').toArray();
    expect(days.map((d) => [d.day, d.status])).toEqual([['2026-12-17', 'open']]);
    at('2026-12-17T18:30:00Z'); // 00:00 IST on the 18th
    await settleDays();
    days = await db.habit_days.orderBy('day').toArray();
    expect(days.map((d) => [d.day, d.status])).toEqual([
      ['2026-12-17', 'done'],
      ['2026-12-18', 'open'],
    ]);
  });

  it('the full-day bonus is paid on the day the fourth habit is ticked, before midnight', async () => {
    await updateToday({ steps: 10_000, pushups_done: true, plank_done: true });
    at('2026-12-17T18:29:00Z'); // 23:59 IST
    await updateToday({ pages_read: 12 });
    const bonus = await db.ledger.filter((r) => r.kind === 'full_day').toArray();
    expect(bonus.map((r) => r.day)).toEqual(['2026-12-17']);
  });

  it('after midnight the fourth habit counts for the new day, with no bonus', async () => {
    await updateToday({ steps: 10_000, pushups_done: true, plank_done: true });
    at('2026-12-17T18:31:00Z'); // 00:01 IST on the 18th
    await settleDays();
    await updateToday({ pages_read: 12 });
    expect(await db.ledger.filter((r) => r.kind === 'full_day').count()).toBe(0);
  });

  it('a streak comes back with a good day right after the missed one, and only then', async () => {
    const good = { steps: 10_000, pushups_done: true, plank_done: true };
    const status = async (day: string) => (await db.habit_days.where('day').equals(day).first())?.status;
    await updateToday(good); // the 17th
    at('2026-12-19T04:30:00Z');
    await settleDays();
    expect(await status('2026-12-18')).toBe('missed');
    const before = await pointsBalance();
    await updateToday(good);
    expect(await status('2026-12-18')).toBe('missed');
    at('2026-12-20T04:30:00Z');
    await settleDays();
    expect(await status('2026-12-18')).toBe('repaired');
    // Its own habits and nothing for the missed day.
    const badges = (await db.ledger.where('kind').equals('achievement').toArray()).reduce((n, r) => n + r.pts_delta, 0);
    expect((await pointsBalance()) - before - badges).toBe(110);
    // Not a second time in 14 days: the 20th is missed, the 21st good.
    at('2026-12-21T04:30:00Z');
    await updateToday(good);
    at('2026-12-22T04:30:00Z');
    await settleDays();
    expect(await status('2026-12-20')).toBe('missed');
  });

  it('five good days of a week earn a freeze when it is over; two at most', async () => {
    const good = { steps: 10_000, pushups_done: true, plank_done: true };
    for (let d = 21; d <= 25; d++) {
      at(`2026-12-${d}T04:30:00Z`);
      await updateToday(good);
    }
    at('2026-12-27T04:30:00Z');
    await settleDays();
    expect((await getInventory()).freezes_held).toBe(0);
    at('2026-12-28T04:30:00Z');
    await settleDays();
    await settleDays();
    expect((await getInventory()).freezes_held).toBe(1);
    await db.inventory.update(ME, { freezes_held: 2 });
    for (let d = 28; d <= 31; d++) {
      at(`2026-12-${d}T04:30:00Z`);
      await updateToday(good);
    }
    for (const d of ['01', '02', '03']) {
      at(`2027-01-${d}T04:30:00Z`);
      await updateToday(good);
    }
    at('2027-01-04T04:30:00Z');
    await settleDays();
    expect((await getInventory()).freezes_held).toBe(2);
  });
});

describe('day rollover', () => {
  it('settles yesterday, uses a freeze, and keeps the streak', async () => {
    await updateToday({ steps: 10_000, pushups_done: true, plank_done: true });
    await db.inventory.update(ME, { freezes_held: 1 });
    at('2026-12-18T04:30:00Z');
    await settleDays();
    at('2026-12-19T04:30:00Z');
    await settleDays();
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

  it('23:59 still counts as the same day', async () => {
    at('2026-12-17T18:29:00Z'); // 23:59 IST on the 17th
    await settleDays();
    expect(await db.habit_days.count()).toBe(1);
  });

});

describe('tasks', () => {
  const base = { list: 'work' as const, quadrant: 1 as const, estimate_min: 15, due_date: '2026-12-17', steps: [] };

  it('a list has no limit', async () => {
    for (let i = 0; i < 30; i++) await addTask({ ...base, title: `t${i}` });
    expect(await db.tasks.count()).toBe(30);
  });

  it('completing gives box points and the clean desk bonus once', async () => {
    const a = await addTask({ ...base, title: 'a' });
    const b = await addTask({ ...base, quadrant: 3, title: 'b' });
    expect((await completeTask(a.id)).pts).toBe(40);
    expect((await completeTask(b.id)).pts).toBe(15 + 100);
    expect(await completeTask(b.id)).toMatchObject({ pts: 0 });
    expect(await pointsBalance()).toBe(155);
  });

  it('a step gives 5 points and unticking reverses it', async () => {
    const t = await addTask({ ...base, title: 'x' });
    await addStep(t.id, 'first');
    const step = (await db.task_steps.toArray())[0];
    await toggleStep(step.id);
    expect(await pointsBalance()).toBe(5);
    await toggleStep(step.id);
    expect(await pointsBalance()).toBe(0);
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

  it('ticking the first open step reveals the next, 5 points each through the ledger', async () => {
    const t = await addTask({ ...base, title: 'x', steps: ['one', 'two'] });
    let steps = await stepsOf(t.id);
    expect(firstOpenStep(steps)?.title).toBe('one');
    expect((await toggleStep(steps[0].id)).pts).toBe(5);
    steps = await stepsOf(t.id);
    expect(firstOpenStep(steps)?.title).toBe('two');
    await toggleStep(steps[1].id);
    expect(await pointsBalance()).toBe(10);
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
    await setPage(b.id, 20);
    expect((await db.books.get(b.id))?.current_page).toBe(20);
    expect((await db.habit_days.where('day').equals('2026-12-17').first())?.pages_read).toBe(20);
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
    const [food] = await db.rewards.toArray();
    await expect(claimReward(food.id)).rejects.toBeInstanceOf(NotEnoughPointsError);
  });

  it('a treat takes its price', async () => {
    await db.ledger.add({ id: 'seed', user_id: null, created_at: '', updated_at: '', deleted_at: null, ts: '', kind: 'seed', xp_delta: 0, pts_delta: 1000, ref_type: 'x', ref_id: 'x', day: 'x', note: null });
    const food = (await db.rewards.toArray()).find((r) => r.cost === 600)!;
    await claimReward(food.id);
    expect(await pointsBalance()).toBe(400);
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

describe('time tracking (Phase 4b)', () => {
  it('records start, +10 min and stop; the task keeps its total', async () => {
    const t = await addTask({ title: 'Report', list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [] });
    const id = await startFocus(t.id, 25);
    at('2026-12-17T04:55:00Z');
    await extendFocus(id, 10);
    at('2026-12-17T05:05:00Z');
    await finishFocus(id, true);
    expect(await db.focus_sessions.get(id)).toMatchObject({ planned_min: 35, actual_min: 35, completed: true });
    expect((await db.tasks.get(t.id))?.actual_min).toBe(35);
  });

  it('a forgotten timer counts at most 30 min past its planned end', async () => {
    const id = await startFocus(null, 25);
    at('2026-12-17T12:00:00Z');
    await finishFocus(id, false);
    expect((await db.focus_sessions.get(id))?.actual_min).toBe(55);
  });
});

describe('partner notes (Phase 4b)', () => {
  it('add, edit, move, delete; blank text deletes', async () => {
    const n = await addPartnerNote('likes', '  Filter coffee ');
    expect(n).toMatchObject({ category: 'likes', text: 'Filter coffee', deleted_at: null });
    await updatePartnerNote(n!.id, { text: 'Strong filter coffee', category: 'loves' });
    expect(await db.partner_notes.get(n!.id)).toMatchObject({ text: 'Strong filter coffee', category: 'loves', _dirty: 1 });
    await updatePartnerNote(n!.id, { text: '  ' });
    expect((await db.partner_notes.get(n!.id))?.deleted_at).toBeTruthy();
    expect(await addPartnerNote('gifts', ' ')).toBeNull();
    const m = await addPartnerNote('gifts', 'Kindle');
    await deletePartnerNote(m!.id);
    expect((await db.partner_notes.get(m!.id))?.deleted_at).toBeTruthy();
  });
});
