import { ledgerKey } from '../rules/ledger';
import { dayKey } from '../rules/day';
import { isAndroid } from '../platform/native';
import { savePhoneFile } from '../platform/phone';
import { now } from './clock';
import { db, fillNewFields, ME, type HabitDay, type LifeDb, type Row } from './db';
import { knownFresh } from './sync/fresh';
import { ids } from './sync/ids';
import { mergeHabitDay } from './sync/merge';
import { markRemote } from './sync/track';
import { SYNCED_TABLES, type SyncedTable } from './sync/tables';

export interface Backup {
  app: 'life-tracker';
  version: 4;
  exported_at: string;
  tables: Partial<Record<SyncedTable, Record<string, unknown>[]>>;
}

type AnyRow = Row & Record<string, unknown>;

/** Everything on this device as one JSON-able object (device-only fields left out). */
export async function exportData(target: LifeDb = db): Promise<Backup> {
  const tables: Backup['tables'] = {};
  for (const name of SYNCED_TABLES) {
    tables[name] = (await target.table(name).toArray()).map((r: AnyRow) => {
      const { _dirty: _, ...rest } = r;
      return rest;
    });
  }
  return { app: 'life-tracker', version: 4, exported_at: now().toISOString(), tables };
}

export class BadBackupError extends Error {}

export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BadBackupError('not JSON');
  }
  const b = data as Partial<Backup>;
  if (!b || b.app !== 'life-tracker' || typeof b.tables !== 'object' || !b.tables) throw new BadBackupError('not a Life Tracker export');
  return b as Backup;
}

/** The id a row must have on this device (stable ids for rows that exist once per account). */
function localId(name: SyncedTable, r: AnyRow): string {
  if (name === 'profiles' || name === 'inventory') return ME;
  if (name === 'habit_days') return ids.habitDay(r.day as string);
  if (name === 'ledger') return ids.ledger(ledgerKey(r as never));
  if (name === 'achievements') return ids.achievement(r.code as string);
  if (name === 'secrets') return ids.secret(r.code as string);
  if (name === 'day_facts') return ids.dayFact(r.day as string, r.kind as string);
  if (name === 'slips') return ids.slip(r.task_id as string, r.day as string);
  return r.id;
}

/**
 * Merge a backup into this device with the same rules as sync: newest wins, habit days merge
 * field by field, ledger rows and unlocks are never doubled. Imported rows are queued for push.
 * A file from before a fresh start is the way back: it also wins over what that reset, except a
 * book or game that went on since.
 * Returns how many rows were added or changed.
 */
export async function importData(backup: Backup, target: LifeDb = db): Promise<number> {
  let changed = 0;
  const tables = SYNCED_TABLES.map((t) => target.table(t));
  const fresh = await knownFresh(target);
  await target.transaction('rw', tables, async (tx) => {
    markRemote(tx);
    for (const name of SYNCED_TABLES) {
      const table = target.table(name);
      for (const raw of backup.tables[name] ?? []) {
        const { _dirty: _, ...clean } = raw as AnyRow;
        const row = { ...clean, id: localId(name, clean as AnyRow), _dirty: 1 } as AnyRow;
        fillNewFields(name, row);
        const since = fresh[name];
        const back = !!since && row.created_at < since;
        // Its day was the one it was added (rules/tasks.ts leftoverSince); it gets a new date when it is sent.
        if (back && name === 'tasks' && (row.quadrant === 1 || row.quadrant === 3) && !row.plan_day && !row.due_date) row.plan_day = dayKey(row.created_at);
        if (name === 'ledger') {
          const key = [row.kind, row.ref_type, row.ref_id, row.day] as string[];
          if ((await table.get(row.id)) || (await table.where('[kind+ref_type+ref_id+day]').equals(key).first())) continue;
          await table.add(row);
        } else if (name === 'achievements' || name === 'secrets') {
          if ((await table.get(row.id)) || (await table.where('code').equals(row.code as string).first())) continue;
          await table.add(row);
        } else if (name === 'habit_days') {
          const local = (await table.get(row.id)) as HabitDay | undefined;
          await table.put(local ? { ...mergeHabitDay(local, row as unknown as HabitDay), _dirty: 1 } : row);
        } else {
          const local = (await table.get(row.id)) as AnyRow | undefined;
          const reset = back && !!local && (name === 'profiles' || local.updated_at === since);
          if (local && !reset && local.updated_at >= row.updated_at) continue;
          if (reset) row.updated_at = new Date(Math.max(now().getTime(), Date.parse(local.updated_at) + 1)).toISOString();
          await table.put(row);
        }
        changed += 1;
      }
    }
  });
  return changed;
}

/** 'saved': the file is there. 'asked': the browser was asked to download it, and doesn't tell. 'no': he went back. */
export type FileSaved = 'saved' | 'asked' | 'no';
type SavePicker = (o: object) => Promise<{ createWritable(): Promise<{ write(t: string): Promise<void>; close(): Promise<void> }> }>;

/** Saves a backup as a file: Android's "save as", the laptop's, or else a download. */
export async function saveBackup(backup: Backup): Promise<FileSaved> {
  const name = `life-tracker-${backup.exported_at.slice(0, 10)}.json`;
  const text = JSON.stringify(backup, null, 2);
  if (isAndroid()) return (await savePhoneFile(name, text)) ? 'saved' : 'no';
  const pick = (window as { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  if (pick) {
    try {
      const file = await (await pick.call(window, { suggestedName: name, types: [{ description: 'Life Tracker backup', accept: { 'application/json': ['.json'] } }] })).createWritable();
      await file.write(text);
      await file.close();
      return 'saved';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'no';
      // Not allowed here: download it instead.
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'asked';
}
