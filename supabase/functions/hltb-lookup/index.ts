// hltb-lookup: HowLongToBeat main-story hours for a game title.
// HowLongToBeat has no official API: this reads the same search the website uses, which changes
// from time to time. Any failure answers { hours: null, reason } with status 200, so the app
// simply asks for the hours by hand. Body: { q: string }. Answer: { hours, title, reason? }.
import { cors, json, readQuery } from '../_shared/http.ts';

const BASE = 'https://howlongtobeat.com';
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

/** Finds the search path the site's own script calls, e.g. "/api/seek/abc123". */
async function searchPath(): Promise<string> {
  const home = await (await fetch(BASE, { headers: { 'User-Agent': UA, Referer: BASE } })).text();
  const scripts = [...home.matchAll(/src="([^"]*\/_next\/static\/chunks\/pages\/_app-[^"]+\.js)"/g)].map((m) => m[1]);
  for (const s of scripts) {
    const js = await (await fetch(s.startsWith('http') ? s : BASE + s, { headers: { 'User-Agent': UA, Referer: BASE } })).text();
    const joined = js.match(/fetch\(\s*["'](\/api\/\w+\/)["']((?:\s*\.concat\(\s*["'][^"']*["']\s*\))+)/);
    if (joined) return joined[1] + [...joined[2].matchAll(/["']([^"']*)["']/g)].map((m) => m[1]).join('');
    const plain = js.match(/["'](\/api\/(?:search|seek|find|lookup|locate)\/[a-zA-Z0-9]+)["']/);
    if (plain) return plain[1];
  }
  return '/api/search';
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const { q } = await readQuery(req);
  if (q.length < 2) return json({ hours: null, title: null, reason: 'empty' });
  try {
    const path = await searchPath();
    const body = {
      searchType: 'games',
      searchTerms: q.split(/\s+/),
      searchPage: 1,
      size: 10,
      searchOptions: {
        games: { userId: 0, platform: '', sortCategory: 'popular', rangeCategory: 'main', rangeTime: { min: null, max: null }, gameplay: { perspective: '', flow: '', genre: '', difficulty: '' }, rangeYear: { min: '', max: '' }, modifier: '' },
        users: { sortCategory: 'postcount' }, lists: { sortCategory: 'follows' }, filter: '', sort: 0, randomizer: 0,
      },
      useCache: true,
    };
    const r = await fetch(BASE + path, {
      method: 'POST',
      headers: { 'User-Agent': UA, Referer: BASE + '/', Origin: BASE, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) return json({ hours: null, title: null, reason: `hltb_${r.status}` });
    const rows = ((await r.json())?.data ?? []) as Array<Record<string, any>>;
    const want = norm(q);
    const best = rows.find((g) => norm(g.game_name ?? '') === want) ?? rows[0];
    const seconds = best?.comp_main || best?.comp_plus || 0;
    if (!best || !seconds) return json({ hours: null, title: best?.game_name ?? null, reason: 'not_found' });
    return json({ hours: Math.round((seconds / 3600) * 2) / 2, title: best.game_name });
  } catch (e) {
    return json({ hours: null, title: null, reason: 'failed', detail: String(e).slice(0, 200) });
  }
});
