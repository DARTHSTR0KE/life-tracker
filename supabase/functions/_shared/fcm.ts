// Tells a phone, through Firebase, that something changed. Only that: no task, no name and no time goes
// through Google (docs/FEATURE-ROUND-3.md § 12). Plain web APIs, so it is tested with the app's own tests.

/** From the secret FCM_SERVICE_ACCOUNT. Never logged, never sent back. */
export interface Account {
  project_id: string;
  client_email: string;
  private_key: string;
}
export type Sent = 'ok' | 'gone' | `firebase_${number}`;

/** null: Firebase is not set up, or what was pasted isn't the file. */
export function readAccount(text: string | undefined): Account | null {
  try {
    const a = JSON.parse(text ?? '') as Partial<Account>;
    return a.project_id && a.client_email && a.private_key?.includes('PRIVATE KEY') ? (a as Account) : null;
  } catch {
    return null;
  }
}

const b64 = (x: string | ArrayBuffer): string => {
  const bytes = typeof x === 'string' ? new TextEncoder().encode(x) : new Uint8Array(x);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

async function signed(a: Account, now: number): Promise<string> {
  const der = Uint8Array.from(atob(a.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const s = Math.floor(now / 1000);
  const text = `${b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64(JSON.stringify({ iss: a.client_email, scope: SCOPE, aud: TOKEN_URL, iat: s, exp: s + 3600 }))}`;
  return `${text}.${b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(text)))}`;
}

/** The whole message. */
export const message = (token: string, urgent: boolean) => ({
  message: { token, data: { t: 'live' }, android: { priority: urgent ? 'HIGH' : 'NORMAL', ttl: '3600s', collapse_key: 'live' } },
});

let access: { value: string; until: number; of: string } | null = null;
export async function send(a: Account, token: string, urgent: boolean, get: typeof fetch = fetch, now: number = Date.now()): Promise<Sent> {
  if (!access || access.of !== a.client_email || access.until < now + 60_000) {
    const r = await get(TOKEN_URL, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: await signed(a, now) }) });
    if (!r.ok) return `firebase_${r.status}`;
    const b = await r.json();
    access = { value: b.access_token, until: now + (b.expires_in ?? 3600) * 1000, of: a.client_email };
  }
  const r = await get(`https://fcm.googleapis.com/v1/projects/${a.project_id}/messages:send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${access.value}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(message(token, urgent)),
  });
  if (r.ok) return 'ok';
  if (r.status === 401) access = null;
  const why = await r.text().catch(() => '');
  // The app was taken off that phone, or it has a new address.
  return r.status === 404 || why.includes('UNREGISTERED') || (r.status === 400 && why.includes('message.token')) ? 'gone' : `firebase_${r.status}`;
}
