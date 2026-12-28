import { describe, expect, it } from 'vitest';
import { drop, firstFree, fitAll, freeMin, longer, shorter, snapTo, type DayBlock } from './dayPlan';

const H = 60;
const task = (id: string, from: number, len = 30): DayBlock => ({ id, from, len, fixed: false });
const meet = (id: string, from: number, len = 60): DayBlock => ({ id, from, len, fixed: true });
const NOW = 11 * H;
const TO = 26 * H;
const at = (p: { blocks: DayBlock[] } | null, id: string) => p?.blocks.find((b) => b.id === id)?.from;

describe('a drop on the day', () => {
  it('stays where he let go', () => {
    const p = drop([meet('review', 15 * H)], { id: 'a', len: 30 }, 13 * H, NOW, TO);
    expect(p).toMatchObject({ at: 13 * H, moved: [], off: [] });
  });
  it('makes tasks give way, each as little as needed, and leaves the rest alone', () => {
    const p = drop([task('a', 13 * H), task('b', 13 * H + 30), task('c', 16 * H)], { id: 'new', len: 30 }, 13 * H, NOW, TO);
    expect(at(p, 'a')).toBe(13 * H + 30);
    expect(at(p, 'b')).toBe(14 * H);
    expect(at(p, 'c')).toBe(16 * H);
    expect(p?.moved).toEqual(['a', 'b']);
  });
  it('never moves the calendar: a pushed task jumps over it', () => {
    const p = drop([task('a', 13 * H + 30, 60), meet('review', 14 * H + 30)], { id: 'new', len: 30 }, 13 * H + 30, NOW, TO);
    expect(at(p, 'review')).toBe(14 * H + 30);
    expect(at(p, 'a')).toBe(15 * H + 30);
  });
  it('dropped on a meeting it lands at its nearer end', () => {
    const day = [meet('review', 15 * H, 120)];
    expect(drop(day, { id: 'a', len: 30 }, 15 * H + 15, NOW, TO)?.at).toBe(14 * H + 30);
    expect(drop(day, { id: 'a', len: 30 }, 16 * H + 45, NOW, TO)?.at).toBe(17 * H);
  });
  it('never lands in the past', () => {
    expect(drop([], { id: 'a', len: 30 }, 9 * H, NOW, TO)?.at).toBe(NOW);
  });
  it('moving one that is there already does not push it against itself', () => {
    const p = drop([task('a', 13 * H, 60)], { id: 'a', len: 60 }, 13 * H + 15, NOW, TO);
    expect(p).toMatchObject({ at: 13 * H + 15, moved: [] });
    expect(p?.blocks).toHaveLength(1);
  });
  it('what no longer fits before he sleeps goes back to the list', () => {
    const p = drop([task('late', 25 * H + 30)], { id: 'a', len: 30 }, 25 * H + 30, NOW, TO);
    expect(p?.off).toEqual(['late']);
  });
  it('says when there is no room at all', () => {
    expect(drop([meet('x', NOW, TO - NOW)], { id: 'a', len: 30 }, 13 * H, NOW, TO)).toBeNull();
  });
});

describe('the rest', () => {
  it('fits a list into the gaps, with a little air, and leaves out what is too long', () => {
    const day = fitAll([meet('m', 12 * H)], [{ id: 'a', len: 30 }, { id: 'b', len: 45 }, { id: 'c', len: 900 }], NOW, TO);
    expect(day.map((b) => [b.id, b.from])).toEqual([['a', 11 * H], ['m', 12 * H], ['b', 13 * H]]);
  });
  it('counts what is free', () => {
    expect(freeMin([meet('m', 12 * H), task('a', 12 * H + 30, 60)], NOW, 14 * H)).toBe(90);
    expect(firstFree([meet('m', NOW, TO - NOW)], 5, NOW, TO)).toBeNull();
  });
  it('steps through lengths and quarters', () => {
    expect([longer(30), shorter(30), shorter(5), longer(33), snapTo(787)]).toEqual([45, 20, 5, 45, 780]);
  });
});
