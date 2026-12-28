// comic-search: manga, manhwa and manhua from MangaUpdates (AniList when it doesn't answer), other comics
// from Comic Vine when the secret COMIC_VINE_KEY is there. Needs a signed-in user, like igdb-search.
// Body: { q } → { results: Hit[] }; { about: { source, id } } → { result: Hit | null };
// { check: [{ id, source, sourceId }] } (at most 20) → { numbers: [{ id, out, ended }] }.
import { comicSearch, MAX } from '../_shared/comics.ts';
import { cors, json } from '../_shared/http.ts';

const sites = comicSearch({
  fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(8_000) }),
  now: () => Date.now(),
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  comicVineKey: Deno.env.get('COMIC_VINE_KEY') || undefined,
});
const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const b = await req.json().catch(() => ({}));
  try {
    if (Array.isArray(b?.check)) {
      const list = b.check.slice(0, MAX).map((s: Record<string, unknown>) => ({ id: text(s?.id, 40), source: text(s?.source, 20), sourceId: text(s?.sourceId, 20) }));
      return json({ numbers: await sites.check(list) });
    }
    if (b?.about) return json({ result: await sites.about(text(b.about.source, 20), text(b.about.id, 20)) });
    const q = text(b?.q, 100);
    return json({ results: q.length < 2 ? [] : await sites.search(q) });
  } catch (e) {
    // The address of Comic Vine has its key in it: only our own words go out.
    return json({ error: 'failed', detail: /^[a-z]+(_\d+)?$/.test((e as Error)?.message ?? '') ? (e as Error).message : 'no answer' }, 502);
  }
});
