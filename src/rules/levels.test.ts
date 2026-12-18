import { describe, expect, it } from 'vitest';
import { levelFor, levelProgress, xpMultiplier } from './levels';

describe('levels', () => {
  it('starts at level 1 and adds one per 1,000 XP', () => {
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

describe('double-XP hour', () => {
  it('doubles while active, not after', () => {
    expect(xpMultiplier('2026-12-17T10:30:00Z', '2026-12-17T11:00:00Z')).toBe(2);
    expect(xpMultiplier('2026-12-17T11:00:00Z', '2026-12-17T11:00:00Z')).toBe(1);
    expect(xpMultiplier('2026-12-17T10:30:00Z', null)).toBe(1);
  });
});
