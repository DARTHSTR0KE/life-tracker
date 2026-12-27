import { useMemo } from 'react';
import { linesFor } from '../content/messages';
import { now } from '../data/base';
import { useEventPlans, useNow, usePlans, useSettings, useSpecialDays, useTasks, useTodayKey } from '../data/hooks';
import { ruleOf } from '../data/settings';
import { pausedUntil } from '../platform/nudgeLog';
import { eveningDays, type EveningDay } from '../rules/evening';
import { movieNightPause } from '../rules/specialDays';
import { useThemeStore } from '../theme/themeStore';

/** The evening reminders ahead, with what is open now (rules/evening.ts). `here`: for this laptop, with its own pause. */
export function useEvening(here = true): EveningDay[] {
  const theme = useThemeStore((s) => s.theme);
  const settings = useSettings();
  const day = useTodayKey();
  const tasks = useTasks();
  const plans = usePlans();
  const events = useEventPlans();
  const specialDays = useSpecialDays();
  const tick = useNow(15 * 60_000);
  return useMemo(() => {
    const t = now().getTime();
    return eveningDays({
      now: t,
      day,
      time: settings.remind.evening ? settings.remind.eveningAt : null,
      rolloverMin: ruleOf(settings),
      myDay: settings.myDay,
      tasks,
      plans: [...plans, ...events],
      specialDays,
      pausedUntil: Math.max((here && pausedUntil()) || 0, movieNightPause(specialDays, t) ?? 0) || null,
      lines: linesFor(theme, 'evening'),
      light: settings.light,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, settings, day, tasks, plans, events, specialDays, tick, here]);
}
