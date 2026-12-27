// The two of you: days together, what is next for both, what is coming up and what has been.
import { useMemo } from 'react';
import { useNow, usePlans, useSettings, useSpecialDays, useTodayKey } from '../../data/hooks';
import { ruleOf } from '../../data/settings';
import { partnerName } from '../../rules/partner';
import { nextDateDayCard } from '../../rules/plans';
import { liveDay } from '../../rules/scene';
import { daysTogether, officialDay } from '../../rules/specialDays';
import { plainTitle, soloOf } from '../../rules/onlyMine';
import { useHidden } from '../onlyMine';
import { comingOutings, pastOutings, type Outing } from '../plans/outings';

export function useUs() {
  const today = useTodayKey();
  const now = useNow(60_000);
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const days = useSpecialDays();
  const plans = usePlans();
  const rule = ruleOf(settings);
  const hidden = useHidden();
  return useMemo(() => {
    const plain = (o: Outing): Outing => (hidden ? { ...o, title: plainTitle(o.title, partner, o.what), picture: soloOf(o.picture), apart: false } : o);
    const coming = comingOutings(plans, days, now, today, partner, rule).map(plain);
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
      next: (live && coming.find((o) => o.id === live.id)) || (hidden ? coming[0] : coming.find((o) => o.who === 'both') ?? coming[0]) || null,
      been: pastOutings(plans, days, now.getTime(), today, partner, rule).map(plain),
    };
  }, [days, plans, today, partner, now, rule, settings.myDay, hidden]);
}
export type Us = ReturnType<typeof useUs>;
