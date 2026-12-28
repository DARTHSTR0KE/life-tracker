import { describe, expect, it } from 'vitest';
import { DRAWN, MENU, placeOf } from './place';

const CARDS = 372;
const WINDOWS = [[1000, 640], [1100, 800], [1280, 672], [1366, 680], [1440, 900], [1536, 816], [1600, 852], [1920, 1032], [1920, 1048], [2560, 1392], [3440, 1392]] as const;
/** Where a height of the drawing lands in the window. */
const at = (y: number, w: number, h: number, cards: number) => {
  const { down, lift } = placeOf(cards, w, h);
  const s = Math.max(w / DRAWN.w, h / DRAWN.h);
  return h + down - (DRAWN.h - y) * s * lift;
};

describe('where the wide picture stands', () => {
  it.each(WINDOWS)('his head stays clear of the menu at %i × %i', (w, h) => {
    if (DRAWN.head * Math.max(w / DRAWN.w, h / DRAWN.h) < MENU) return; // The window shows the drawing from its very top already.
    expect(at(DRAWN.head, w, h, CARDS)).toBeGreaterThanOrEqual(MENU - 1);
  });
  it.each(WINDOWS)('it always covers the window at %i × %i', (w, h) => {
    for (const c of [0, CARDS]) {
      expect(at(0, w, h, c)).toBeLessThanOrEqual(0.5);
      expect(at(DRAWN.h, w, h, c)).toBeGreaterThanOrEqual(h);
    }
  });
  it('on a full screen his feet stand just above the cards', () => {
    expect(Math.abs(at(DRAWN.feet, 1920, 1048, CARDS) - (1048 - CARDS))).toBeLessThanOrEqual(1);
  });
  it('the window it was drawn for stays as it was', () => {
    expect(placeOf(CARDS, 1440, 900)).toEqual({ down: 0, lift: 1 });
  });
});
