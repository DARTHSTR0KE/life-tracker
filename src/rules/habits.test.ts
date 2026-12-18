import { describe, expect, it } from 'vitest';
import { desiredHabitAwards, extraPages, habitCompletion, habitsDoneCount, type HabitState } from './habits';
import { balances, reconcileAwards } from './ledger';
import type { LedgerDraft } from './types';

const t = { steps: 10_000, pages: 10 };
const day = '2026-12-17';
const empty: HabitState = { steps: 0, pushups_done: false, plank_done: false, pages_read: 0 };
const total = (s: HabitState) => {
  const slots = desiredHabitAwards(s, t, day);
  return balances(slots.map((x) => ({ xp_delta: x.xp, pts_delta: x.pts })));
};

describe('habits', () => {
  it('walk needs at least 10,000 steps', () => {
    expect(habitCompletion({ ...empty, steps: 9_999 }, t).walk).toBe(false);
    expect(habitCompletion({ ...empty, steps: 10_000 }, t).walk).toBe(true);
  });
  it('each habit gives its XP and points', () => {
    expect(total({ ...empty, steps: 10_000 })).toEqual({ xp: 50, pts: 50 });
    expect(total({ ...empty, pushups_done: true })).toEqual({ xp: 30, pts: 30 });
    expect(total({ ...empty, plank_done: true })).toEqual({ xp: 30, pts: 30 });
    expect(total({ ...empty, pages_read: 10 })).toEqual({ xp: 30, pts: 30 });
  });
  it('steps above the target give nothing extra', () => {
    expect(total({ ...empty, steps: 25_000 })).toEqual({ xp: 50, pts: 50 });
  });
  it('each page above 10 gives +3 XP and +2 points', () => {
    expect(total({ ...empty, pages_read: 15 })).toEqual({ xp: 30 + 15, pts: 30 + 10 });
  });
  it('extra pages are capped at 50 a day', () => {
    expect(extraPages(200, 10)).toBe(50);
    expect(total({ ...empty, pages_read: 200 })).toEqual({ xp: 30 + 150, pts: 30 + 100 });
  });
  it('a custom target keeps the same rewards', () => {
    expect(habitCompletion({ ...empty, steps: 8_000 }, { steps: 8_000, pages: 10 }).walk).toBe(true);
  });
  it('full day (4 of 4) adds +50 points and +50 XP', () => {
    const all: HabitState = { steps: 10_000, pushups_done: true, plank_done: true, pages_read: 10 };
    expect(habitsDoneCount(all, t)).toBe(4);
    expect(total(all)).toEqual({ xp: 140 + 50, pts: 140 + 50 });
  });
  it('lowering pages reverses the extra pages and the bonus that no longer apply', () => {
    const ledger: LedgerDraft[] = [];
    const run = (s: HabitState) =>
      ledger.push(
        ...reconcileAwards({
          desired: desiredHabitAwards(s, t, day),
          existing: ledger,
          managedKinds: ['habit', 'extra_page', 'full_day'],
          day,
          ts: new Date().toISOString(),
        }),
      );
    const all: HabitState = { steps: 10_000, pushups_done: true, plank_done: true, pages_read: 14 };
    run(all);
    run({ ...all, pages_read: 9 });
    expect(balances(ledger)).toEqual({ xp: 110, pts: 110 });
  });
});
