// hltb-lookup: HowLongToBeat's three lengths for a game title: the story, with extras, everything.
// HowLongToBeat has no official API: this uses the same search the website uses (Dec 2026:
// GET /api/search/site/init for a short-lived token, then POST /api/search/site with it). It
// changes from time to time, so any failure answers { hours: null, reason } with status 200 and
// the app simply asks for the hours by hand. Body: { q: string }. Answer: { hours, plus, all, title, reason? }
// (`hours`: the story; an older app reads only that).
import { cors, json, readQuery } from '../_shared/http.ts';

const BASE = 'https://howlongtobeat.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const base = { 'User-Agent': UA, Referer: BASE + '/' };

interface Session {
  token: string;
  hpKey?: string;
  hpVal?: string;
}

/** A search token. Tokens are short-lived and tied to this IP and User-Agent. */
async function session(): Promise<Session | null> {
  const r = await fetch(`${BASE}/api/search/site/init?t=${Date.now()}`, { headers: base });
  if (!r.ok) return null;
  const d = await r.json().catch(() => null);
  return d?.token ? { token: d.token, hpKey: d.hpKey, hpVal: d.hpVal } : null;
}

function searchBody(q: string) {
  return {
    searchType: 'games',
    searchTerms: q.split(/\s+/),
    searchPage: 1,
    size: 10,
    searchOptions: {
      games: {
        userId: 0,
        platform: '',
        sortCategory: 'popular',
        rangeCategory: 'main',
        rangeTime: { min: null, max: null },
        gameplay: { perspective: '', flow: '', genre: '', difficulty: '' },
        rangeYear: { min: '', max: '' },
        modifier: '',
      },
      users: { sortCategory: 'postcount' },
      lists: { sortCategory: 'follows' },
      filter: '',
      sort: 0,
      randomizer: 0,
    },
    useCache: true,
  };
}

function search(q: string, s: Session) {
  const headers: Record<string, string> = { ...base, Origin: BASE, 'Content-Type': 'application/json', 'x-auth-token': s.token };
  let body: Record<string, unknown> = searchBody(q);
  // Some days the site also hands out a key/value pair it expects back (header and body).
  if (s.hpKey && s.hpVal) {
    headers['x-hp-key'] = s.hpKey;
    headers['x-hp-val'] = s.hpVal;
    body = { ...body, [s.hpKey]: s.hpVal };
  }
  return fetch(`${BASE}/api/search/site`, { method: 'POST', headers, body: JSON.stringify(body) });
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const { q } = await readQuery(req);
  if (q.length < 2) return json({ hours: null, title: null, reason: 'empty' });
  try {
    let s = await session();
    if (!s) return json({ hours: null, title: null, reason: 'hltb_init' });
    let r = await search(q, s);
    if (r.status === 403) {
      // A revoked or stale token: get a fresh one and try once more, as the site does.
      s = await session();
      if (!s) return json({ hours: null, title: null, reason: 'hltb_init' });
      r = await search(q, s);
    }
    if (!r.ok) return json({ hours: null, title: null, reason: `hltb_${r.status}` });
    const rows = ((await r.json())?.data ?? []) as Array<Record<string, any>>;
    const want = norm(q);
    const best = rows.find((g) => norm(g.game_name ?? '') === want) ?? rows[0];
    // In seconds; 0: nobody has said it.
    const half = (seconds: unknown) => (Number(seconds) > 0 ? Math.round((Number(seconds) / 3600) * 2) / 2 : null);
    const [main, plus, all] = [half(best?.comp_main), half(best?.comp_plus), half(best?.comp_100)];
    if (!best || !(main || plus)) return json({ hours: null, title: best?.game_name ?? null, reason: 'not_found' });
    return json({ hours: main ?? plus, plus, all, title: best.game_name });
  } catch (e) {
    return json({ hours: null, title: null, reason: 'failed', detail: String(e).slice(0, 200) });
  }
});
