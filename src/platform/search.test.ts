import { describe, expect, it } from 'vitest';
import { coverUrlFor, parseIsbn, parseSearch } from './bookSearch';
import { parseGameHits, parseHltb } from './gameSearch';
import { normaliseIsbn } from './isbn';

describe('Open Library', () => {
  it('reads search hits, preferring a 13-digit ISBN and the medium cover', () => {
    const hits = parseSearch({
      docs: [
        { key: '/works/OL1W', title: ' The Long Walk Home ', author_name: ['A. Writer', 'B'], cover_i: 42, number_of_pages_median: 310.4, first_publish_year: 1999, isbn: ['000832333X', '9780261103344'] },
        { title: 'No extras' },
        { title: '' },
        { author_name: ['No title'] },
      ],
    });
    expect(hits).toEqual([
      { title: 'The Long Walk Home', author: 'A. Writer', pages: 310, year: 1999, isbn: '9780261103344', olKey: '/works/OL1W', coverUrl: 'https://covers.openlibrary.org/b/id/42-M.jpg' },
      { title: 'No extras', author: null, pages: null, year: null, isbn: null, olKey: null, coverUrl: null },
    ]);
    expect(parseSearch(null)).toEqual([]);
    expect(coverUrlFor(7, 'L')).toBe('https://covers.openlibrary.org/b/id/7-L.jpg');
  });

  it('reads an ISBN lookup, or null when the book is unknown', () => {
    const json = {
      'ISBN:9780261103344': {
        key: '/books/OL10236414M',
        title: 'The Long Walk Home',
        authors: [{ name: 'A. Writer' }],
        number_of_pages: 320,
        publish_date: 'March 2001',
        cover: { small: 's.jpg', medium: 'm.jpg' },
      },
    };
    expect(parseIsbn(json, '9780261103344')).toEqual({ title: 'The Long Walk Home', author: 'A. Writer', pages: 320, year: 2001, isbn: '9780261103344', olKey: '/books/OL10236414M', coverUrl: 'm.jpg' });
    expect(parseIsbn({}, '9780261103344')).toBeNull();
  });
});

describe('ISBN barcodes', () => {
  it('accepts valid ISBN-13 barcodes and converts ISBN-10', () => {
    expect(normaliseIsbn('9780261103344')).toBe('9780261103344');
    expect(normaliseIsbn('978-0-261-10334-4')).toBe('9780261103344');
    expect(normaliseIsbn('0261103342')).toBe('9780261103344');
    expect(normaliseIsbn('000832333x')).toBe('9780008323332');
  });

  it('rejects other barcodes and typos', () => {
    expect(normaliseIsbn('9780261103345')).toBeNull(); // wrong check digit
    expect(normaliseIsbn('5012345678900')).toBeNull(); // a grocery barcode
    expect(normaliseIsbn('0261103343')).toBeNull();
    expect(normaliseIsbn('hello')).toBeNull();
  });
});

describe('game search answers', () => {
  it('reads IGDB hits from igdb-search', () => {
    expect(parseGameHits({ results: [{ igdbId: 5, title: ' Harbour Lights ', year: 2024, coverUrl: 'c.jpg', platforms: ['PS5', 1] }, { title: 'no id' }] })).toEqual([
      { igdbId: 5, title: 'Harbour Lights', year: 2024, coverUrl: 'c.jpg', platforms: ['PS5'] },
    ]);
    expect(parseGameHits({ error: 'not_configured' })).toEqual([]);
  });

  it('takes HowLongToBeat hours only when they look real', () => {
    expect(parseHltb({ hours: 24.5, title: 'x' })).toEqual({ hltb_main_hours: 24.5, plus_hours: null, all_hours: null });
    expect(parseHltb({ hours: 24.5, plus: 40, all: 95.5 })).toEqual({ hltb_main_hours: 24.5, plus_hours: 40, all_hours: 95.5 });
    expect(parseHltb({ hours: null, reason: 'failed' })).toBeNull();
    expect(parseHltb({ hours: 0 })).toBeNull();
    expect(parseHltb('nonsense')).toBeNull();
  });
});
