import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../../data/db';
import { useNow, useSettings, useTodayKey } from '../../data/hooks';
import { ruleOf } from '../../data/settings';
import { namelessPlan } from '../../rules/planKinds';
import { partnerName } from '../../rules/partner';
import { comingPlans } from '../../rules/planTime';
import { occurrences } from '../../rules/notify';
import { addDays } from '../../rules/day';
import { ofDay, ofPlan, type Outing } from './outings';

/** One plan by its id, from whichever table; undefined: still looking, null: there is none any more. */
export function useOuting(id: string | undefined): Outing | null | undefined {
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const today = useTodayKey();
  const now = useNow(60_000);
  const rule = ruleOf(settings);
  const found = useLiveQuery(async () => (id ? { plan: await db.plans.get(id), day: await db.special_days.get(id) } : null), [id]);
  return useMemo(() => {
    if (found === undefined) return undefined;
    const { plan, day } = found ?? {};
    if (plan && !plan.deleted_at) {
      const p = namelessPlan(plan);
      return ofPlan((p.repeat_weekly && comingPlans([p], now, rule)[0]) || p, partner);
    }
    if (day && !day.deleted_at) return ofDay(day, partner, day.repeat_yearly ? (occurrences(day, today, addDays(today, 366))[0] ?? day.date ?? today) : (day.date ?? today));
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, partner, today, now.getTime(), rule]);
}
