import { describe, expect, it } from 'vitest';
import { canBuyFreeze, doubleXpUntil, nextReward, powerUpCost, treatBudget } from './shop';

describe('shop', () => {
  it('prices', () => {
    expect([powerUpCost('freeze'), powerUpCost('repair'), powerUpCost('doubleXp')]).toEqual([300, 800, 250]);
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
  it('next reward is the cheapest one out of reach', () => {
    expect(nextReward(1840, [{ cost: 600 }, { cost: 4000 }, { cost: 2500 }])).toEqual({ cost: 2500 });
    expect(nextReward(5000, [{ cost: 600 }])).toBeNull();
  });
});
