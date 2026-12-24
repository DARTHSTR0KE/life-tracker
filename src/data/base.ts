import { dayKey } from '../rules/day';
import { ledgerKey } from '../rules/ledger';
import { now } from './clock';
import { ids } from './sync/ids';
import type { LedgerDraft } from '../rules/types';
import { db, ME, type Inventory, type LedgerRow, type Row } from './db';
import { DEFAULT_SETTINGS, ruleOf, withDefaults, type Settings } from './settings';
import { RULES } from '../rules/config';

export { now, setClock } from './clock';

export function uuid(): string {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  // randomUUID needs a secure context (https/localhost); getRandomValues works everywhere.
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

let lastRowMs = 0;
/** Things added in the same instant still keep their order: each gets its own millisecond. */
function rowMs(): number {
  const ms = now().getTime();
  return (lastRowMs = ms <= lastRowMs && lastRowMs - ms < 1000 ? lastRowMs + 1 : ms);
}

export function newRow(): Row {
  const updated_at = now().toISOString();
  return { id: uuid(), user_id: null, created_at: new Date(rowMs()).toISOString(), updated_at, deleted_at: null };
}

/**
 * Rows a fresh device creates on its own (default settings, empty inventory, default rewards)
 * are stamped as old as possible, so on first sync any real change from another device wins.
 */
export const SEED_TS = '1970-01-01T00:00:00.000Z';

export function seedRow(): Row {
  return { ...newRow(), created_at: SEED_TS, updated_at: SEED_TS };
}

export function touched<T extends object>(patch: T): T & { updated_at: string } {
  return { ...patch, updated_at: now().toISOString() };
}

export async function getSettings(): Promise<Settings> {
  return withDefaults((await db.profiles.get(ME))?.settings);
}

export async function today(): Promise<string> {
  return dayKey(now(), ruleOf(await getSettings()));
}

export async function getInventory(): Promise<Inventory> {
  const inv = await db.inventory.get(ME);
  if (inv) return inv;
  const fresh: Inventory = { ...seedRow(), id: ME, freezes_held: 0, freeze_slots: RULES.streak.freezeSlots, double_xp_until: null };
  await db.inventory.put(fresh);
  return fresh;
}

/** Append rows to the ledger. The only way points or XP ever change. */
export async function appendLedger(drafts: readonly (LedgerDraft | null)[]): Promise<{ xp: number; pts: number }> {
  let xp = 0;
  let pts = 0;
  const rows: LedgerRow[] = [];
  for (const d of drafts) {
    if (!d) continue;
    rows.push({ ...newRow(), ...d, id: ids.ledger(ledgerKey(d)) });
    xp += d.xp_delta;
    pts += d.pts_delta;
  }
  if (rows.length) await db.ledger.bulkAdd(rows);
  return { xp, pts };
}

export async function pointsBalance(): Promise<number> {
  let pts = 0;
  await db.ledger.each((r) => {
    pts += r.pts_delta;
  });
  return pts;
}

/** First run on this device: profile, inventory and the two default rewards. */
export async function ensureSeeded(): Promise<void> {
  await db.transaction('rw', [db.profiles, db.inventory, db.rewards, db.meta], async () => {
    if (await db.meta.get('seeded')) return;
    if (!(await db.profiles.get(ME))) await db.profiles.put({ ...seedRow(), id: ME, settings: { ...DEFAULT_SETTINGS } });
    await getInventory();
    // Add the default rewards unless sync already brought them down (same stable ids).
    for (const [i, r] of RULES.defaultRewards.entries()) {
      const id = ids.reward(r.name);
      if (!(await db.rewards.get(id))) await db.rewards.add({ ...seedRow(), id, name: r.name, cost: r.cost, active: true, sort_order: i });
    }
    await db.meta.put({ key: 'seeded', value: now().toISOString() });
  });
}

export async function updateSettings(patch: Partial<Settings>): Promise<void> {
  const current = await getSettings();
  const profile = await db.profiles.get(ME);
  const next = { ...current, ...patch };
  if (profile) await db.profiles.update(ME, touched({ settings: next }));
  else await db.profiles.put({ ...newRow(), id: ME, settings: next });
}

/** Done with something that is not a task (lunch, a plan, a call). Returns how to take it back. */
export async function passOn(id: string): Promise<() => Promise<void>> {
  const day = await today();
  const { passed } = await getSettings();
  const ids = passed?.day === day ? passed.ids : [];
  await updateSettings({ passed: { day, ids: [...ids.filter((x) => x !== id), id] } });
  return () => updateSettings({ passed: ids.length ? { day, ids } : null });
}
