import { ensureSeeded, getSettings, now, updateSettings } from './base';
import { db } from './db';
import { afterFresh, freshTables, keepFresh, knownFresh, type FreshAlso } from './sync/fresh';
import { freshOnline, signedIn } from './sync/syncStore';
import { markRemote } from './sync/track';
import { SYNCED_TABLES } from './sync/tables';

/**
 * Start fresh: clears everything he did. Signed in: online first, all at once or not at all, then
 * here; his other devices follow when they sync. It never touches the phone's calendar. The screen
 * has saved a backup file before this is called.
 */
export async function startFresh(also: readonly FreshAlso[]): Promise<void> {
  if (signedIn()) await freshOnline(also);
  else await freshHere(also);
  await finishRestart();
  await endClocks();
}

/** Clocks that are only in his settings, and what he passed on today: the server's side doesn't know these. */
export async function endClocks(): Promise<void> {
  const none = { passed: null, playLimit: null, reading: null, outing: null };
  const s = await getSettings();
  if (Object.keys(none).some((k) => s[k as keyof typeof none] !== null)) await updateSettings(none);
}

/** Signed out: only this device. */
export async function freshHere(also: readonly FreshAlso[]): Promise<void> {
  const at = now().toISOString();
  await db.transaction('rw', db.tables, async (tx) => {
    markRemote(tx);
    for (const name of SYNCED_TABLES) {
      const table = db.table(name);
      const rows = await table.toArray();
      await table.clear();
      await table.bulkAdd(rows.flatMap((r) => afterFresh(name, r, also, at) ?? []).map((r) => ({ ...r, _dirty: 1 })));
    }
    await keepFresh(db, { ...(await knownFresh(db)), ...Object.fromEntries(freshTables(also).map((t) => [t, at])) });
  });
}

/** What every install starts with (his treats are the two usual ones again), if it isn't there. */
export async function finishRestart(): Promise<void> {
  await db.meta.delete('seeded');
  await ensureSeeded();
}
