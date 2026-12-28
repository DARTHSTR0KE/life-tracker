import { describe, expect, it } from 'vitest';
import { askAgain, canRead, chapterPages, comicNews, guessOut, heard, inShelfOrder, nextChapter, nextOn, pageWords, parseChapter, safeLink, seriesFinishPoints, seriesLine, sourcePage, waiting, withoutComics, type Followed } from './comics';

// A Thursday.
const DAY = '2026-12-17';
const s = (o: Partial<Followed> = {}): Followed => ({ kind: 'manhwa', status: 'following', chapter: 213, chapters_out: 214, source_out: 214, out_day: '2026-12-15', weekday: 2, ended: false, ...o });
const byHand = (o: Partial<Followed> = {}) => s({ chapter: 14, chapters_out: 14, source_out: null, out_day: '2026-12-11', weekday: 5, ...o });

describe('what is next', () => {
  it('goes to the next whole chapter, also from a half one', () => {
    expect(nextChapter(s())).toBe(214);
    expect(nextChapter(s({ chapter: 12.5, chapters_out: 14 }))).toBe(13);
    expect(nextChapter(s({ chapter: 12, chapters_out: 12.5 }))).toBe(12.5);
    expect(nextChapter(s({ chapter: 12, chapters_out: null }))).toBe(13);
  });
  it('counts what waits only to choose the words', () => {
    expect([waiting(s()), waiting(s({ chapter: 214 })), waiting(s({ chapter: 220 })), waiting(s({ chapters_out: null })), waiting(s({ chapter: 12, chapters_out: 13.5 }))]).toEqual([1, 0, 0, 0, 2]);
  });
  it('one whose newest nobody knows can always be read on', () => {
    expect(canRead(s({ chapters_out: null, source_out: null }))).toBe(true);
    expect(canRead(s({ chapter: 214 }))).toBe(false);
    expect(canRead(s({ status: 'aside' }))).toBe(false);
  });
  it('reads a number as he types it', () => {
    expect(['12', '12.5', '12,5', ' 7 ', '12.55', '', 'x', '-3'].map(parseChapter)).toEqual([12, 12.5, 12.5, 7, 12.6, null, null, null]);
  });
});

