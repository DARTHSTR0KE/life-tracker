// What the functions `wake`, `live` and `answer` do (docs/FEATURE-ROUND-3.md § 12). No Deno in here, so
// src/data/live.functions.test.ts runs it with a made-up phone.
import { readAccount, send } from './fcm.ts';
import { cors, json } from './http.ts';

export interface Deps {
  url: string;
  /** The key that may read every row. Only ever in these functions. */
  key: string;
  /** The secret FCM_SERVICE_ACCOUNT, as it is. */
  account: string | undefined;
  fetch: typeof fetch;
  wait: (ms: number) => Promise<void>;
  now: () => number;
}
/** Changes this close together are one message; what is not urgent goes at most this often. */
export const JOIN_MS = 2_000;
export const CALM_MS = 5 * 60_000;
const MOST = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (x: unknown): x is string => typeof x === 'string' && UUID.test(x);

/** The rows, as the functions may see them. */
async function rows<T>(d: Deps, method: string, path: string, body?: unknown, prefer = 'return=representation'): Promise<T[]> {
  const r = await d.fetch(`${d.url}/rest/v1/${path}`, {
    method,
    headers: { apikey: d.key, 'Content-Type': 'application/json', Prefer: prefer, ...(d.key.startsWith('sb_') ? {} : { Authorization: `Bearer ${d.key}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`rows ${r.status}`);
  const text = await r.text();
  return text ? (JSON.parse(text) as T[]) : [];
}
const read = async (req: Request): Promise<Record<string, unknown>> => {
  const b = await req.json().catch(() => null);
  return b && typeof b === 'object' ? (b as Record<string, unknown>) : {};
};
/** Never what went wrong inside, only that it did. */
const guard = (f: (req: Request, d: Deps) => Promise<Response>) => async (req: Request, d: Deps): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'post' }, 405);
  try {
    return await f(req, d);
  } catch (e) {
    return json({ error: e instanceof Error && /^rows \d+$/.test(e.message) ? e.message : 'failed' }, 502);
  }
};

const hex = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** The phone shows its own key; null: not one of his. */
async function phoneOf(req: Request, d: Deps): Promise<{ id: string; user_id: string } | null> {
  const id = req.headers.get('x-device');
  const key = req.headers.get('x-key') ?? '';
  if (!isId(id) || key.length < 32 || key.length > 200) return null;
  const [row] = await rows<{ id: string; user_id: string; key_hash: string }>(d, 'GET', `devices?id=eq.${id}&select=id,user_id,key_hash`);
  const hash = await hex(key);
  let same = row?.key_hash.length === hash.length ? 0 : 1;
  for (let i = 0; i < hash.length; i++) same |= hash.charCodeAt(i) ^ (row?.key_hash.charCodeAt(i) ?? 0);
  return row && same === 0 ? { id: row.id, user_id: row.user_id } : null;
}
/** The signed-in person, asked from Supabase itself. */
async function personOf(req: Request, d: Deps): Promise<string | null> {
  const token = req.headers.get('authorization');
  if (!token) return null;
  const r = await d.fetch(`${d.url}/auth/v1/user`, { headers: { apikey: d.key, Authorization: token } });
  const u = r.ok ? await r.json() : null;
  return isId(u?.id) ? u.id : null;
}

interface Asked {
  asked: string | null;
  urgent_at: string | null;
  woke_at: string | null;
}
/**
 * From the app that changed something: { device?, urgent?, test? }. Tells his other phones to look.
 * `test`: his own phone asks whether it can be reached ("Buzz my watch now").
 */
export const wake = guard(async (req, d) => {
  const me = await personOf(req, d);
  if (!me) return json({ error: 'who' }, 401);
  const b = await read(req);
  const account = readAccount(d.account);
  if (!account) return json({ set: false, sent: 0 });
  const test = b.test === true;
  if (!test) {
    const mine = crypto.randomUUID();
    const t = new Date(d.now()).toISOString();
    if (!(await rows(d, 'PATCH', `live?user_id=eq.${me}&select=user_id`, { asked: mine, ...(b.urgent === true ? { urgent_at: t } : {}) })).length) return json({ set: true, sent: 0 });
    await d.wait(JOIN_MS);
    const [row] = await rows<Asked>(d, 'GET', `live?user_id=eq.${me}&select=asked,urgent_at,woke_at`);
    // Someone asked after this: that one sends for both.
    if (!row || row.asked !== mine) return json({ set: true, sent: 0, joined: true });
    const woke = Date.parse(row.woke_at ?? '') || 0;
    // Also what the ones before it asked for and left to this one.
    b.urgent = b.urgent === true || (Date.parse(row.urgent_at ?? '') || 0) > woke;
    if (!b.urgent && d.now() - woke < CALM_MS) return json({ set: true, sent: 0, later: true });
    await rows(d, 'PATCH', `live?user_id=eq.${me}`, { woke_at: new Date(d.now()).toISOString() }, 'return=minimal');
  }
  const phones = (await rows<{ id: string; token: string }>(d, 'GET', `devices?user_id=eq.${me}&token=not.is.null&select=id,token`)).filter((p) => (test ? p.id === b.device : p.id !== b.device));
  let sent = 0;
  let problem: string | undefined;
  for (const p of phones) {
    const r = await send(account, p.token, b.urgent === true || test, d.fetch, d.now());
    if (r === 'ok') sent++;
    else {
      problem = r;
      if (r === 'gone') await rows(d, 'PATCH', `devices?id=eq.${p.id}`, { token: null }, 'return=minimal');
    }
  }
  return json({ set: true, sent, ...(problem ? { problem } : {}) });
});

/**
 * From a phone, with its key: { have, mine, ids, token? }. What widgets, reminders and watch need, when it
 * is newer than what the phone has, and which of its answers some app has done already.
 */
export const live = guard(async (req, d) => {
  const phone = await phoneOf(req, d);
  if (!phone) return json({ error: 'who' }, 401);
  const b = await read(req);
  const ids = (Array.isArray(b.ids) ? b.ids : []).filter(isId).slice(0, MOST);
  const token = typeof b.token === 'string' && b.token.length < 4096 ? b.token : null;
  const [row, done] = await Promise.all([
    rows<{ made: number; json: string }>(d, 'GET', `live?user_id=eq.${phone.user_id}&made=gt.${Number(b.have) || 0}&select=made,json:${b.mine === true ? 'mine' : 'body'}`).then((l) => l[0]),
    ids.length ? rows<{ id: string }>(d, 'GET', `answers?user_id=eq.${phone.user_id}&id=in.(${ids.join(',')})&applied_at=not.is.null&select=id`) : [],
    rows(d, 'PATCH', `devices?id=eq.${phone.id}`, { seen_at: new Date(d.now()).toISOString(), ...(token ? { token } : {}) }, 'return=minimal'),
  ]);
  // `now`: `made` is the server's time too, so the phone can tell what is newer than its own.
  return json({ now: d.now(), ...(row ? { made: Number(row.made), json: row.json } : {}), applied: done.map((x) => x.id) });
});

const TYPES = ['habit_done', 'task_done', 'timer_stop', 'note'];
interface Answer {
  id: string;
  ts: number;
  act: { type: string; target: string; day: string };
}
/** Only what an app can read (src/data/widgetActions.ts). */
function answerOf(x: unknown): Answer | null {
  const a = x as { id?: unknown; ts?: unknown; act?: { type?: unknown; target?: unknown; day?: unknown } } | null;
  const act = a?.act;
  return a && act && isId(a.id) && typeof a.ts === 'number' && a.ts > 0 && a.ts < 8.64e15 && TYPES.includes(act.type as string) && typeof act.target === 'string' && act.target.length <= 8000 && typeof act.day === 'string' && act.day.length <= 10
    ? { id: a.id, ts: a.ts, act: { type: act.type as string, target: act.target, day: act.day } }
    : null;
}
/** From a phone, with its key: { answers: [{ id, ts, act }] }. The first app that is open does them. */
export const answer = guard(async (req, d) => {
  const phone = await phoneOf(req, d);
  if (!phone) return json({ error: 'who' }, 401);
  const list = ((await read(req)).answers as unknown[] | undefined) ?? [];
  const good = (Array.isArray(list) ? list.slice(0, MOST) : []).map(answerOf).filter((a) => a !== null);
  if (good.length)
    await rows(d, 'POST', 'answers?on_conflict=id', good.map((a) => ({ id: a.id, user_id: phone.user_id, device: phone.id, act: a.act, at: new Date(a.ts).toISOString() })), 'resolution=ignore-duplicates,return=minimal');
  return json({ kept: good.length });
});
