import type { HabitDay } from '../db';
import { mergeHabitDay } from './merge';
import type { Remote, RemoteRow } from './remote';
import { afterFresh, freshTables, type FreshAlso, type FreshMap } from './fresh';
import { SYNCED_TABLES, type SyncedTable } from './tables';

/**
 * In-memory server for tests. Applies the same rules as the Postgres triggers in
 * supabase/migrations: newest wins, habit days merge field by field, ledger and achievements
 * ignore duplicates, and every accepted write gets a fresh, increasing server_at.
 */
export class FakeRemote implements Remote {
  readonly tables = new Map<SyncedTable, Map<string, RemoteRow>>();
  online = true;
  pushes = 0;
  /** The server's own clock, for "Start fresh". */
  clock: () => Date = () => new Date();
  private since: FreshMap = {};
  private tick = Date.parse('2030-01-01T00:00:00.000Z');

  private t(name: SyncedTable): Map<string, RemoteRow> {
    let m = this.tables.get(name);
    if (!m) this.tables.set(name, (m = new Map()));
    return m;
  }

  rows(name: SyncedTable): RemoteRow[] {
    return [...this.t(name).values()];
  }

  private stamp(row: Record<string, unknown>): RemoteRow {
    this.tick += 1;
    return { ...row, server_at: new Date(this.tick).toISOString() } as RemoteRow;
  }

  async push(name: SyncedTable, rows: Record<string, unknown>[]): Promise<void> {
    if (!this.online) throw new Error('offline');
    this.pushes += 1;
    const t = this.t(name);
    for (const r of rows) {
      const row = r as RemoteRow;
      if (String(row.created_at) < (this.since[name] ?? '')) continue;
      const existing = t.get(row.id);
      if (name === 'ledger') {
        const key = (x: Record<string, unknown>) => `${x.user_id}|${x.kind}|${x.ref_type}|${x.ref_id}|${x.day}`;
        if (existing || [...t.values()].some((x) => key(x) === key(row))) continue;
        t.set(row.id, this.stamp(row));
      } else if (name === 'achievements' || name === 'secrets') {
        if (existing || [...t.values()].some((x) => x.user_id === row.user_id && x.code === row.code)) continue;
        t.set(row.id, this.stamp(row));
      } else if (name === 'habit_days') {
        t.set(row.id, this.stamp(existing ? (mergeHabitDay(existing as unknown as HabitDay, row as unknown as HabitDay) as unknown as Record<string, unknown>) : row));
      } else {
        if (existing && row.updated_at < existing.updated_at) continue;
        t.set(row.id, this.stamp(row));
      }
    }
  }

  async fresh(): Promise<FreshMap> {
    if (!this.online) throw new Error('offline');
    return { ...this.since };
  }

  async startFresh(also: readonly FreshAlso[]): Promise<FreshMap> {
    if (!this.online) throw new Error('offline');
    const at = this.clock().toISOString();
    for (const name of SYNCED_TABLES) {
      const left = this.rows(name).flatMap((r) => afterFresh(name, r, also, at) ?? []);
      this.tables.set(name, new Map(left.map((r) => [r.id, this.stamp(r)])));
    }
    for (const t of freshTables(also)) this.since[t] = at;
    return { ...this.since };
  }

  async pull(name: SyncedTable, since: string | null, limit: number): Promise<RemoteRow[]> {
    if (!this.online) throw new Error('offline');
    return this.rows(name)
      .filter((r) => !since || r.server_at > since)
      .sort((a, b) => a.server_at.localeCompare(b.server_at))
      .slice(0, limit)
      .map((r) => structuredClone(r));
  }
}
