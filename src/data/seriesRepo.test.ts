import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { ensureSeeded, pointsBalance, setClock } from './base';
import { addBook, currentBook, readPages, startReading } from './booksRepo';
import { db } from './db';
import { updateHabits } from './habitsRepo';
import { MY_DAY } from '../rules/myDay';
import { saveMyDay } from './myDayRepo';
import { addSeries, finishSeries, followAgain, guessChapters, putAside, readChapter, removeSeries, setChapter, setLink, setOut, setWeekday, takeNumbers } from './seriesRepo';

// Thursday 17 December 2026, 10:00 in India.
const DAY = '2026-12-17';
let current = new Date();
setClock(() => current);
const at = (iso: string) => (current = new Date(iso));

beforeEach(async () => {
  at('2026-12-17T04:30:00Z');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});

const row = async (id: string) => (await db.series.get(id))!;
const pages = async (day = DAY) => (await db.habit_days.where('day').equals(day).first())?.pages_read ?? 0;
const ferryman = (o = {}) => addSeries({ title: 'The Last Ferryman', kind: 'manhwa', source: 'mangaupdates', source_id: '7', chapter: 213, out: 214, weekday: 2, ...o });

describe('+1', () => {
  it('moves the chapter and fills the reading habit by five; a comic by ten', async () => {
    const s = await ferryman();
    const r = (await readChapter(s.id))!;
    expect([(await row(s.id)).chapter, r.pages, await pages()]).toEqual([214, 5, 5]);
    const c = await addSeries({ title: 'Captain Monsoon', kind: 'comic', chapter: 11 });
    const two = (await readChapter(c.id))!;
    // The habit is full with it: its points come from there, as with a book.
    expect([(await row(c.id)).chapter, two.pages, await pages(), two.out.pts > 0]).toEqual([12, 10, 15, true]);
    expect((await db.series_logs.toArray()).map((l) => [l.day, l.chapters, l.pages]).sort()).toEqual([[DAY, 1, 10], [DAY, 1, 5]]);
  });
  it('Undo takes back exactly that, and leaves the book’s pages', async () => {
    const s = await ferryman();
    const b = await addBook({ title: 'The Long Tide', pages_total: 320 });
    await startReading(b.id);
    const before = await pointsBalance();
    const r = (await readChapter(s.id))!;
    await readPages(b.id, 3);
    await r.undo();
    expect([(await row(s.id)).chapter, await pages(), await pointsBalance()]).toEqual([213, 3, before]);
    expect((await db.series_logs.toArray()).every((l) => l.deleted_at)).toBe(true);
    expect(await db.reading_logs.count()).toBe(1);
  });
  it('after midnight it can count for yesterday, but not for a day that is over', async () => {
    const s = await ferryman({ out: 216 });
    await saveMyDay(MY_DAY);
    at('2026-12-16T18:35:00Z');
    await readChapter(s.id, '2026-12-16');
    expect([await pages('2026-12-16'), await pages()]).toEqual([5, 0]);
    at('2026-12-17T04:30:00Z');
    expect((await readChapter(s.id, '2026-12-16'))!.pages).toBe(0);
    expect([await pages('2026-12-16'), (await db.series_logs.toArray()).reduce((n, l) => n + l.pages, 0), (await row(s.id)).chapter]).toEqual([5, 5, 215]);
  });
  it('typing a number, the newest one, a day or a link gives nothing', async () => {
    const s = await ferryman();
    await setChapter(s.id, 40.5);
    await setOut(s.id, 60);
    await setWeekday(s.id, null);
    expect(await setLink(s.id, 'https://example.org/ferryman')).toBe(true);
    expect(await setLink(s.id, 'javascript:alert(1)')).toBe(false);
    expect(await row(s.id)).toMatchObject({ chapter: 40.5, chapters_out: 60, weekday: null, link: 'https://example.org/ferryman' });
    expect([await pages(), await pointsBalance(), await db.series_logs.count()]).toEqual([0, 0, 0]);
  });
});

it('ten at once, next to a book on the go', async () => {
  const b = await addBook({ title: 'The Long Tide', pages_total: 320 });
  await startReading(b.id);
  for (let i = 0; i < 10; i++) await addSeries({ title: `Series ${i}`, kind: 'manga' });
  expect(await db.series.where('status').equals('following').count()).toBe(10);
  expect((await currentBook())?.id).toBe(b.id);
  expect(await db.books.count()).toBe(1);
});

describe('new ones', () => {
  it('by hand with a day: up to date now, one more on that day, and only one', async () => {
    const s = await addSeries({ title: 'Kite School', kind: 'manga', chapter: 14, weekday: 5 });
    await guessChapters();
    expect((await row(s.id)).chapters_out).toBe(14);
    at('2027-01-14T04:30:00Z');
    await guessChapters();
    await guessChapters();
    expect((await row(s.id)).chapters_out).toBe(15);
  });
  it('the look-up’s answer counts, one without an answer keeps what it had, one put aside is left alone', async () => {
    const [a, b, c] = [await ferryman(), await ferryman({ source_id: '8' }), await ferryman({ source_id: '9' })];
    await putAside(c.id);
    await takeNumbers([a.id, b.id], [{ id: a.id, out: 216, ended: false }]);
    expect(await row(a.id)).toMatchObject({ chapters_out: 216, out_day: DAY });
    expect(await row(b.id)).toMatchObject({ chapters_out: 214, checked_at: current.toISOString() });
    expect(await row(c.id)).toMatchObject({ status: 'aside', chapter: 213, chapters_out: 214 });
    await takeNumbers([a.id], []);
    expect((await row(a.id)).chapters_out).toBe(216);
  });
});

describe('it has ended', () => {
  it('ten points for each chapter read here, 50 at least, and only once', async () => {
    const s = await ferryman({ ended: true, chapter: 200, out: 214 });
    for (let i = 0; i < 7; i++) await readChapter(s.id);
    const had = await pointsBalance();
    expect((await finishSeries(s.id)).pts).toBe(70);
    expect((await finishSeries(s.id)).pts).toBe(0);
    await followAgain(s.id);
    expect((await finishSeries(s.id)).pts).toBe(0);
    expect(await pointsBalance()).toBe(had + 70);
    // It is no book: nothing else counts it.
    expect((await db.ledger.toArray()).filter((l) => l.kind === 'book_finished')).toEqual([]);
  });
  it('one that was taken off the shelf can’t be read', async () => {
    const s = await ferryman();
    await removeSeries(s.id);
    expect(await readChapter(s.id)).toBeNull();
    expect(await pages()).toBe(0);
  });
});

it('the habit by hand and a chapter add up', async () => {
  const s = await ferryman();
  await updateHabits({ pages_read: 4 }, { day: DAY });
  await readChapter(s.id);
  expect(await pages()).toBe(9);
});
