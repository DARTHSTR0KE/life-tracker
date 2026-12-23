import type { FreshAlso, FreshMap } from './fresh';
import type { SyncedTable } from './tables';

/** A row as stored on the server: the local columns plus `server_at` (set by the server). */
export type RemoteRow = Record<string, unknown> & { id: string; updated_at: string; server_at: string };

/** What the sync engine needs from the server. Supabase in the app, an in-memory fake in tests. */
export interface Remote {
  /** Upsert rows. The server applies the sync rules (newest wins, habit merge, insert-ignore). */
  push(table: SyncedTable, rows: Record<string, unknown>[]): Promise<void>;
  /** Rows of this user changed after `since` (server_at), oldest first. */
  pull(table: SyncedTable, since: string | null, limit: number): Promise<RemoteRow[]>;
  /** Since when each table is fresh ("Start fresh"). The server refuses rows made before that. */
  fresh(): Promise<FreshMap>;
  /** Clears everything he did, all at once or not at all, and gives the new dates. */
  startFresh(also: readonly FreshAlso[]): Promise<FreshMap>;
}
