// The three functions behind "the phone hears the laptop" (supabase/functions), with a made-up phone,
// a made-up Supabase and a made-up Firebase (docs/FEATURE-ROUND-3.md § 12).
import { createHash, generateKeyPairSync } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { message, readAccount } from '../../supabase/functions/_shared/fcm.ts';
import { answer, CALM_MS, live, wake, type Deps } from '../../supabase/functions/_shared/live.ts';

const ME = '33333333-3333-4333-8333-333333333333';
const OTHER = '44444444-4444-4444-8444-444444444444';
const PHONE = 'aaaaaaaa-0000-4000-8000-000000000001';
const TABLET = 'aaaaaaaa-0000-4000-8000-000000000002';
const KEY = 'k'.repeat(43);
const T0 = Date.parse('2026-12-28T05:00:00Z');
const id = (n: number) => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}`;
const secret = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } }).privateKey;
const ACCOUNT = JSON.stringify({ project_id: 'made-up', client_email: 'x@made-up.example', private_key: secret });

type Row = Record<string, unknown>;
let tables: Record<string, Row[]>;
let sent: { url: string; auth: string; body: ReturnType<typeof message> }[];
let firebase: () => Response;
let clock: number;
let during: (() => Promise<unknown>) | null;

/** Just enough of Supabase: eq, gt, in, not.is.null, and leaving double ids out. */
function rest(url: URL, init: RequestInit): Response {
  expect(new Headers(init.headers).get('apikey')).toBe('sb_secret_made_up');
  const name = url.pathname.replace('/rest/v1/', '');
  const fits = (r: Row) =>
    [...url.searchParams].every(([k, v]) => {
      if (k === 'select' || k === 'on_conflict') return true;
      if (v === 'not.is.null') return r[k] !== null && r[k] !== undefined;
      if (v.startsWith('in.(')) return v.slice(4, -1).split(',').includes(String(r[k]));
      return v.startsWith('gt.') ? Number(r[k]) > Number(v.slice(3)) : String(r[k]) === v.replace(/^eq\./, '');
    });
  const body = init.body ? JSON.parse(String(init.body)) : null;
  if (init.method === 'POST') for (const r of body as Row[]) if (!tables[name].some((x) => x.id === r.id)) tables[name].push({ applied_at: null, ...r });
  const hit = tables[name].filter(fits);
  if (init.method === 'PATCH') hit.forEach((r) => Object.assign(r, body));
  if (new Headers(init.headers).get('prefer')?.includes('minimal')) return new Response(null, { status: 204 });
  const select = (url.searchParams.get('select') ?? '').split(',').map((s) => s.split(':'));
  return Response.json(hit.map((r) => Object.fromEntries(select.map(([to, from]) => [to, r[from ?? to]]))));
}
const deps = (over: Partial<Deps> = {}): Deps => ({
  url: 'https://made-up.supabase.co',
  key: 'sb_secret_made_up',
  account: ACCOUNT,
  now: () => clock,
  wait: async (ms) => {
    clock += ms;
    const f = during;
    during = null;
    await f?.();
  },
  fetch: (async (input: string, init: RequestInit = {}) => {
    const url = new URL(input);
    if (url.pathname === '/auth/v1/user') return new Headers(init.headers).get('authorization') === 'Bearer his session' ? Response.json({ id: ME }) : new Response('{}', { status: 401 });
    if (url.host === 'oauth2.googleapis.com') return Response.json({ access_token: 'a day pass', expires_in: 3600 });
    if (url.host === 'fcm.googleapis.com') {
      sent.push({ url: input, auth: new Headers(init.headers).get('authorization')!, body: JSON.parse(String(init.body)) });
      return firebase();
    }
    return rest(url, init);
  }) as typeof fetch,
  ...over,
});
const post = (body: unknown, headers: Record<string, string>) => new Request('https://made-up.supabase.co/functions/v1/x', { method: 'POST', headers, body: JSON.stringify(body) });
const laptop = { authorization: 'Bearer his session' };
const phone = { 'x-device': PHONE, 'x-key': KEY };
const said = async (r: Response | Promise<Response>) => (await r).json();

beforeEach(() => {
  clock = T0;
  during = null;
  sent = [];
  firebase = () => Response.json({ name: 'ok' });
  tables = {
    devices: [
      { id: PHONE, user_id: ME, token: 'address-1', key_hash: createHash('sha256').update(KEY).digest('hex') },
      { id: TABLET, user_id: OTHER, token: 'address-2', key_hash: 'f'.repeat(64) },
    ],
    live: [
      { user_id: ME, made: 1000, body: '{"title":"Tickets"}', mine: '{"title":"Free evening"}', asked: null, urgent_at: null, woke_at: null },
      { user_id: OTHER, made: 9999, body: '{"title":"Not his"}', mine: '{}', asked: null, urgent_at: null, woke_at: null },
    ],
    answers: [],
  };
});

describe('wake', () => {
  it('tells his phone at once, and only that something changed', async () => {
    expect(await said(wake(post({ urgent: true }, laptop), deps()))).toEqual({ set: true, sent: 1 });
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe('https://fcm.googleapis.com/v1/projects/made-up/messages:send');
    expect(sent[0].auth).toBe('Bearer a day pass');
    // Every word that goes through Google.
    expect(sent[0].body).toEqual({ message: { token: 'address-1', data: { t: 'live' }, android: { priority: 'HIGH', ttl: '3600s', collapse_key: 'live' } } });
  });
  it('joins quick changes into one message, and keeps it urgent when one of them was', async () => {
    let second: unknown;
    during = async () => (second = await said(wake(post({}, laptop), deps())));
    expect(await said(wake(post({ urgent: true }, laptop), deps()))).toEqual({ set: true, sent: 0, joined: true });
    expect(second).toEqual({ set: true, sent: 1 });
    expect(sent.map((s) => s.body.message.android.priority)).toEqual(['HIGH']);
  });
  it('is calm with everything else: once in five minutes', async () => {
    await wake(post({}, laptop), deps());
    expect(sent.map((s) => s.body.message.android.priority)).toEqual(['NORMAL']);
    expect(await said(wake(post({}, laptop), deps()))).toEqual({ set: true, sent: 0, later: true });
    // A clock doesn't wait for that.
    expect(await said(wake(post({ urgent: true }, laptop), deps()))).toEqual({ set: true, sent: 1 });
    clock += CALM_MS;
    expect(await said(wake(post({}, laptop), deps()))).toEqual({ set: true, sent: 1 });
  });
  it('does not tell the phone that did it, and reaches it when it asks for a test', async () => {
    expect(await said(wake(post({ urgent: true, device: PHONE }, laptop), deps()))).toEqual({ set: true, sent: 0 });
    expect(await said(wake(post({ test: true, device: PHONE }, laptop), deps()))).toEqual({ set: true, sent: 1 });
    expect(await said(wake(post({ test: true, device: TABLET }, laptop), deps()))).toEqual({ set: true, sent: 0 });
  });
  it('forgets the address of a phone that lost the app, and only then', async () => {
    firebase = () => new Response('{"error":{"status":"UNREGISTERED"}}', { status: 404 });
    expect(await said(wake(post({ urgent: true }, laptop), deps()))).toEqual({ set: true, sent: 0, problem: 'gone' });
    expect(tables.devices[0].token).toBeNull();
    tables.devices[0].token = 'address-1';
    firebase = () => new Response('busy', { status: 503 });
    expect(await said(wake(post({ urgent: true }, laptop), deps()))).toEqual({ set: true, sent: 0, problem: 'firebase_503' });
    expect(tables.devices[0].token).toBe('address-1');
  });
  it('without Firebase it says so and does nothing', async () => {
    for (const account of [undefined, '', 'not the file', '{"project_id":"x"}']) expect(await said(wake(post({ urgent: true }, laptop), deps({ account })))).toEqual({ set: false, sent: 0 });
    expect(sent).toEqual([]);
    expect(readAccount(ACCOUNT)?.project_id).toBe('made-up');
  });
  it('listens to nobody else', async () => {
    expect((await wake(post({ urgent: true }, {}), deps())).status).toBe(401);
    expect((await wake(post({ urgent: true }, { authorization: 'Bearer someone' }), deps())).status).toBe(401);
    expect(sent).toEqual([]);
  });
});

describe('live', () => {
  it('gives the phone what is newer, in the version that fits its switch', async () => {
    expect(await said(live(post({ have: 900 }, phone), deps()))).toEqual({ now: T0, made: 1000, json: '{"title":"Tickets"}', applied: [] });
    expect(await said(live(post({ have: 900, mine: true }, phone), deps()))).toEqual({ now: T0, made: 1000, json: '{"title":"Free evening"}', applied: [] });
    expect(await said(live(post({ have: 1000 }, phone), deps()))).toEqual({ now: T0, applied: [] });
    expect(tables.devices[0].seen_at).toBe(new Date(T0).toISOString());
  });
  it('says which of its answers were done elsewhere, and takes a new address', async () => {
    tables.answers = [
      { id: id(1), user_id: ME, applied_at: '2026-12-28T04:00:00Z' },
      { id: id(2), user_id: ME, applied_at: null },
      { id: id(3), user_id: OTHER, applied_at: '2026-12-28T04:00:00Z' },
    ];
    expect(await said(live(post({ have: 1000, ids: [id(1), id(2), id(3), 'x),or=(id.eq.1'], token: 'address-9' }, phone), deps()))).toEqual({ now: T0, applied: [id(1)] });
    expect(tables.devices[0].token).toBe('address-9');
  });
  it('opens only with the key of that phone', async () => {
    for (const h of [{}, { 'x-device': PHONE }, { 'x-device': PHONE, 'x-key': 'q'.repeat(43) }, { 'x-device': TABLET, 'x-key': KEY }, { 'x-device': `${PHONE}&select=*`, 'x-key': KEY }] as Record<string, string>[]) {
      const r = await live(post({ have: 0 }, h), deps());
      expect(r.status).toBe(401);
      expect(await r.json()).toEqual({ error: 'who' });
    }
  });
});

describe('answer', () => {
  const act = { type: 'note', target: 'done:x', day: '2026-12-28' };
  it('keeps each answer once, with its own time', async () => {
    const one = { id: id(1), ts: T0 + 123, act };
    expect(await said(answer(post({ answers: [one] }, phone), deps()))).toEqual({ kept: 1 });
    await answer(post({ answers: [one, { ...one, id: id(2) }] }, phone), deps());
    expect(tables.answers).toEqual([1, 2].map((n) => ({ id: id(n), user_id: ME, device: PHONE, act, at: '2026-12-28T05:00:00.123Z', applied_at: null })));
  });
  it('takes only what an app can read', async () => {
    const bad = [null, {}, { id: 'x', ts: 1, act }, { id: id(1), ts: 'now', act }, { id: id(1), ts: T0, act: { ...act, type: 'delete' } }, { id: id(1), ts: T0, act: { ...act, target: 'x'.repeat(9000) } }];
    expect(await said(answer(post({ answers: bad }, phone), deps()))).toEqual({ kept: 0 });
    expect((await answer(post({ answers: [{ id: id(1), ts: T0, act }] }, { 'x-device': PHONE, 'x-key': 'q'.repeat(43) }), deps())).status).toBe(401);
    expect(tables.answers).toEqual([]);
  });
});
