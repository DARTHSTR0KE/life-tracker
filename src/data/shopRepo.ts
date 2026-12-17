import { RULES } from '../rules/config';
import { canAfford, canBuyFreeze, doubleXpUntil, type PowerUp } from '../rules/shop';
import { repairableDay } from '../rules/streak';
import { closedDayRecords } from './achievementsRepo';
import { appendLedger, getInventory, newRow, now, pointsBalance, today, touched, uuid } from './base';
import { db, ME } from './db';

const TABLES = [db.ledger, db.inventory, db.habit_days, db.rewards, db.redemptions, db.profiles];

export class NotEnoughPointsError extends Error {}

async function spend(kind: string, refType: string, refId: string, cost: number, note: string): Promise<void> {
  if (!canAfford(await pointsBalance(), cost)) throw new NotEnoughPointsError(note);
  await appendLedger([{ ts: now().toISOString(), kind, xp_delta: 0, pts_delta: -cost, ref_type: refType, ref_id: refId, day: await today(), note }]);
}

export async function buyPowerUp(p: PowerUp): Promise<void> {
  await db.transaction('rw', TABLES, async () => {
    const inv = await getInventory();
    const cost = RULES.shop[p];
    if (p === 'freeze') {
      if (!canBuyFreeze(await pointsBalance(), inv.freezes_held, inv.freeze_slots)) throw new NotEnoughPointsError('freeze');
      await spend('purchase', 'shop', `freeze:${uuid()}`, cost, 'Streak freeze');
      await db.inventory.update(ME, touched({ freezes_held: inv.freezes_held + 1 }));
    } else if (p === 'repair') {
      const day = repairableDay(await closedDayRecords(), await today());
      if (!day) throw new Error('nothing to repair');
      await spend('purchase', 'shop', `repair:${day}`, cost, 'Streak repair');
      const row = await db.habit_days.where('day').equals(day).first();
      if (row) await db.habit_days.update(row.id, touched({ status: 'repaired' as const }));
    } else {
      await spend('purchase', 'shop', `double_xp:${uuid()}`, cost, 'Double-XP hour');
      await db.inventory.update(ME, touched({ double_xp_until: doubleXpUntil(now(), inv.double_xp_until) }));
    }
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
