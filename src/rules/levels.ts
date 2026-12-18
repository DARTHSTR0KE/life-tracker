import { RULES } from './config';

/** Level 1 at 0 XP, Level 2 at 1,000, then +1,000 per level. */
export function levelFor(xp: number): number {
  return Math.floor(Math.max(0, xp) / RULES.xpPerLevel) + 1;
}

export function levelProgress(xp: number): { level: number; into: number; needed: number } {
  const safe = Math.max(0, xp);
  return { level: levelFor(safe), into: safe % RULES.xpPerLevel, needed: RULES.xpPerLevel };
}

/** XP is doubled while a double-XP hour is running. Points never are. */
export function xpMultiplier(now: Date | string, doubleXpUntil: string | null | undefined): 1 | 2 {
  if (!doubleXpUntil) return 1;
  return new Date(now).getTime() < Date.parse(doubleXpUntil) ? 2 : 1;
}
