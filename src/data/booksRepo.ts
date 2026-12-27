import { grantOnce } from '../rules/ledger';
import { xpMultiplier } from '../rules/levels';
import { bookFinishAward, pagesGained } from '../rules/media';
import { checkAchievements } from './achievementsRepo';
import { appendLedger, getInventory, newRow, now, today, touched } from './base';
import { db, type Book } from './db';
import { getOrCreateDay, updateHabits } from './habitsRepo';
import { NOTHING, type Outcome } from './outcome';

/** From Open Library search, an ISBN scan, or typed in by hand. */
export interface NewBook {
  title: string;
  author?: string | null;
  pages_total?: number | null;
  isbn?: string | null;
  ol_key?: string | null;
  cover_url?: string | null;
}

const live = (b: Book) => !b.deleted_at;

export async function currentBook(): Promise<Book | undefined> {
  return db.books.where('status').equals('reading').filter(live).first();
}

/** Add a book. It becomes the current read if nothing is being read, otherwise it joins Up next. */
export async function addBook(input: NewBook): Promise<Book> {
  return db.transaction('rw', db.books, async () => {
    const reading = await currentBook();
    const book: Book = {
      ...newRow(),
      title: input.title.trim(),
      author: input.author?.trim() || null,
      isbn: input.isbn ?? null,
      ol_key: input.ol_key ?? null,
      cover_url: input.cover_url ?? null,
      pages_total: input.pages_total && input.pages_total > 0 ? Math.round(input.pages_total) : null,
      status: reading ? 'want' : 'reading',
      current_page: 0,
      started_at: reading ? null : now().toISOString(),
      finished_at: null,
    };
    await db.books.add(book);
    return book;
  });
}

/** Make a book the current read. The one being read goes back to Up next, keeping its page. */
export async function startReading(id: string): Promise<void> {
  await db.transaction('rw', db.books, async () => {
    const reading = await currentBook();
    if (reading && reading.id !== id) await db.books.update(reading.id, touched({ status: 'want' as const }));
    const b = await db.books.get(id);
    if (b) await db.books.update(id, touched({ status: 'reading' as const, started_at: b.started_at ?? now().toISOString() }));
  });
}

/** Fix the page count later (Open Library often doesn't know it). */
export async function setBookPages(id: string, pages: number | null): Promise<void> {
  await db.books.update(id, touched({ pages_total: pages && pages > 0 ? Math.round(pages) : null }));
}

export async function removeBook(id: string): Promise<void> {
  await db.books.update(id, touched({ deleted_at: now().toISOString() }));
}

/** Undo of removing one. */
export async function restoreBook(id: string): Promise<void> {
  await db.books.update(id, touched({ deleted_at: null }));
}

async function pagesOn(day: string): Promise<number> {
  return (await getOrCreateDay(day)).pages_read;
}

/**
 * Move the bookmark to `page`. Pages gained also count for the reading habit of today, or of
 * yesterday until he sleeps (through the rules engine, so XP and points land in the ledger).
 * Moving back never removes pages. `madeAt`: when he said so, for one from the watch.
 */
export async function setPage(bookId: string, page: number, day?: string, madeAt?: number): Promise<Outcome> {
  const b = await db.books.get(bookId);
  if (!b) return NOTHING;
  const capped = Math.max(0, Math.round(b.pages_total ? Math.min(page, b.pages_total) : page));
  const gained = pagesGained(b.current_page, capped);
  await db.books.update(bookId, touched({ current_page: capped }));
  if (!gained) return NOTHING;
  const on = day ?? (await today());
  return updateHabits({ pages_read: (await pagesOn(on)) + gained }, { day: on, madeAt });
}

/** +1 / +5 on the player. */
export async function readPages(bookId: string, pages: number, day?: string): Promise<Outcome> {
  const b = await db.books.get(bookId);
  if (!b) return NOTHING;
  return setPage(bookId, b.current_page + pages, day);
}

/** Undo a page change: restore the bookmark and the day's page count exactly as they were. */
export async function restorePages(bookId: string, page: number, dayPages: number, day?: string): Promise<void> {
  await db.books.update(bookId, touched({ current_page: page }));
  await updateHabits({ pages_read: dayPages }, { day });
}

/** Finished: +500 points and XP once per book, then badge checks (First chapter, Bookworm). */
export async function finishBook(bookId: string): Promise<Outcome> {
  return db.transaction('rw', [db.books, db.ledger, db.inventory, db.achievements, db.habit_days, db.profiles, db.tasks, db.games, db.game_sessions], async () => {
    const b = await db.books.get(bookId);
    if (!b || b.status === 'finished') return NOTHING;
    const ts = now().toISOString();
    await db.books.update(bookId, touched({ status: 'finished' as const, finished_at: ts, current_page: b.pages_total ?? b.current_page }));
    const day = await today();
    const existing = await db.ledger.where('kind').equals('book_finished').toArray();
    const inv = await getInventory();
    const delta = await appendLedger([grantOnce(bookFinishAward(bookId, day), existing, ts, xpMultiplier(now(), inv.double_xp_until))]);
    const ach = await checkAchievements();
    return { xp: delta.xp, pts: delta.pts + ach.pts, unlocked: ach.unlocked };
  });
}
