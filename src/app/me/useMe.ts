// Points, streak, level, the last days, treats, badges and secrets.
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { useBalances, useInventory, useRewards, useSecrets, useStreakInfo, useTodayKey, useUnlocked } from '../../data/hooks';
import { BADGES, STREAK_MILESTONES } from '../../rules/achievements';
import { levelProgress } from '../../rules/levels';
import { useHidden } from '../../data/onlyMine';
import { secretsFound, secretsShown } from '../../rules/secrets';
import { lastSevenDays } from '../../rules/week';

export type DayMark = 'done' | 'freeze' | 'none' | 'today';
const GOOD = ['done', 'full'];

export function useMe() {
  const day = useTodayKey();
  const { pts, earned, weekPts } = useBalances();
  const { streak, best, doneCount, back } = useStreakInfo(day);
  const lp = levelProgress(earned);
  const inv = useInventory();
  const rewards = useRewards();
  const unlocked = useUnlocked();
  const found = useSecrets();
  const secrets = secretsShown(useHidden());
  const from = `${day.slice(0, 7)}-01`;
  const days = lastSevenDays(day);
  const first = days[0] < from ? days[0] : from;
  const statuses = useLiveQuery(async () => new Map((await db.habit_days.where('day').between(first, day, true, false).toArray()).map((d) => [d.day, d.status as string])), [first, day], new Map<string, string>());
  const good = doneCount >= 3 ? 1 : 0;
  return {
    day,
    pts,
    weekPts,
    streak,
    best,
    /** A streak that ended yesterday and comes back with a good day today. */
    back,
    freezes: inv?.freezes_held ?? 0,
    freezeSlots: inv?.freeze_slots ?? 2,
    level: lp.level,
    toNext: lp.needed - lp.into,
    levelPart: lp.into / lp.needed,
    goodDays: [...statuses].filter(([d, s]) => d >= from && GOOD.includes(s)).length + good,
    week: days.map((d): { day: string; mark: DayMark } => {
      const s = statuses.get(d);
      return { day: d, mark: d === day ? (good ? 'done' : 'today') : s && GOOD.includes(s) ? 'done' : s === 'frozen' || s === 'rest' || s === 'repaired' ? 'freeze' : 'none' };
    }),
    // What he can have now first, then the next ones.
    treats: [...rewards].sort((a, b) => Number(b.cost <= pts) - Number(a.cost <= pts) || a.cost - b.cost),
    badges: { have: unlocked.size, all: BADGES.length + STREAK_MILESTONES.length },
    secrets: { have: secretsFound(found, secrets), all: secrets.length },
  };
}
