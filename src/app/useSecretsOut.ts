// Which little secrets are out in the picture now (rules/secrets.ts), and what a tap on one does.
import { useEffect, useMemo, useState } from 'react';
import { useSpecialDays, useStreakInfo, useTasks } from '../data/hooks';
import { useHidden } from '../data/onlyMine';
import { findSecret } from '../data/secretsRepo';
import { ruleOf } from '../data/settings';
import { dayFrom, dayKey, istClock, minuteOfDay } from '../rules/day';
import { clearedBySix, todayTasks } from '../rules/route';
import { briefcaseSpot, hatOfWeek, secretsOut } from '../rules/secrets';
import { weekStart } from '../rules/time';
import type { SecretsOut } from '../scenes/SecretLayer';
import { useThemeStore } from '../theme/themeStore';
import { useFeedback } from './feedback';
import type { Day } from './useDay';

/** He hangs upside down this long after a task finished on its last day. */
const HANG_MIN = 10;
/** The spider comes down after this long without a touch. */
const SPIDER_MS = 12_000;

export async function tapSecret(code: string): Promise<void> {
  const first = await findSecret(code);
  useFeedback.getState().showSecret(code, first);
}

/** null: he switched them off. */
export function useSecretsOut(d: Day): SecretsOut | null {
  const theme = useThemeStore((s) => s.theme);
  const { settings, day, now } = d;
  const rule = ruleOf(settings);
  const specialDays = useSpecialDays();
  const tasks = useTasks();
  const hidden = useHidden();
  const { streak, best, doneCount } = useStreakInfo(day);
  const paused = usePaused(theme === 'skyline');
  const week = weekStart(day);
  const clock = istClock(now);
  const clockMin = clock.hour * 60 + clock.minute;
  const codes = useMemo(() => {
    const done = tasks.filter((t) => t.status === 'done' && t.completed_at && dayKey(t.completed_at, rule) === day).sort((a, b) => a.completed_at!.localeCompare(b.completed_at!));
    const last = done.at(-1);
    const minutes = done.map((t) => {
      const c = istClock(t.completed_at!);
      return minuteOfDay(c.hour * 60 + c.minute, dayFrom(day, rule));
    });
    const out = secretsOut({
      theme,
      day,
      weekStart: week,
      clockMin,
      clearedBySix: clearedBySix(todayTasks(tasks, day).length, minutes),
      doneOnLastDay: !!last && last.due_date === day && now.getTime() - Date.parse(last.completed_at!) < HANG_MIN * 60_000,
      bestToday: doneCount >= 3 && streak >= 3 && streak >= best,
      dateDay: !hidden && specialDays.some((s) => s.kind === 'date_day' && s.date === day),
      hardestFirst: done[0]?.quadrant === 1,
    });
    return [...out, ...(paused ? ['thread_spider'] : [])].join(' ');
  }, [tasks, day, theme, clockMin, streak, best, doneCount, specialDays, hidden, now, paused, week, rule]);
  // Same set, same object: nothing is drawn again when nothing changed.
  return useMemo(() => (settings.secrets ? { codes: new Set(codes.split(' ').filter(Boolean)), hat: hatOfWeek(week), spot: briefcaseSpot(week), onFind: (code: string) => void tapSecret(code) } : null), [codes, week, settings.secrets]);
}

/** True once nothing was touched for a while; stays so until you leave the screen. */
function usePaused(on: boolean): boolean {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!on || paused) return;
    let id = setTimeout(() => setPaused(true), SPIDER_MS);
    const again = () => {
      clearTimeout(id);
      id = setTimeout(() => setPaused(true), SPIDER_MS);
    };
    window.addEventListener('pointerdown', again);
    return () => {
      clearTimeout(id);
      window.removeEventListener('pointerdown', again);
    };
  }, [on, paused]);
  return on && paused;
}
