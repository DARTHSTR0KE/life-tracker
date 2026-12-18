import { describe, expect, it } from 'vitest';
import { bookFinishAward, gameFinishPoints, hoursToBeat } from './media';

describe('books', () => {
  it('finishing a book gives +500 points and +500 XP', () => {
    const a = bookFinishAward('b1', '2026-12-17');
    expect([a.pts, a.xp]).toEqual([500, 500]);
  });
});

describe('games', () => {
  it('hours × 40 rounded to the nearest 50', () => {
    expect(gameFinishPoints(25)).toBe(1000);
    expect(gameFinishPoints(31)).toBe(1250); // 1240 → 1250
    expect(gameFinishPoints(30.5)).toBe(1200); // 1220 → 1200
  });
  it('minimum 300, maximum 2,500', () => {
    expect(gameFinishPoints(2)).toBe(300);
    expect(gameFinishPoints(120)).toBe(2500);
  });
  it('uses HowLongToBeat main story, else the estimate', () => {
    expect(hoursToBeat(22, 30)).toBe(22);
    expect(hoursToBeat(null, 30)).toBe(30);
  });
});
