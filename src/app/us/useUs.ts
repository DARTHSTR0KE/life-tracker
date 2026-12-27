// Plans: days together, what is next for both, what is coming up and what has been. While only his own
// things show, the rows come without the two of them already (data/hooks.ts).
import { useMemo } from 'react';
import { useNow, usePlans, useSettings, useSpecialDays, useTodayKey } from '../../data/hooks';
import { ruleOf } from '../../data/settings';
import { partnerName } from '../../rules/partner';
import { nextDateDayCard } from '../../rules/plans';
import { liveDay } from '../../rules/scene';
import { daysTogether, officialDay } from '../../rules/specialDays';
import { comingOutings, pastOutings } from '../plans/outings';

export function useUs() {
  const today = useTodayKey();
  const now = useNow(60_000);
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const days = useSpecialDays();
  const plans = usePlans();
  const rule = ruleOf(settings);
  return useMemo(() => {
    const coming = comingOutings(plans, days, now, today, partner, rule);
    const card = nextDateDayCard(days, today, partner);
    const live = liveDay(days, now, rule, settings.myDay);
    const off = officialDay(days);
    return {
      today,
      partner,
      days,
      together: daysTogether(days, today),
      since: off ? `${off.since_year}-${String(off.month).padStart(2, '0')}-${String(off.day).padStart(2, '0')}` : null,
      /** A free day to suggest when nothing is planned for the two of them. */
      free: card.kind === 'suggest' ? card.date : null,
      live,
      coming,
      next: (live && coming.find((o) => o.id === live.id)) || (coming.find((o) => o.who === 'both') ?? coming[0]) || null,
      been: pastOutings(plans, days, now.getTime(), today, partner, rule),
    };
  }, [days, plans, today, partner, now, rule, settings.myDay]);
}
export type Us = ReturnType<typeof useUs>;
