import type { Table } from 'dexie';
import { now } from '../clock';
import { fillNewFields, ME, type HabitDay, type LifeDb, type Row } from '../db';
import { mergeHabitDay, sameHabitDay } from './merge';
import { keepFresh, knownFresh, ticksSince, type FreshAlso, type FreshMap } from './fresh';
import type { Remote, RemoteRow } from './remote';
import { markRemote } from './track';
import { NUMERIC_COLUMNS, SINGLETON_TABLES, SYNCED_TABLES, TIMESTAMP_COLUMNS, type SyncedTable } from './tables';

const PUSH_BATCH = 200;
const PULL_PAGE = 500;
/** Re-read a little before the cursor: a write can commit just after a later one is visible. */
const PULL_OVERLAP_MS = 60_000;

type AnyRow = Row & Record<string, unknown>;

function iso(v: unknown): unknown {
  if (typeof v !== 'string') return v;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toISOString();
}

/** A local row as the server stores it. */
export function toRemote(table: SyncedTable, row: AnyRow, userId: string): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row, user_id: userId };
  delete out._dirty;
  if (SINGLETON_TABLES.includes(table)) out.id = userId;
  if (table === 'habit_days') out.field_at = row.field_at ?? {};
  return out;
}

/** A server row as stored locally (never dirty). */
export function fromRemote(table: SyncedTable, row: RemoteRow): AnyRow {
  const out: Record<string, unknown> = { ...row };
  delete out.server_at;
  for (const c of TIMESTAMP_COLUMNS[table]) if (out[c] != null) out[c] = iso(out[c]);
  for (const c of NUMERIC_COLUMNS[table] ?? []) if (out[c] != null) out[c] = Number(out[c]);
  if (SINGLETON_TABLES.includes(table)) out.id = ME;
  if (table === 'habit_days') {
    const fa = (out.field_at ?? {}) as Record<string, string>;
    out.field_at = Object.fromEntries(Object.entries(fa).map(([k, v]) => [k, iso(v)]));
  }
  fillNewFields(table, out);
  out._dirty = 0;
  return out as AnyRow;
}

export class SyncEngine {
  constructor(
    private readonly db: LifeDb,
    private readonly remote: Remote,
    private readonly userId: string,
    /** Called with rows from the server that won and were written locally (e.g. to follow a synced theme). */
    private readonly onApplied: (table: SyncedTable, rows: AnyRow[]) => void = () => {},
  ) {}

  private table(name: SyncedTable): Table<AnyRow, string> {
    return this.db.table(name);
  }

  private cursorKey(name: SyncedTable): string {
    return `sync:${this.userId}:${name}`;
  }

  /** How many local changes are waiting to go up. */
  async pendingCount(): Promise<number> {
    let n = 0;
    for (const name of SYNCED_TABLES) n += await this.table(name).where('_dirty').equals(1).count();
    return n;
  }

  /** Clears everything he did: online first, all at once or not at all, then here. */
  async startFresh(also: readonly FreshAlso[]): Promise<void> {
    await this.adopt(await this.remote.startFresh(also), true);
    await this.pull();
  }

  /**
   * He started fresh, here or on another device: what this device has from before goes, also what it
   * never sent. Only rows made since then stay, and the rest comes down again. `all`: this is the
   * device he did it on, so nothing here is newer.
   */
  private async adopt(online: FreshMap, all = false): Promise<void> {
    const known = await knownFresh(this.db);
    const newer = SYNCED_TABLES.filter((t) => online[t] && online[t] > (known[t] ?? ''));
    if (!newer.length) return;
    await this.db.transaction('rw', [...newer.map((t) => this.table(t)), this.db.meta], async (tx) => {
      markRemote(tx);
      for (const name of newer) {
        const since = online[name]!;
        const table = this.table(name);
        const mine = all ? [] : (await table.where('_dirty').equals(1).toArray()).flatMap((r) => (r.created_at >= since ? r : name === 'habit_days' ? ((ticksSince(r as unknown as HabitDay, since) as AnyRow | null) ?? []) : []));
        await table.clear();
        await table.bulkAdd(mine);
        await this.db.meta.delete(this.cursorKey(name));
      }
      await keepFresh(this.db, { ...known, ...Object.fromEntries(newer.map((t) => [t, online[t]])) });
    });
  }

  /**
   * Everything still here was made after the fresh start or brought back from a backup file on
   * purpose. If its date says otherwise (a slow clock, the oldest date on what an install sets up
   * by itself, a file), it gets the first moments after it, in the same order, so the server takes it.
   */
  private async dateFresh(name: SyncedTable, dirty: AnyRow[], since: string | undefined): Promise<AnyRow[]> {
    const old = since ? dirty.filter((r) => r.created_at < since).sort((a, b) => a.created_at.localeCompare(b.created_at)) : [];
    if (!old.length) return dirty;
    const dates = new Map(old.map((r, i) => [r.id, new Date(Date.parse(since!) + i).toISOString()]));
    await this.db.transaction('rw', this.table(name), async (tx) => {
      markRemote(tx);
      for (const [id, created_at] of dates) await this.table(name).update(id, { created_at });
    });
    return dirty.map((r) => ({ ...r, created_at: dates.get(r.id) ?? r.created_at }));
  }

