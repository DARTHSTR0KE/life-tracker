// What is already on a day, to suggest the first free gap in it.
import { useMemo } from 'react';
import { useEventPlans, usePlans, useSpecialDays } from '../data/hooks';
import { ruleOf, workOf } from '../data/settings';
import { busyOn, gapsOn, type BusyInput } from '../rules/busy';
import type { DayStop } from '../rules/fit';
import { addDays } from '../rules/day';
import { timeChips } from '../rules/when';
import { useDay, type Day } from './useDay';

/** Everything with a time, on any day (rules/busy.ts). */
export function useBusy(d: Day, ignoreId?: string): BusyInput {
  const plans = usePlans();
  const calendar = useEventPlans();
  const specialDays = useSpecialDays();
  return useMemo(
    () => ({ rule: ruleOf(d.settings), hours: d.hours, hasHours: !!d.settings.myDay, lunch: d.lunchAt, hour: d.helps.hour, tasks: d.tasks.filter((t) => t.id !== ignoreId), steps: d.steps, plans, calendar, specialDays }),
    [d, plans, calendar, specialDays, ignoreId],
  );
}

export function useWhen(ignoreId?: string) {
  const d = useDay();
  const on = useBusy(d, ignoreId);
  return useMemo(() => {
    const gaps = (day: string, minutes: readonly (number | null)[]) => gapsOn(on, workOf(d.settings), day, minutes, day === d.day ? d.clockMin : 0);
    return {
      today: d.day,
      tomorrow: addDays(d.day, 1),
      chips: (day: string) => timeChips(d.hours, day === d.day ? d.clockMin : undefined),
      /** The first free time that day, or null when it is full. */
      gap: (day: string, minutes: number | null): string | null => gaps(day, [minutes])[0],
      /** The same for a few in a row. */
      gaps,
      /** What has a time that day. */
      stops: (day: string): DayStop[] => busyOn(on, day).filter((b) => b.id),
    };
  }, [d, on]);
}
