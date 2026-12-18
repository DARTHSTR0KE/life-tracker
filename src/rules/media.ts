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
