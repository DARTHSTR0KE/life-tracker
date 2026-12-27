// What Supabase gives a function to work with.
import type { Deps } from './live.ts';

export function deps(): Deps {
  let key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  try {
    key = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default ?? key;
  } catch { /* the older key */ }
  return {
    url: Deno.env.get('SUPABASE_URL') ?? '',
    key,
    account: Deno.env.get('FCM_SERVICE_ACCOUNT'),
    fetch,
    wait: (ms) => new Promise((ok) => setTimeout(ok, ms)),
    now: Date.now,
  };
}
