import { describe, expect, it } from 'vitest';
import { RULES } from './config';
import { canBuyFreeze, doubleXpUntil, treatBudget } from './shop';

describe('shop', () => {
  it('prices', () => {
    expect([RULES.shop.freeze, RULES.shop.repair, RULES.shop.doubleXp]).toEqual([300, 800, 250]);
  });
  it('freeze needs a free slot and enough points', () => {
    expect(canBuyFreeze(300, 1, 2)).toBe(true);
    expect(canBuyFreeze(300, 2, 2)).toBe(false);
    expect(canBuyFreeze(299, 0, 2)).toBe(false);
  });
  it('double-XP hour lasts 60 minutes and extends if running', () => {
    const now = new Date('2026-12-17T10:00:00Z');
    expect(doubleXpUntil(now, null)).toBe('2026-12-17T11:00:00.000Z');
    expect(doubleXpUntil(now, '2026-12-17T10:30:00Z')).toBe('2026-12-17T11:30:00.000Z');
  });
  it('treat budget is points × 0.5 in ₹', () => {
    expect(treatBudget(1840)).toBe(920);
  });
});
