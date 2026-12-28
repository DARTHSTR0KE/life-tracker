import { RULES } from './config';

/** From all points ever earned: level 1 at 0, level 2 at 1,000, then one for each 1,000. */
export function levelFor(earned: number): number {
  return Math.floor(Math.max(0, earned) / RULES.pointsPerLevel) + 1;
}

export function levelProgress(earned: number): { level: number; into: number; needed: number } {
  const safe = Math.max(0, earned);
  return { level: levelFor(safe), into: safe % RULES.pointsPerLevel, needed: RULES.pointsPerLevel };
}
