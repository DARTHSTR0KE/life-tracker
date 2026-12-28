// comic-search (supabase/functions), with made-up sites (docs/FEATURE-COMICS.md § 21).
import { beforeEach, describe, expect, it } from 'vitest';
import { AGENT, comicSearch } from '../../supabase/functions/_shared/comics.ts';

type Asked = { url: URL; body: any; agent: string | null; at: number };
let asked: Asked[];
let clock: number;
let site: (a: Asked) => Response | undefined;
const ok = (b: unknown) => new Response(JSON.stringify(b));
const make = (comicVineKey?: string) =>
  comicSearch({
    now: () => clock,
    sleep: async (ms) => void (clock += ms),
    fetch: (async (url: string, init?: RequestInit) => {
      const a = { url: new URL(url), body: init?.body ? JSON.parse(String(init.body)) : null, agent: new Headers(init?.headers).get('User-Agent'), at: clock };
      asked.push(a);
      return site(a) ?? new Response('', { status: 500 });
    }) as typeof fetch,
    comicVineKey,
  });
const record = (o: object = {}) => ({ series_id: 7, title: 'The Last &quot;Ferryman&quot;', type: 'Manhwa', year: '2021', latest_chapter: 214, image: { url: { original: 'https://cdn.example/7.jpg' } }, genres: [{ genre: 'Drama' }], ...o });
beforeEach(() => {
  asked = [];
  clock = Date.parse('2026-12-28T05:00:00Z');
});

describe('looking up a name', () => {
  it('gives what MangaUpdates knows, without novels and adult ones, and says who asks', async () => {
    site = (a) =>
      ok({ results: (a.body.filters ? [record({ series_id: 8 })] : [record(), record({ series_id: 8, title: 'Kite School', type: 'Manga', latest_chapter: 48 }), record({ series_id: 9, type: 'Novel' }), record({ series_id: 10, genres: [{ genre: 'Smut' }] }), record({ series_id: 11, type: 'French' })]).map((r) => ({ record: r })) });
    const hits = await make().search('ferry');
    expect(hits.map((h) => [h.sourceId, h.title, h.kind, h.out, h.ended])).toEqual([['7', 'The Last "Ferryman"', 'manhwa', 214, false], ['8', 'Kite School', 'manga', 48, true], ['11', 'The Last "Ferryman"', 'manga', 214, false]]);
    expect(asked.every((a) => a.agent === AGENT && !a.agent.includes('@'))).toBe(true);
    expect(asked[0].body.exclude_genre).toContain('Adult');
  });
  it('asks at most twice a second, and not again for what it knows', async () => {
    site = () => ok({ results: [{ record: record() }] });
    const s = make();
    await s.search('ferry');
    expect(asked[1].at - asked[0].at).toBeGreaterThanOrEqual(500);
    await s.search('ferry');
    expect(asked).toHaveLength(2);
  });
  it('AniList stands in, for name, cover and country only', async () => {
    site = (a) => (a.url.hostname === 'graphql.anilist.co' ? ok({ data: { Page: { media: [{ id: 5, title: { english: null, romaji: 'Kite School' }, countryOfOrigin: 'KR', coverImage: { large: 'https://x.example/5.jpg' }, chapters: 99, status: 'FINISHED' }] } } }) : new Response('', { status: 500 }));
    expect(await make().search('kite')).toEqual([{ source: 'anilist', sourceId: '5', title: 'Kite School', kind: 'manhwa', author: null, year: null, coverUrl: 'https://x.example/5.jpg', out: null, ended: false, weekday: null }]);
  });
  it('nobody answers: it says so, and the app lets him type it in', async () => {
    site = () => undefined;
    await expect(make().search('kite')).rejects.toThrow('anilist_500');
  });
  it('Comic Vine only with its key', async () => {
    site = (a) => (a.url.hostname === 'comicvine.gamespot.com' ? ok({ status_code: 1, results: [{ id: 3, name: 'Captain Monsoon', publisher: { name: 'Made Up' }, start_year: '2024', count_of_issues: 13, last_issue: { issue_number: '12' } }] }) : ok({ results: [] }));
    expect(await make().search('monsoon')).toEqual([]);
    expect(asked.some((a) => a.url.hostname.includes('comicvine'))).toBe(false);
    expect(await make('made-up').search('monsoon')).toMatchObject([{ source: 'comicvine', kind: 'comic', title: 'Captain Monsoon', out: 12, year: 2024 }]);
  });
});

describe('one he picked', () => {
  const days = (...d: string[]) => ok({ results: d.map((release_date) => ({ record: { release_date } })) });
  const about = (last: Response, o: object = {}) => {
    site = (a) => (a.url.pathname.includes('/releases/') ? last : ok(record({ status: '214 Chapters (Ongoing)', completed: false, authors: [{ name: 'Art', type: 'Artist' }, { name: 'Pen', type: 'Author' }], ...o })));
    return make().about('mangaupdates', '7');
  };
  it('says who made it and the day most of the last ones came on', async () => {
    expect(await about(days('2026-12-22', '2026-12-15', '2026-12-08', '2026-12-08', '2026-11-30'))).toMatchObject({ author: 'Pen', weekday: 2, ended: false });
  });
  it('no day when they came as they liked, too few are known, or it has ended', async () => {
    expect((await about(days('2026-12-21', '2026-12-15', '2026-12-09', '2026-12-04')))?.weekday).toBeNull();
    expect((await about(days('2026-12-22', '2026-12-15')))?.weekday).toBeNull();
    expect(await about(days('2026-12-22', '2026-12-15', '2026-12-08', '2026-12-01'), { completed: true })).toMatchObject({ weekday: null, ended: true });
  });
  it('only a number is an id', async () => {
    site = () => ok(record());
    expect(await make().about('mangaupdates', '7/../x')).toBeNull();
    expect(asked).toEqual([]);
  });
});

describe('new chapters', () => {
  const list = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, source: 'mangaupdates', sourceId: `${i + 1}` }));
  it('one after the other, at most twenty, and one that fails is left out', async () => {
    site = (a) => (a.url.pathname.endsWith('/2') ? undefined : ok(record({ completed: false })));
    const got = await make().check(list(25));
    expect(got).toHaveLength(19);
    expect(got[0]).toEqual({ id: 's0', out: 214, ended: false });
    expect(asked).toHaveLength(20);
    expect(asked[19].at - asked[0].at).toBeGreaterThanOrEqual(19 * 500);
  });
  it('waits as long as the site asks, and stops when that is long', async () => {
    let n = 0;
    site = () => (n++ ? ok(record()) : new Response('', { status: 429, headers: { 'Retry-After': '2' } }));
    expect(await make().check(list(1))).toHaveLength(1);
    expect(asked[1].at - asked[0].at).toBeGreaterThanOrEqual(2000);
    asked = [];
    site = () => new Response('', { status: 429, headers: { 'Retry-After': '120' } });
    expect(await make().check(list(5))).toEqual([]);
    expect(asked).toHaveLength(1);
  });
});
