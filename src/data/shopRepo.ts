import { RULES } from '../rules/config';
import { canAfford } from '../rules/shop';
import { appendLedger, getInventory, newRow, now, pointsBalance, today, touched, uuid } from './base';
import { db, ME } from './db';

const TABLES = [db.ledger, db.inventory, db.habit_days, db.rewards, db.redemptions, db.profiles];

export class NotEnoughPointsError extends Error {}

async function spend(kind: string, refType: string, refId: string, cost: number, note: string): Promise<void> {
  if (!canAfford(await pointsBalance(), cost)) throw new NotEnoughPointsError(note);
  await appendLedger([{ ts: now().toISOString(), kind, xp_delta: 0, pts_delta: -cost, ref_type: refType, ref_id: refId, day: await today(), note }]);
}

/** Double-XP hours are gone (docs/FEATURE-ROUND-4.md § 15): one that still runs comes back as its price, once. */
export async function payBackDoubleXp(): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    const until = (await getInventory()).double_xp_until;
    if (!until) return;
    await db.inventory.update(ME, touched({ double_xp_until: null }));
    if (Date.parse(until) <= now().getTime()) return;
    const row = { ts: now().toISOString(), kind: 'refund', xp_delta: 0, pts_delta: RULES.doubleXpPaid, ref_type: 'shop', ref_id: `double_xp:${until}`, day: await today(), note: 'Double-XP hour' };
    if (!(await db.ledger.where('kind').equals('refund').toArray()).some((r) => r.ref_id === row.ref_id)) await appendLedger([row]);
  });
}

export async function claimReward(rewardId: string): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    const reward = await db.rewards.get(rewardId);
    if (!reward || reward.deleted_at) return;
    const id = uuid();
    await spend('redeem', 'reward', id, reward.cost, reward.name);
    await db.redemptions.add({ ...newRow(), id, reward_id: rewardId, cost: reward.cost, claimed_at: now().toISOString() });
  });
}

export async function saveReward(input: { id?: string; name: string; cost: number }): Promise<void> {
  const name = input.name.trim();
  const cost = Math.max(1, Math.round(input.cost));
  if (!name) return;
  if (input.id) await db.rewards.update(input.id, touched({ name, cost }));
  else await db.rewards.add({ ...newRow(), name, cost, active: true, sort_order: Date.now() });
}

export async function removeReward(id: string): Promise<void> {
  await db.rewards.update(id, touched({ deleted_at: now().toISOString(), active: false }));
}
