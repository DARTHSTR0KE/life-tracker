// What is already on a day, to suggest the first free gap in it.
import { useMemo } from 'react';
import { useEventPlans, usePlans } from '../data/hooks';
import { ruleOf, workOf } from '../data/settings';
import { isWorkDay, mins, until } from '../rules/myDay';
import { plansOfDay, planSpan } from '../rules/planTime';
import type { DayStop } from '../rules/fit';
import { minutesLeft, suggestTimes } from '../rules/route';
import { addDays } from '../rules/day';
import { onDate } from '../rules/specialDays';
import { timeChips } from '../rules/when';
import { useSpecialDays } from '../data/hooks';
import { useDay } from './useDay';

const FILM_MIN = 180;

export function useWhen(ignoreId?: string) {
  const d = useDay();
  const plans = usePlans();
  const calendar = useEventPlans();
  const specialDays = useSpecialDays();
  return useMemo(() => {
    const rule = ruleOf(d.settings);
    const { hour } = d.helps;
    const busy = (day: string) => [
      ...(hour && (!d.settings.myDay || isWorkDay(day, d.hours)) ? [{ id: '', title: '', time: hour, minutes: 60 }] : []),
      ...d.tasks.filter((t) => t.id !== ignoreId && t.status === 'open' && t.plan_day === day && t.plan_time).map((t) => ({ id: t.id, title: t.title, time: t.plan_time!, minutes: minutesLeft(t, d.steps) })),
      ...[...plansOfDay(plans, day, rule), ...plansOfDay(calendar, day, rule)].filter((p) => p.time && planSpan(p, rule).first === day).map((p) => ({ id: p.id, title: p.title, time: p.time!, minutes: p.end_time ? until(mins(p.time!), mins(p.end_time)) : null })),
      ...onDate(specialDays, day).flatMap((s) => (s.time ? [{ id: s.id, title: s.title, time: s.time, minutes: s.kind === 'movie_night' ? FILM_MIN : null }] : [])),
    ];
    const gaps = (day: string, minutes: readonly (number | null)[]) => suggestTimes(minutes, busy(day), workOf(d.settings), day === d.day ? d.clockMin : 0, { off: !!d.settings.myDay && !isWorkDay(day, d.hours) });
    return {
      today: d.day,
      tomorrow: addDays(d.day, 1),
      chips: (day: string) => timeChips(d.hours, day === d.day ? d.clockMin : undefined),
      /** The first free time that day, or null when it is full. */
      gap: (day: string, minutes: number | null): string | null => gaps(day, [minutes])[0],
      /** The same for a few in a row. */
      gaps,
      /** What has a time that day. */
      stops: (day: string): DayStop[] => busy(day).filter((b) => b.id),
    };
  }, [d, plans, calendar, specialDays, ignoreId]);
}
