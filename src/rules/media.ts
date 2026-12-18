import { RULES } from './config';
import type { AwardSlot } from './types';

export function bookFinishAward(bookId: string, day: string): AwardSlot {
  return { kind: 'book_finished', refType: 'book', refId: bookId, day, ...RULES.book };
}

/** hours × 40, rounded to the nearest 50, clamped to 300–2,500. XP is the same number. */
export function gameFinishPoints(hoursToBeat: number): number {
  const { ptsPerHour, roundTo, min, max } = RULES.game;
  const raw = Math.round((Math.max(0, hoursToBeat) * ptsPerHour) / roundTo) * roundTo;
  return Math.min(max, Math.max(min, raw));
}

/** Hours-to-beat: HowLongToBeat main story if known, else the user's estimate. */
export function hoursToBeat(hltbMain: number | null | undefined, estimate: number | null | undefined): number {
  return hltbMain ?? estimate ?? 0;
}

export function gameFinishAward(gameId: string, hours: number, day: string): AwardSlot {
  const n = gameFinishPoints(hours);
  return { kind: 'game_finished', refType: 'game', refId: gameId, day, xp: n, pts: n };
}

/**
 * Projected finish day for a book at the reading pace (10 pages a day by default).
 * Returns the day key (YYYY-MM-DD) on which the last page would be read, or null without a page count.
 */
export function bookFinishDay(currentPage: number, pagesTotal: number | null | undefined, today: string, pagesPerDay: number = RULES.booksPagesPerDay): string | null {
  if (!pagesTotal || pagesTotal <= 0 || pagesPerDay <= 0) return null;
  const left = Math.max(0, pagesTotal - Math.max(0, currentPage));
  if (left === 0) return today;
  const days = Math.ceil(left / pagesPerDay) - 1;
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Pages read in a page change (moving the bookmark back never removes pages already logged). */
export function pagesGained(fromPage: number, toPage: number): number {
  return Math.max(0, Math.round(toPage) - Math.round(fromPage));
}
