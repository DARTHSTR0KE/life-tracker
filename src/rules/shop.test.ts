import { describe, expect, it } from 'vitest';
import { canAfford, treatBudget } from './shop';

describe('shop', () => {
  it('a treat needs enough points', () => {
    expect([canAfford(300, 300), canAfford(299, 300)]).toEqual([true, false]);
  });
  it('treat budget is points × 0.5 in ₹', () => {
    expect(treatBudget(1840)).toBe(920);
  });
});