describe('the line under the name', () => {
  it('is out, are out, is next, up to date', () => {
    expect(seriesLine(s(), DAY)).toBe('Chapter 214 is out');
    expect(seriesLine(s({ chapter: 86, chapters_out: 89 }), DAY)).toBe('Chapters 87 to 89 are out');
    expect(seriesLine(s({ chapter: 86, chapters_out: 95 }), DAY)).toBe('Chapters 87 to 95 are out');
    expect(seriesLine(s({ chapter: 86, chapters_out: 96 }), DAY)).toBe('Chapter 87 is next');
    expect(seriesLine(s({ chapter: 214, weekday: 3 }), DAY)).toBe('Up to date. Next on Wednesday');
    expect(seriesLine(s({ chapter: 214, weekday: 4 }), DAY)).toBe('Up to date. Next one today');
    expect(seriesLine(s({ chapter: 214, weekday: null }), DAY)).toBe('Up to date');
  });
  it('comics have issues, one by its weekday should be out, one that ended has no news', () => {
    expect(seriesLine(s({ kind: 'comic', chapter: 11, chapters_out: 12 }), DAY)).toBe('Issue 12 is out');
    expect(seriesLine(byHand({ chapters_out: 15, out_day: '2026-12-11' }), DAY)).toBe('Chapter 15 should be out');
    expect(seriesLine(s({ chapter: 3, chapters_out: 5, ended: true }), DAY)).toBe('Chapter 4 is next');
    expect(seriesLine(s({ chapter: 5, chapters_out: 5, ended: true }), DAY)).toBe('You have read all of it');
    expect(seriesLine(s({ chapter: 5, chapters_out: null, source_out: null }), DAY)).toBe('Chapter 6 is next');
  });
  it('on its page', () => {
    expect(pageWords(s(), DAY, true)).toEqual({ line: 'Chapter 214 is next', say: 'It came out on Tuesday. About five minutes.' });
    // Seen on Thursday, but it comes on Tuesdays.
    expect(pageWords(s({ out_day: DAY }), DAY, true).say).toBe('It came out on Tuesday. About five minutes.');
    expect(pageWords(s({ out_day: '2026-12-01' }), DAY, true).say).toBe('About five minutes.');
    expect(pageWords(s({ chapter: 86, chapters_out: 89 }), DAY, true)).toEqual({ line: 'Chapter 87 is next', say: '3 are out. One is enough for tonight.' });
    expect(pageWords(s({ chapter: 86, chapters_out: 120 }), DAY, false).say).toBe('One is enough for today.');
    expect(pageWords(s({ kind: 'comic', chapter: 12, chapters_out: 12, weekday: 3 }), DAY, true)).toEqual({ line: 'Up to date', say: 'The next one comes on Wednesday.' });
    expect(pageWords(byHand({ chapters_out: 15, out_day: '2026-12-11' }), DAY, true).say).toBe('It should have come out on Friday. About five minutes.');
  });
  it('what is new first, then by the next day', () => {
    const at = (title: string, o: Partial<Followed>) => ({ ...s(o), title });
    const list = [at('Friday', { chapter: 214, weekday: 5 }), at('Older', { out_day: '2026-12-10' }), at('No day', { chapter: 214, weekday: null }), at('Unknown', { chapters_out: null, source_out: null }), at('Newer', {}), at('Today', { chapter: 214, weekday: 4 })];
    expect(inShelfOrder(list, DAY).map((x) => x.title)).toEqual(['Newer', 'Older', 'Unknown', 'Today', 'Friday', 'No day']);
  });
});

describe('new ones', () => {
  it('by hand: one more on its weekday, and only while he is up to date', () => {
    expect(guessOut(byHand(), DAY)).toBeNull();
    expect(guessOut(byHand(), '2026-12-18')).toEqual({ chapters_out: 15, out_day: '2026-12-18' });
    // Four weeks away: still only one.
    expect(guessOut(byHand(), '2027-01-14')).toEqual({ chapters_out: 15, out_day: '2027-01-08' });
    expect(guessOut(byHand({ chapters_out: 15, out_day: '2026-12-18' }), '2027-01-14')).toBeNull();
    expect(guessOut(byHand({ status: 'aside' }), '2027-01-14')).toBeNull();
    expect(guessOut(byHand({ ended: true }), '2027-01-14')).toBeNull();
    expect(guessOut(byHand({ weekday: null }), '2027-01-14')).toBeNull();
    // The look-up knows it: then only what it says counts.
    expect(guessOut(byHand({ source_out: 14 }), '2027-01-14')).toBeNull();
  });
  it('from the look-up: a higher number counts, a lower one never', () => {
    expect(heard(s(), { out: 215, ended: false }, DAY)).toEqual({ source_out: 215, chapters_out: 215, out_day: DAY });
    expect(heard(s(), { out: 214, ended: false }, DAY)).toEqual({});
    expect(heard(s(), { out: 100, ended: null }, DAY)).toEqual({});
    expect(heard(s(), { out: null, ended: true }, DAY)).toEqual({ ended: true });
  });
  it('what he set himself holds until the look-up has a higher one', () => {
    expect(heard(s({ chapters_out: 210 }), { out: 214, ended: false }, DAY)).toEqual({});
    expect(heard(s({ chapters_out: 210 }), { out: 215, ended: false }, DAY)).toMatchObject({ chapters_out: 215 });
    expect(heard(s({ chapters_out: 220 }), { out: 215, ended: false }, DAY)).toEqual({ source_out: 215 });
  });
  it('asks at most every six hours, and never for one put aside', () => {
    const at = Date.parse('2026-12-17T10:00:00Z');
    const x = { status: 'following' as const, source: 'mangaupdates', checked_at: '2026-12-17T03:59:00Z' };
    expect([askAgain(x, at), askAgain({ ...x, checked_at: '2026-12-17T04:01:00Z' }, at), askAgain({ ...x, checked_at: null }, at), askAgain({ ...x, status: 'aside' }, at), askAgain({ ...x, source: null }, at), askAgain({ ...x, source: 'anilist' }, at)]).toEqual([true, false, true, false, false, false]);
  });
  it('its next day', () => {
    expect([nextOn(s({ weekday: 4 }), DAY), nextOn(s({ weekday: 4, out_day: DAY }), DAY), nextOn(s({ weekday: 3 }), DAY), nextOn(s({ weekday: null }), DAY)]).toEqual([DAY, '2026-12-24', '2026-12-23', null]);
  });
});

