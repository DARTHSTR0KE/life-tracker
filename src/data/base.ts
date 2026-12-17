import { dayKey } from '../rules/day';
import type { LedgerDraft } from '../rules/types';
import { db, ME, type Inventory, type LedgerRow, type Row } from './db';
import { DEFAULT_SETTINGS, withDefaults, type Settings } from './settings';
import { RULES } from '../rules/config';

let clock: () => Date = () => new Date();

/** Tests can freeze time. */
export function setClock(fn: () => Date): void {
  clock = fn;
}

export function now(): Date {
  return clock();
}

export function uuid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function newRow(): Row {
  const ts = now().toISOString();
  return { id: uuid(), user_id: null, created_at: ts, updated_at: ts, deleted_at: null };
}

export function touched<T extends object>(patch: T): T & { updated_at: string } {
  return { ...patch, updated_at: now().toISOString() };
}

export async function getSettings(): Promise<Settings> {
  return withDefaults((await db.profiles.get(ME))?.settings);
}

export async function today(): Promise<string> {
  return dayKey(now(), (await getSettings()).rolloverMin);
}

export async function getInventory(): Promise<Inventory> {
  const inv = await db.inventory.get(ME);
  if (inv) return inv;
  const fresh: Inventory = { ...newRow(), id: ME, freezes_held: 0, freeze_slots: RULES.streak.freezeSlots, double_xp_until: null };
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
    rows.push({ ...newRow(), ...d });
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
    if (!(await db.profiles.get(ME))) await db.profiles.put({ ...newRow(), id: ME, settings: { ...DEFAULT_SETTINGS } });
    await getInventory();
    await db.rewards.bulkAdd(
      RULES.defaultRewards.map((r, i) => ({ ...newRow(), name: r.name, cost: r.cost, active: true, sort_order: i })),
    );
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
