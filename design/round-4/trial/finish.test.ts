import { describe, expect, it } from 'vitest';
import { canWait, finishAt, stacks, type Todo } from './finish';
const H = 60;
const NOW = 12 * H;
const busy = [{ id: 'lunch', from: 14 * H, len: 45, fixed: true }, { id: 'call', from: 16 * H, len: 60, fixed: true }];
const t = (id: string, len: number, at: number | null = null, keep = false): Todo => ({ id, len, at, keep });
describe('done around', () => {
  it('lays what has no time into the free places, round meetings and lunch', () => {
    expect(finishAt([], busy, NOW, null)).toBeNull();
    expect(finishAt([], busy, NOW, NOW + 38)).toBe(12 * H + 40);
    expect(finishAt([t('a', 60), t('b', 30)], busy, NOW, null)).toBe(13 * H + 30);
    // 90 minutes don't fit before lunch any more, and not before the call.
    expect(finishAt([t('a', 60), t('b', 90)], busy, NOW, null)).toBe(18 * H + 30);
    // One with a time stays where it is.
    expect(finishAt([t('a', 30, 20 * H), t('b', 30)], busy, NOW, null)).toBe(20 * H + 30);
  });
  it('meetings alone don’t make it later', () => expect(finishAt([t('a', 30)], [...busy, { id: 'late', from: 22 * H, len: 60, fixed: true }], NOW, null)).toBe(12 * H + 30));
});
describe('what could wait', () => {
  it('nothing when it fits', () => expect(canWait([t('a', 60)], busy, NOW, null, 20 * H)).toEqual([]));
  it('one that is enough, the shortest of those', () => expect(canWait([t('a', 120), t('b', 120), t('c', 150), t('d', 10)], busy, NOW, null, 21 * H + 10)).toEqual(['b']));
  it('else the longest ones, three at most, and never what he wants to keep', () => {
    const all = [t('a', 180, null, true), t('b', 170), t('c', 160), t('d', 150), t('e', 140)];
    expect(canWait(all, busy, NOW, null, 17 * H)).toEqual(['b', 'c', 'd']);
    expect(canWait([t('a', 600, null, true)], busy, NOW, null, 17 * H)).toEqual([]);
  });
});
it('short ones in a row are one block', () => {
  const b = [{ from: 720, len: 5 }, { from: 725, len: 5 }, { from: 730, len: 30 }, { from: 760, len: 10 }, { from: 780, len: 5 }];
  expect(stacks(b, (x) => x.len <= 10).map((s) => [s.from, s.len, s.items.length])).toEqual([[720, 10, 2], [730, 30, 1], [760, 10, 1], [780, 5, 1]]);
});