describe('what it counts for', () => {
  it('a chapter is five pages, an issue ten', () => expect([chapterPages('manga'), chapterPages('manhwa'), chapterPages('manhua'), chapterPages('comic')]).toEqual([5, 5, 5, 10]));
  it('finished: ten for each read here, 50 to 500', () => expect([0, 4, 5, 31, 50, 400].map(seriesFinishPoints)).toEqual([50, 50, 50, 310, 500, 500]));
  it('its pages are not pages of books', () => {
    const logs = [{ day: 'a', pages: 15 }, { day: 'b', pages: 10 }];
    expect(withoutComics(logs, [{ day: 'a', pages: 5 }, { day: 'b', pages: 5 }, { day: 'b', pages: 10 }])).toEqual([{ day: 'a', pages: 10 }, { day: 'b', pages: 0 }]);
    expect(withoutComics(logs, [])).toEqual(logs);
  });
});

it('only a safe address of his own opens', () => {
  expect(['https://example.org/read/1', 'http://example.org', 'javascript:alert(1)', 'example.org', 'https://me:pw@example.org', 'https://x'].map(safeLink)).toEqual(['https://example.org/read/1', null, null, null, null, null]);
});

it('a page to thank the source on', () => {
  expect([sourcePage({ source: 'mangaupdates', source_id: '1296' }), sourcePage({ source: 'mangaupdates', source_id: 'x/y' }), sourcePage({ source: null, source_id: null })]).toEqual([{ name: 'MangaUpdates', url: 'https://www.mangaupdates.com/series/100' }, null, null]);
});

describe('telling him', () => {
  const t = (id: string, title: string, o: Partial<Followed> = {}, tell = true) => ({ ...s({ out_day: DAY, ...o }), id, title, tell });
  it('one, or all of the day together', () => {
    expect(comicNews([t('a', 'The Last Ferryman')], DAY, 0)).toEqual([{ day: DAY, ids: ['a'], title: 'Chapter 214 is out', body: 'The Last Ferryman. About five minutes.' }]);
    expect(comicNews([t('b', 'The Last Ferryman'), t('a', 'Kite School')], DAY, 0)[0]).toMatchObject({ title: 'Two new chapters', body: 'Kite School and The Last Ferryman.' });
    expect(comicNews(['A', 'B', 'C', 'D'].map((x) => t(x, x)), DAY, 0)[0].body).toBe('A, B and 2 more.');
  });
  it('nothing he didn’t ask for, nothing old, nothing he has read', () => {
    expect(comicNews([t('a', 'A', {}, false), t('b', 'B', { out_day: '2026-12-15' }), t('c', 'C', { chapter: 214 }), t('d', 'D', { status: 'aside' })], DAY, 0)).toEqual([]);
  });
  it('knows the evening ahead for one that goes by its weekday', () => {
    expect(comicNews([{ ...byHand(), id: 'k', title: 'Kite School', tell: true }], DAY)).toEqual([{ day: '2026-12-18', ids: ['k'], title: 'Chapter 15 should be out', body: 'Kite School. About five minutes.' }]);
  });
});
