import { describe, expect, it } from 'vitest';
import { levelFor, levelProgress } from './levels';

describe('levels', () => {
  it('starts at level 1 and adds one per 1,000 points', () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(999)).toBe(1);
    expect(levelFor(1000)).toBe(2);
    expect(levelFor(2000)).toBe(3);
    expect(levelFor(12_620)).toBe(13);
  });
  it('never goes below 1', () => {
    expect(levelFor(-50)).toBe(1);
  });
  it('reports progress within the level', () => {
    expect(levelProgress(1620)).toEqual({ level: 2, into: 620, needed: 1000 });
  });
});
