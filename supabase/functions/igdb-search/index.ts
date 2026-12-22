// igdb-search: search IGDB for games (PS5 first). Twitch credentials stay on the server.
// Secrets: TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET. Body: { q: string, platform?: 'ps5' | 'any' }.
// Answer: { results: [{ igdbId, title, year, coverUrl, platforms }] } or { error }.
import { cors, json, readQuery } from '../_shared/http.ts';

const PS5 = 167;
let token: { value: string; until: number } | null = null;

async function appToken(id: string, secret: string): Promise<string> {
  if (token && token.until > Date.now() + 60_000) return token.value;
  const r = await fetch(`https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(id)}&client_secret=${encodeURIComponent(secret)}&grant_type=client_credentials`, { method: 'POST' });
  if (!r.ok) throw new Error(`twitch ${r.status}`);
  const b = await r.json();
  token = { value: b.access_token, until: Date.now() + (b.expires_in ?? 3600) * 1000 };
  return token.value;
}

/** IGDB's query language: escape quotes and backslashes in the search text. */
const quote = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const id = Deno.env.get('TWITCH_CLIENT_ID');
  const secret = Deno.env.get('TWITCH_CLIENT_SECRET');
  if (!id || !secret) return json({ error: 'not_configured' }, 503);
  const { q, platform } = await readQuery(req);
  if (q.length < 2) return json({ results: [] });
  try {
    const where = platform === 'any' ? 'where version_parent = null;' : `where platforms = (${PS5}) & version_parent = null;`;
    const body = `search "${quote(q)}"; fields name,first_release_date,cover.image_id,platforms.abbreviation; ${where} limit 12;`;
    const r = await fetch('https://api.igdb.com/v4/games', {
      method: 'POST',
      headers: { 'Client-ID': id, Authorization: `Bearer ${await appToken(id, secret)}`, 'Content-Type': 'text/plain' },
      body,
    });
    if (r.status === 401) token = null;
    if (!r.ok) return json({ error: `igdb_${r.status}` }, 502);
    const rows = (await r.json()) as Array<Record<string, any>>;
    const results = rows.map((g) => ({
      igdbId: g.id,
      title: g.name,
      year: g.first_release_date ? new Date(g.first_release_date * 1000).getUTCFullYear() : null,
      coverUrl: g.cover?.image_id ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg` : null,
      platforms: (g.platforms ?? []).map((p: any) => p.abbreviation).filter(Boolean),
    }));
    return json({ results });
  } catch (e) {
    return json({ error: 'failed', detail: String(e).slice(0, 200) }, 502);
  }
});
