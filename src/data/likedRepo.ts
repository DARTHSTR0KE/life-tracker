// How a finished book or game was (rules/liked.ts). Nothing here touches points or streaks.
import type { Mood, Pace } from '../rules/liked';
import { touched } from './base';
import { db } from './db';

/** True when both are said now. */
export async function setFelt(kind: 'book' | 'game', id: string, patch: { mood?: Mood | null; pace?: Pace | null }): Promise<boolean> {
  await (kind === 'book' ? db.books.update(id, touched(patch)) : db.games.update(id, touched(patch)));
  const now = await (kind === 'book' ? db.books.get(id) : db.games.get(id));
  return !!now?.mood && !!now.pace;
}
