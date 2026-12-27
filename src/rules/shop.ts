import { RULES } from './config';

export type PowerUp = 'freeze' | 'repair' | 'doubleXp';

export function canAfford(balance: number, cost: number): boolean {
  return balance >= cost;
}

export function canBuyFreeze(balance: number, held: number, slots: number): boolean {
  return held < slots && canAfford(balance, RULES.shop.freeze);
}

/** A new double-XP hour starts now, or extends one that is still running. */
export function doubleXpUntil(now: Date, current: string | null | undefined): string {
  const start = Math.max(now.getTime(), current ? Date.parse(current) : 0);
  return new Date(start + RULES.shop.doubleXpMinutes * 60_000).toISOString();
}

/** ₹ treat budget shown beside the balance. */
export function treatBudget(pts: number, factor: number = RULES.treatFactor): number {
  return Math.max(0, Math.floor(pts * factor));
}

