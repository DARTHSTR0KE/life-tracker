// Shared bits for the Life Tracker Edge Functions.
export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

/** Reads `{ q, platform }` from a JSON body (or the query string); q is trimmed and capped. */
export async function readQuery(req: Request): Promise<{ q: string; platform: string }> {
  const url = new URL(req.url);
  let q = url.searchParams.get('q') ?? '';
  let platform = url.searchParams.get('platform') ?? '';
  if (req.method === 'POST') {
    try {
      const b = await req.json();
      if (typeof b?.q === 'string') q = b.q;
      if (typeof b?.platform === 'string') platform = b.platform;
    } catch { /* no body */ }
  }
  return { q: q.trim().slice(0, 100), platform };
}