  /** Send every dirty row. Returns how many rows went up. */
  async push(): Promise<number> {
    let sent = 0;
    const fresh = await knownFresh(this.db);
    for (const name of SYNCED_TABLES) {
      const dirty = await this.dateFresh(name, await this.table(name).where('_dirty').equals(1).toArray(), fresh[name]);
      for (let i = 0; i < dirty.length; i += PUSH_BATCH) {
        const batch = dirty.slice(i, i + PUSH_BATCH);
        await this.remote.push(name, batch.map((r) => toRemote(name, r, this.userId)));
        await this.db.transaction('rw', this.table(name), async (tx) => {
          markRemote(tx);
          for (const pushed of batch) {
            const cur = await this.table(name).get(pushed.id);
            // Only clear the flag if nothing changed here while the push was in flight.
            if (cur && cur.updated_at === pushed.updated_at && JSON.stringify(cur.field_at) === JSON.stringify(pushed.field_at)) {
              await this.table(name).update(pushed.id, { _dirty: 0, user_id: this.userId });
            }
          }
        });
        sent += batch.length;
      }
    }
    return sent;
  }

  /** Fetch server changes since the last pull and apply them. Returns how many rows came down. */
  async pull(tables: readonly SyncedTable[] = SYNCED_TABLES, onlineSettingsWin = false): Promise<number> {
    let got = 0;
    for (const name of tables) {
      const cursor = (await this.db.meta.get(this.cursorKey(name)))?.value as string | undefined;
      let since = cursor ? new Date(new Date(cursor).getTime() - PULL_OVERLAP_MS).toISOString() : null;
      let latest = cursor ?? null;
      for (;;) {
        const rows = await this.remote.pull(name, since, PULL_PAGE);
        if (!rows.length) break;
        await this.apply(name, rows, onlineSettingsWin && name === 'profiles');
        got += rows.length;
        since = rows[rows.length - 1].server_at;
        if (!latest || iso(since)! > iso(latest)!) latest = since;
        if (rows.length < PULL_PAGE) break;
      }
      if (latest && latest !== cursor) await this.db.meta.put({ key: this.cursorKey(name), value: latest });
    }
    return got;
  }

  /**
   * One round: push, then pull. On a device that has never synced this account, everything comes
   * down first and the saved online settings win: what a new install set up by itself (or picked
   * in onboarding, a minute ago) must never replace the settings you already had.
   */
  async syncNow(tables?: readonly SyncedTable[]): Promise<{ pushed: number; pulled: number }> {
    let pulled = 0;
    // Before anything goes up: did he start fresh on another device?
    await this.adopt(await this.remote.fresh());
    const first = !(await this.hasSynced());
    if (first) {
      pulled = await this.pull(SYNCED_TABLES, true);
      await this.db.meta.put({ key: this.syncedKey(), value: now().toISOString() });
    }
    const pushed = await this.push();
    if (!first) pulled = await this.pull(tables);
    return { pushed, pulled };
  }

  private syncedKey(): string {
    return `synced:${this.userId}`;
  }

  /** Devices from before this mark have a cursor for the profile instead. */
  private async hasSynced(): Promise<boolean> {
    return !!(await this.db.meta.get(this.syncedKey())) || !!(await this.db.meta.get(this.cursorKey('profiles')));
  }

  /** Forget pull cursors so the next pull reads everything (used after import or a fresh sign-in). */
  async resetCursors(): Promise<void> {
    await this.db.meta.bulkDelete(SYNCED_TABLES.map((t) => this.cursorKey(t)));
  }

  private async apply(name: SyncedTable, rows: RemoteRow[], serverWins = false): Promise<void> {
    const table = this.table(name);
    const written: AnyRow[] = [];
    await this.db.transaction('rw', table, async (tx) => {
      markRemote(tx);
      for (const raw of rows) {
        const incoming = fromRemote(name, raw);
        if (name === 'ledger') {
          const key = [incoming.kind, incoming.ref_type, incoming.ref_id, incoming.day] as string[];
          const same = (await table.get(incoming.id)) ?? (await table.where('[kind+ref_type+ref_id+day]').equals(key).first());
          if (!same) await table.add(incoming);
          continue;
        }
        if (name === 'achievements' || name === 'secrets') {
          const same = (await table.get(incoming.id)) ?? (await table.where('code').equals(incoming.code as string).first());
          if (!same) await table.add(incoming);
          continue;
        }
        if (name === 'habit_days') {
          const local = ((await table.get(incoming.id)) ?? (await table.where('day').equals(incoming.day as string).first())) as HabitDay | undefined;
          if (!local) {
            await table.add(incoming);
            continue;
          }
          const merged = mergeHabitDay(local, incoming as unknown as HabitDay);
          const stillDirty = local._dirty === 1 && !sameHabitDay(merged, incoming as unknown as HabitDay);
          if (local.id !== incoming.id) await table.delete(local.id);
          await table.put({ ...merged, id: incoming.id, _dirty: stillDirty ? 1 : 0 } as AnyRow);
          continue;
        }
        const local = await table.get(incoming.id);
        if (serverWins || !local || local._dirty !== 1 || incoming.updated_at >= local.updated_at) {
          await table.put(incoming);
          written.push(incoming);
        }
      }
    });
    if (written.length) this.onApplied(name, written);
  }
}
