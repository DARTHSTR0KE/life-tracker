// What comic-search does (docs/FEATURE-COMICS.md § 21), with its fetch and clock handed in, so that
// src/data/comics.functions.test.ts can try it with made-up sites.
//
// MangaUpdates (https://api.mangaupdates.com/v1, read December 2026): no key; it wants to be named where its
// data is shown, room between requests, and answers kept. AniList stands in when it doesn't answer, for
// name, cover and country only. Comic Vine is asked only when its key is there.
export type Kind = 'manga' | 'manhwa' | 'manhua' | 'comic';
export interface Hit {
  source: 'mangaupdates' | 'anilist' | 'comicvine';
  sourceId: string;
  title: string;
  kind: Kind;
  author: string | null;
  year: number | null;
  coverUrl: string | null;
  out: number | null;
  ended: boolean;
  /** 1 Monday to 7 Sunday. */
  weekday: number | null;
}
export interface Numbers {
  id: string;
  out: number | null;
  ended: boolean | null;
}
export interface Tools {
  fetch: typeof fetch;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  comicVineKey?: string;
}

const MU = 'https://api.mangaupdates.com/v1';
/** Its rules: the app and where to reach whoever made it. Never his own address. */
export const AGENT = 'LifeTracker/1.0 (+https://github.com/DARTHSTR0KE/life-tracker)';
const headers = { 'User-Agent': AGENT, 'Content-Type': 'application/json', Accept: 'application/json' };
/** At most two a second. */
const GAP = 500;
/** Longer than this nobody waits; then it counts as no answer. */
const PATIENCE = 5_000;
const KEEP = { search: 24 * 3_600_000, series: 3 * 3_600_000 };
export const MAX = 20;
/** Not something to follow by the chapter. */
const NOT = new Set(['Novel', 'Artbook', 'Doujinshi', 'Drama CD']);
/** What the source marks as adult. */
const ADULT = ['Adult', 'Hentai', 'Smut', 'Lolicon', 'Shotacon'];

