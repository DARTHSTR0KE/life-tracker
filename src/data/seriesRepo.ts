// Manga, manhwa and comics he follows (docs/FEATURE-COMICS.md). Reading one moves his chapter, fills the
// reading habit and writes a row in the log; setting a number only says where he is.
import { chapterNo, chapterPages, guessOut, heard, nextChapter, safeLink, seriesFinishAward, type SeriesKind } from '../rules/comics';
import { dayKey } from '../rules/day';
import { grantOnce } from '../rules/ledger';
import { xpMultiplier } from '../rules/levels';
import { appendLedger, getInventory, newRow, now, today, touched } from './base';
import { db, type Series } from './db';
import { getOrCreateDay, HABIT_TABLES, updateHabits } from './habitsRepo';
import { NOTHING, type Outcome } from './outcome';

export interface NewSeries {
  title: string;
  kind: SeriesKind;
  author?: string | null;
  source?: string | null;
  source_id?: string | null;
  cover_url?: string | null;
  /** Where he is in it. */
  chapter?: number;
  /** The newest one, when the look-up knows it. */
  out?: number | null;
  weekday?: number | null;
  ended?: boolean;
}

export async function addSeries(i: NewSeries): Promise<Series> {
  const chapter = chapterNo(i.chapter ?? 0);
  const out = i.out == null ? null : chapterNo(i.out);
  const weekday = i.weekday ?? null;
  const row: Series = {
    ...newRow(),
    title: i.title.trim(), author: i.author?.trim() || null, kind: i.kind, source: i.source ?? null, source_id: i.source_id ?? null, cover_url: i.cover_url ?? null,
    // Nobody knows the newest one: with a fixed day he is up to date now, and there is one more on that day.
    chapter, chapters_out: out ?? (weekday ? chapter : null), source_out: out, out_day: out === null && weekday ? await today() : null,
    weekday, ended: i.ended ?? false, status: 'following', link: null, tell: false, checked_at: i.source ? now().toISOString() : null, finished_at: null,
  };
  await db.series.add(row);
  return row;
}

type Place = Pick<Series, 'chapter' | 'chapters_out' | 'out_day'>;
export interface ReadOne {
  out: Outcome;
  /** How many pages it gave. */
  pages: number;
  /** Takes back exactly that. */
  undo: () => Promise<void>;
}
const alive = (s: Series | undefined): s is Series => !!s && !s.deleted_at;
const pagesOn = async (day: string) => (await getOrCreateDay(day)).pages_read;

/** "+1" and "Read 214": the next one, for today or for yesterday until he sleeps. */
export function readChapter(id: string, day?: string): Promise<ReadOne | null> {
  return db.transaction('rw', [...HABIT_TABLES, db.series, db.series_logs], async () => {
    const s = await db.series.get(id);
    if (!alive(s)) return null;
    const on = day ?? (await today());
    const was: Place = { chapter: s.chapter, chapters_out: s.chapters_out, out_day: s.out_day };
    const had = await pagesOn(on);
    const out = await updateHabits({ pages_read: had + chapterPages(s.kind) }, { day: on });
    // A day that is over takes no more pages.
    const pages = (await pagesOn(on)) - had;
    const log = { ...newRow(), series_id: id, day: on, chapters: 1, pages };
    await db.series.update(id, touched({ chapter: nextChapter(s) }));
    await db.series_logs.add(log);
    await guess(id, dayKey(now(), 0));
    const undo = () =>
      db.transaction('rw', [...HABIT_TABLES, db.series, db.series_logs], async () => {
        await db.series.update(id, touched(was));
        await db.series_logs.update(log.id, touched({ deleted_at: now().toISOString() }));
        await updateHabits({ pages_read: Math.max(0, (await pagesOn(on)) - pages) }, { day: on });
      });
    return { out, pages, undo };
  });
}

