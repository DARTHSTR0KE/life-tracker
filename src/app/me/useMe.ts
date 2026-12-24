// Points, streak, level, the week, treats, badges and secrets.
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { useBalances, useInventory, useRewards, useSecrets, useStreakInfo, useTodayKey, useUnlocked } from '../../data/hooks';
import { BADGES, STREAK_MILESTONES } from '../../rules/achievements';
import { addDays } from '../../rules/day';
import { levelProgress } from '../../rules/levels';
import { SECRETS, secretInfo, secretsFound } from '../../rules/secrets';
import { useThemeStore } from '../../theme/themeStore';

export type DayMark = 'done' | 'freeze' | 'none' | 'today' | 'next';
const WD = new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'UTC' });

export function useMe() {
  const day = useTodayKey();
  const theme = useThemeStore((s) => s.theme);
  const { pts, xp } = useBalances();
  const { streak, best, doneCount } = useStreakInfo(day);
  const lp = levelProgress(xp);
  const inv = useInventory();
  const rewards = useRewards();
  const unlocked = useUnlocked();
  const found = useSecrets();
  const from = addDays(day, -5);
  const statuses = useLiveQuery(async () => new Map((await db.habit_days.where('day').between(from, day, true, true).toArray()).map((d) => [d.day, d.status])), [from, day], new Map<string, string>());
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(from, i);
    const st = statuses.get(d);
    const mark: DayMark = d === day ? (doneCount >= 3 ? 'done' : 'today') : d > day ? 'next' : st === 'done' || st === 'full' || st === 'repaired' ? 'done' : st === 'frozen' || st === 'rest' ? 'freeze' : 'none';
    return { day: d, label: d === day ? 'Today' : WD.format(new Date(`${d}T00:00:00Z`)), mark };
  });
  const here = SECRETS.filter((s) => s.theme === theme);
  const hereFound = here.filter((s) => found.has(s.code));
  // The nearest treats: what you can have now, then the next ones.
  const treats = [...rewards].sort((a, b) => Number(b.cost <= pts) - Number(a.cost <= pts) || a.cost - b.cost);
  return {
    pts,
    streak,
    best,
    freezes: inv?.freezes_held ?? 0,
    level: lp.level,
    toNext: lp.needed - lp.into,
    levelPart: lp.into / lp.needed,
    week,
    treats,
    badges: { have: unlocked.size, all: BADGES.length + STREAK_MILESTONES.length },
    secret: { last: hereFound.at(-1) ?? null, hint: here.find((s) => !found.has(s.code)) ?? null, here: hereFound.length, of: here.length, total: secretsFound(found), info: secretInfo },
  };
}
export type Me = ReturnType<typeof useMe>;
