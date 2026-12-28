import { RULES } from './config';

export function canAfford(balance: number, cost: number): boolean {
  return balance >= cost;
}

/** ₹ treat budget shown beside the balance. */
export function treatBudget(pts: number, factor: number = RULES.treatFactor): number {
  return Math.max(0, Math.floor(pts * factor));
}