/** Where he is, as he says: no pages, no points. */
export const setChapter = (id: string, chapter: number) => change(id, { chapter: chapterNo(chapter) });
/** The newest one that is out for him; it holds until the look-up has a higher one. */
export const setOut = async (id: string, out: number | null) => change(id, { chapters_out: out === null ? null : chapterNo(out), out_day: out === null ? null : await today() });
/** The day new ones come on. One that goes by it starts from where he is. */
export async function setWeekday(id: string, weekday: number | null): Promise<void> {
  const s = await db.series.get(id);
  if (!s) return;
  const start = weekday && s.source_out === null && s.chapters_out === null ? { chapters_out: s.chapter, out_day: await today() } : {};
  // Without its day nobody knows any more what is out.
  const open = !weekday && s.source_out === null && (s.chapters_out ?? 0) <= s.chapter ? { chapters_out: null, out_day: null } : {};
  await change(id, { weekday, ...start, ...open });
}
export const setKind = (id: string, kind: SeriesKind) => change(id, { kind });
export const setTell = (id: string, tell: boolean) => change(id, { tell });
/** Only an https address, or none. False when it isn't one. */
export async function setLink(id: string, text: string): Promise<boolean> {
  const link = safeLink(text);
  if (!link && text.trim()) return false;
  await change(id, { link });
  return true;
}
/** Nothing is looked up and nothing is said, and it keeps his place. */
export const putAside = (id: string) => change(id, { status: 'aside' });
export const followAgain = (id: string) => change(id, { status: 'following', finished_at: null });
export const removeSeries = (id: string) => change(id, { deleted_at: now().toISOString() });
export const restoreSeries = (id: string) => change(id, { deleted_at: null });
async function change(id: string, patch: Partial<Series>): Promise<void> {
  await db.series.update(id, touched(patch));
}

/** How many chapters were read here. */
export async function chaptersRead(id: string): Promise<number> {
  return (await db.series_logs.where('series_id').equals(id).filter((l) => !l.deleted_at).toArray()).reduce((n, l) => n + l.chapters, 0);
}
/** "It has ended, I'm through": its points once. No badge and no year goal; it isn't a book. */
export function finishSeries(id: string): Promise<Outcome> {
  return db.transaction('rw', [db.series, db.series_logs, db.ledger, db.inventory, db.profiles], async () => {
    const s = await db.series.get(id);
    if (!alive(s) || s.status === 'finished') return NOTHING;
    const ts = now().toISOString();
    await db.series.update(id, touched({ status: 'finished' as const, finished_at: ts }));
    const existing = await db.ledger.where('kind').equals('series_finished').toArray();
    const inv = await getInventory();
    const { xp, pts } = await appendLedger([grantOnce(seriesFinishAward(id, await chaptersRead(id), await today()), existing, ts, xpMultiplier(now(), inv.double_xp_until))]);
    return { xp, pts, unlocked: [] };
  });
}

async function guess(id: string, day: string): Promise<void> {
  const s = await db.series.get(id);
  const more = alive(s) ? guessOut(s, day) : null;
  if (more) await db.series.update(id, touched(more));
}
/** The ones nobody looks up: one more on their day. Cheap, and safe to call often. */
export async function guessChapters(): Promise<void> {
  const day = dayKey(now(), 0);
  for (const s of await db.series.where('status').equals('following').toArray()) await guess(s.id, day);
}

/** What the look-up answered, for the ones it was asked about. */
export async function takeNumbers(asked: readonly string[], numbers: readonly { id: string; out: number | null; ended: boolean | null }[]): Promise<void> {
  const day = dayKey(now(), 0);
  await db.transaction('rw', db.series, async () => {
    for (const id of asked) {
      const s = await db.series.get(id);
      if (!alive(s)) continue;
      const n = numbers.find((x) => x.id === id);
      await db.series.update(id, touched({ ...(n && heard(s, n, day)), checked_at: now().toISOString() }));
    }
  });
}