type Json = Record<string, any>;
export class Quiet extends Error {}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number.parseFloat(v) : v;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null;
};
/** Their texts come with a few HTML signs in them. */
const plain = (s: unknown): string =>
  String(s ?? '').replace(/&(amp|quot|lt|gt|#0?39|apos);/g, (_, c) => ({ amp: '&', quot: '"', lt: '<', gt: '>' })[c as string] ?? "'").trim();
const https = (u: unknown): string | null => (typeof u === 'string' && u.startsWith('https://') ? u : null);

export function comicSearch(t: Tools) {
  const kept = new Map<string, { until: number; value: Json }>();
  let free = 0;

  /** One after the other, half a second apart; what it said lately isn't asked again. */
  async function mu(path: string, body: Json | null, keep: number): Promise<Json> {
    const key = `${path} ${JSON.stringify(body)}`;
    const old = kept.get(key);
    if (old && old.until > t.now()) return old.value;
    for (let tries = 0; ; tries++) {
      const wait = free - t.now();
      if (wait > PATIENCE) throw new Quiet('busy');
      free = Math.max(free, t.now()) + GAP;
      if (wait > 0) await t.sleep(wait);
      const r = await t.fetch(`${MU}${path}`, body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers });
      if (r.status === 429 || r.status === 503) {
        const after = Number(r.headers.get('Retry-After'));
        free = Math.max(free, t.now() + (after > 0 ? after * 1000 : 60_000));
        if (tries || free - t.now() > PATIENCE) throw new Quiet(`mangaupdates_${r.status}`);
        continue;
      }
      if (!r.ok) throw new Quiet(`mangaupdates_${r.status}`);
      const value = (await r.json()) as Json;
      if (kept.size > 500) kept.clear();
      kept.set(key, { until: t.now() + keep, value });
      return value;
    }
  }

  const adult = (r: Json) => (r.genres ?? []).some((g: Json) => ADULT.includes(g?.genre));
  /** "48 Chapters (Complete)"; one that goes on in a second season isn't over. */
  const over = (r: Json) => (typeof r.completed === 'boolean' ? r.completed : null) ?? (/complete/i.test(r.status ?? '') && !/ongoing|hiatus/i.test(r.status ?? ''));
  function muHit(r: Json, ended: boolean): Hit | null {
    if (!r?.series_id || !r.title || NOT.has(r.type) || adult(r)) return null;
    const kind: Kind = r.type === 'Manhwa' ? 'manhwa' : r.type === 'Manhua' ? 'manhua' : 'manga';
    const author = (r.authors ?? []).find((a: Json) => a?.type === 'Author') ?? r.authors?.[0];
    return {
      source: 'mangaupdates', sourceId: String(r.series_id), title: plain(r.title), kind, author: author?.name ? plain(author.name) : null, year: num(Number.parseInt(r.year, 10)),
      coverUrl: https(r.image?.url?.original) ?? https(r.image?.url?.thumb), out: num(r.latest_chapter), ended, weekday: null,
    };
  }
  async function searchMu(q: string): Promise<Hit[]> {
    const ask = { search: q, stype: 'title', filter_types: [...NOT], exclude_genre: ADULT, perpage: 12 };
    const all = await mu('/series/search', ask, KEEP.search);
    if (!all.results?.length) return [];
    // The hits don't say which ones have ended; the same question for those only does.
    const done = await mu('/series/search', { ...ask, filters: ['completed'] }, KEEP.search).catch(() => ({ results: [] }) as Json);
    const ended = new Set((done.results ?? []).map((x: Json) => x.record?.series_id));
    return all.results.map((x: Json) => muHit(x.record, ended.has(x.record?.series_id))).filter(Boolean);
  }
  /** The day of the week most of its last chapters came on; half of them at least, else there is none. */
  async function weekday(id: string): Promise<number | null> {
    const r = await mu('/releases/search', { search: id, search_type: 'series', perpage: 12, orderby: 'date', asc: 'desc' }, KEEP.series).catch(() => null);
    const days = [...new Set<string>((r?.results ?? []).map((x: Json) => x.record?.release_date).filter((d: unknown) => /^\d{4}-\d\d-\d\d$/.test(String(d))))].slice(0, 8);
    if (days.length < 4) return null;
    const by = new Map<number, number>();
    for (const d of days) {
      const w = new Date(`${d}T12:00:00Z`).getUTCDay() || 7;
      by.set(w, (by.get(w) ?? 0) + 1);
    }
    const [day, n] = [...by].sort((a, b) => b[1] - a[1])[0];
    return n * 2 >= days.length ? day : null;
  }

  async function searchAniList(q: string): Promise<Hit[]> {
    const query = 'query($q:String){Page(perPage:12){media(search:$q,type:MANGA,isAdult:false,format_not_in:[NOVEL]){id title{english romaji} countryOfOrigin coverImage{large} startDate{year}}}}';
    const r = await t.fetch('https://graphql.anilist.co', { method: 'POST', headers, body: JSON.stringify({ query, variables: { q } }) });
    if (!r.ok) throw new Quiet(`anilist_${r.status}`);
    const rows = ((await r.json()) as Json).data?.Page?.media ?? [];
    return rows.map((m: Json): Hit => ({
      source: 'anilist', sourceId: String(m.id), title: m.title?.english ?? m.title?.romaji ?? '', kind: m.countryOfOrigin === 'KR' ? 'manhwa' : ['CN', 'TW', 'HK'].includes(m.countryOfOrigin) ? 'manhua' : 'manga',
      author: null, year: num(m.startDate?.year), coverUrl: https(m.coverImage?.large), out: null, ended: false, weekday: null,
    })).filter((h: Hit) => h.title);
  }

  async function vine(path: string, params: Record<string, string>): Promise<any> {
    const url = `https://comicvine.gamespot.com/api/${path}/?${new URLSearchParams({ ...params, api_key: t.comicVineKey!, format: 'json' })}`;
    const r = await t.fetch(url, { headers });
    const b = r.ok ? ((await r.json()) as Json) : null;
    if (b?.status_code !== 1) throw new Quiet(`comicvine_${r.status}`);
    return b.results;
  }
  const vineHit = (v: Json): Hit => ({
    source: 'comicvine', sourceId: String(v.id), title: plain(v.name), kind: 'comic', author: v.publisher?.name ? plain(v.publisher.name) : null, year: num(v.start_year),
    coverUrl: https(v.image?.medium_url), out: num(v.last_issue?.issue_number) ?? num(v.count_of_issues), ended: false, weekday: null,
  });
  const VINE = 'id,name,publisher,start_year,image,count_of_issues,last_issue';
  /** Not there without its key, and no reason to say anything when it doesn't answer. */
  const searchVine = async (q: string): Promise<Hit[]> => {
    if (!t.comicVineKey) return [];
    return vine('search', { query: q, resources: 'volume', limit: '8', field_list: VINE }).then((rows) => (rows as Json[]).filter((v) => v.id && v.name).map(vineHit)).catch(() => []);
  };

  return {
    async search(q: string): Promise<Hit[]> {
      const [first, comics] = await Promise.all([searchMu(q).catch(() => searchAniList(q)).catch((e) => e as Error), searchVine(q)]);
      if (first instanceof Error && !comics.length) throw first;
      return [...(first instanceof Error ? [] : first), ...comics];
    },
    /** One he picked: who made it, whether it has ended, and the day its chapters come on. */
    async about(source: string, id: string): Promise<Hit | null> {
      if (!/^\d{1,20}$/.test(id)) return null;
      if (source === 'comicvine') return t.comicVineKey ? vineHit(await vine(`volume/4050-${id}`, { field_list: VINE })) : null;
      if (source !== 'mangaupdates') return null;
      const r = await mu(`/series/${id}`, null, KEEP.series);
      const hit = muHit(r, over(r));
      return hit && { ...hit, weekday: hit.ended ? null : await weekday(id) };
    },
    /** The newest one of each. What doesn't answer is left out, and what was known stays. */
    async check(list: { id: string; source: string; sourceId: string }[]): Promise<Numbers[]> {
      const out: Numbers[] = [];
      for (const s of list.slice(0, MAX)) {
        if (!/^\d{1,20}$/.test(s.sourceId)) continue;
        try {
          if (s.source === 'mangaupdates') {
            const r = await mu(`/series/${s.sourceId}`, null, KEEP.series);
            out.push({ id: s.id, out: num(r.latest_chapter), ended: over(r) });
          } else if (s.source === 'comicvine' && t.comicVineKey) {
            out.push({ id: s.id, out: vineHit(await vine(`volume/4050-${s.sourceId}`, { field_list: VINE })).out, ended: null });
          }
        } catch (e) {
          // It asked for quiet: the rest another time.
          if (e instanceof Quiet && e.message === 'busy') break;
        }
      }
      return out;
    },
  };
}
