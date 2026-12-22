import type Dexie from 'dexie';
import type { Transaction } from 'dexie';
import { now } from '../clock';
import { HABIT_FIELDS, SYNCED_TABLES } from './tables';

/**
 * The outbox: every local write to a synced table marks the row `_dirty = 1` (indexed), and the
 * sync engine pushes dirty rows. Writes made by the sync engine itself (rows pulled from the
 * server, clearing the flag after a push) run in a transaction marked with `markRemote` and are
 * not tracked. Also keeps `updated_at` moving on every local write, and stamps `field_at` per
 * habit on habit_days so two devices can merge ticks field by field.
 */
const REMOTE = Symbol('lt-remote');

export function markRemote(tx: Transaction | null | undefined): void {
  if (tx) (tx as unknown as Record<symbol, boolean>)[REMOTE] = true;
}

function isRemote(tx: Transaction | null | undefined): boolean {
  let t = tx as unknown as (Record<symbol, boolean> & { parent?: unknown }) | null | undefined;
  while (t) {
    if (t[REMOTE]) return true;
    t = t.parent as typeof t;
  }
  return false;
}

type Obj = Record<string, unknown> & { field_at?: Record<string, string> };

let onLocalWrite: () => void = () => {};

/** The sync engine registers here to hear about local writes (debounced push). */
export function setLocalWriteListener(fn: () => void): void {
  onLocalWrite = fn;
}

export function installTracking(db: Dexie): void {
  for (const name of SYNCED_TABLES) {
    const table = db.table(name);
    table.hook('creating', function (_key, obj: Obj, tx) {
      if (isRemote(tx)) return;
      obj._dirty = 1;
      if (!obj.updated_at) obj.updated_at = now().toISOString();
      if (name === 'habit_days' && !obj.field_at) {
        const at = String(obj.updated_at);
        obj.field_at = Object.fromEntries(HABIT_FIELDS.filter((f) => obj[f]).map((f) => [f, at]));
      }
      this.onsuccess = () => onLocalWrite();
    });
    table.hook('updating', function (this: { onsuccess?: (o: unknown) => void }, modsIn: object, _key: unknown, objIn: unknown, tx: Transaction) {
      const mods = modsIn as Obj;
      const obj = objIn as Obj;
      if (isRemote(tx)) return undefined;
      const extra: Obj = { _dirty: 1 };
      let ts = typeof mods.updated_at === 'string' ? mods.updated_at : now().toISOString();
      // Newest wins, so a settings change must count as later than what it replaces, even when the
      // other device's clock runs ahead of this one. Otherwise the server would drop it silently.
      if (name === 'profiles' && ts <= String(obj.updated_at)) ts = new Date(Date.parse(String(obj.updated_at)) + 1).toISOString();
      if (ts !== mods.updated_at) extra.updated_at = ts;
      if (name === 'habit_days') {
        const changed = HABIT_FIELDS.filter((f) => f in mods && mods[f] !== obj[f]);
        if (changed.length) extra.field_at = { ...obj.field_at, ...Object.fromEntries(changed.map((f) => [f, ts])) };
      }
      this.onsuccess = () => onLocalWrite();
      return extra;
    });
  }
}
