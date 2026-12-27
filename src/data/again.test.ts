// The rest day and "Start small again" with the real tables (docs/RULES.md "Streak").
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { streakNow } from './achievementsRepo';
import { ensureSeeded, getInventory, getSettings, pointsBalance, setClock, updateSettings } from './base';
import { db, ME } from './db';
import { settleDays, updateToday } from './habitsRepo';
import { kept } from './reads';
import { targetArgs, targetsOn } from './targets';

let current = new Date();
setClock(() => current);
const at = (s: string) => {
  current = new Date(`${s}:00+05:30`);
};
const status = async (day: string) => (await db.habit_days.where('day').equals(day).first())?.status;
const three = { steps: 10_000, pushups_done: true, plank_done: true };
const doneOn = async (...days: string[]) => {
  for (const d of days) {
    at(`${d}T12:00`);
    await settleDays();
    await updateToday(three);
  }
};
const open = async (day: string) => {
  at(`${day}T12:00`);
  await settleDays();
};

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  // A Friday.
  at('2027-01-01T10:00');
  await ensureSeeded();
});

describe('a rest day', () => {
  it('missed on a Sunday: the streak stays, no freeze goes, and Monday adds to it', async () => {
    await updateSettings({ restDay: { day: 0, from: '2027-01-01' } });
    await doneOn('2027-01-01', '2027-01-02');
    await db.inventory.update(ME, { freezes_held: 1 });
    await open('2027-01-03');
    await doneOn('2027-01-04');
    expect(await status('2027-01-03')).toBe('rest');
    expect((await streakNow()).streak).toBe(3);
    expect((await getInventory()).freezes_held).toBe(1);
  });
  it('a Sunday from before he chose it is a missed day, as it was', async () => {
    await doneOn('2027-01-02');
    await open('2027-01-04');
    await updateSettings({ restDay: { day: 0, from: '2027-01-04' } });
    expect(await status('2027-01-03')).toBe('missed');
  });
});

describe('start small again', () => {
  it('after three missed days half is enough, for the same points, and then it is over', async () => {
    await doneOn('2027-01-01');
    await open('2027-01-05');
    const s = await getSettings();
    expect(await targetsOn('2027-01-05', s)).toMatchObject({ steps: 5000, pages: 5 });
    const before = await pointsBalance();
    await updateToday({ steps: 5000, pushups_done: true, plank_done: true });
    expect((await pointsBalance()) - before).toBeGreaterThanOrEqual(50 + 30 + 30);
    expect((await kept('streak', ['2027-01-05', ...targetArgs(s)]).run()).doneCount).toBe(3);
    await open('2027-01-06');
    expect(await status('2027-01-05')).toBe('done');
    expect(await targetsOn('2027-01-06', s)).toEqual(s.targets);
    // The small day stays a done day afterwards.
    expect((await streakNow()).streak).toBe(1);
  });
  it('switched off, everything asks for the whole', async () => {
    await updateSettings({ smallAgain: null });
    await doneOn('2027-01-01');
    await open('2027-01-05');
    expect(await targetsOn('2027-01-05', await getSettings())).toEqual({ steps: 10_000, pages: 10 });
  });
});
