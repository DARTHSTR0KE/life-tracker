import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Remote, RemoteRow } from './remote';
import type { FreshAlso, FreshMap } from './fresh';
import type { SyncedTable } from './tables';

let client: SupabaseClient | null | undefined;

/** The Supabase client, or null when the app was built without VITE_SUPABASE_URL / _ANON_KEY. */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  client = url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
  return client;
}

const toMap = (rows: { table_name: string; since: string }[] | null): FreshMap => Object.fromEntries((rows ?? []).map((r) => [r.table_name, new Date(r.since).toISOString()]));

export class SupabaseRemote implements Remote {
  constructor(private readonly sb: SupabaseClient) {}

  async push(table: SyncedTable, rows: Record<string, unknown>[]): Promise<void> {
    if (!rows.length) return;
    // Server triggers apply the sync rules (newest wins, habit merge, ledger insert-ignore).
    const { error } = await this.sb.from(table).upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`push ${table}: ${error.message}`);
  }

  async pull(table: SyncedTable, since: string | null, limit: number): Promise<RemoteRow[]> {
    let q = this.sb.from(table).select('*').order('server_at', { ascending: true }).limit(limit);
    if (since) q = q.gt('server_at', since);
    const { data, error } = await q;
    if (error) throw new Error(`pull ${table}: ${error.message}`);
    return (data ?? []) as RemoteRow[];
  }

  async fresh(): Promise<FreshMap> {
    const { data, error } = await this.sb.from('fresh_starts').select('table_name,since');
    if (error) throw new Error(`fresh: ${error.message}`);
    return toMap(data);
  }

  async startFresh(also: readonly FreshAlso[]): Promise<FreshMap> {
    const { data, error } = await this.sb.rpc('lt_start_fresh', { also });
    if (error) throw new Error(`start fresh: ${error.message}`);
    return toMap(data as { table_name: string; since: string }[]);
  }
}
