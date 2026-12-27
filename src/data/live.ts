// The phone hears the laptop while its own app is closed (docs/FEATURE-ROUND-3.md § 12): the laptop writes
// what widgets, reminders and watch need, one row, and asks the function `wake` to tell the phone to look.
// Without internet, without a phone or without Firebase nothing here complains: the phone looks by itself.
import { db } from './db';
import { getSupabase } from './sync/supabase';

export interface Woke {
  /** Firebase is set up. */
  set: boolean;
  sent: number;
  /** Told him already within five minutes: ask again then. */
  later?: boolean;
  problem?: string;
}
const DEVICE = 'live:device';

/** Has he a phone that listens? Null: can't say now. */
export async function phoneListens(): Promise<boolean | null> {
  const { data, error } = (await getSupabase()?.from('devices').select('id').limit(1)) ?? { data: null, error: true };
  return error || !data ? null : data.length > 0;
}
/** False: it didn't arrive. */
export async function saveLive(user: string, body: string, mine: string): Promise<boolean> {
  // `made` is the server's own time (a trigger): two devices never agree to the second.
  const r = await getSupabase()?.from('live').upsert({ user_id: user, made: 0, body, mine }, { onConflict: 'user_id' });
  return !!r && !r.error;
}
export async function wake(o: { urgent?: boolean; test?: boolean; device?: string }): Promise<Woke | null> {
  const r = await getSupabase()?.functions.invoke<Woke>('wake', { body: o });
  return !r || r.error ? null : r.data;
}

/** This phone listens from now on. `hash`: of the key it made for itself; the key stays on the phone. */
export async function addPhone(p: { id: string; hash: string; token: string | null }): Promise<boolean> {
  const r = await getSupabase()?.from('devices').upsert({ id: p.id, key_hash: p.hash, seen_at: new Date().toISOString(), ...(p.token ? { token: p.token } : {}) });
  if (!r || r.error) return false;
  await db.meta.put({ key: DEVICE, value: p.id });
  return true;
}
/** This phone's name in his account; undefined: it isn't there. */
export const liveDevice = async (): Promise<string | undefined> => (await db.meta.get(DEVICE))?.value as string | undefined;
/** Before he signs out here. */
export async function removePhone(): Promise<void> {
  const id = await liveDevice();
  if (!id) return;
  await getSupabase()?.from('devices').delete().eq('id', id);
  await db.meta.delete(DEVICE);
}
