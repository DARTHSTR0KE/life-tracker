// The two of you: days together, what is next, what is coming up and what has been.
import { useMemo } from 'react';
import type { IconName } from '../../components/Icon';
import type { Plan, SpecialDay } from '../../data/db';
import { useNow, usePlans, useSettings, useSpecialDays, useTodayKey } from '../../data/hooks';
import { addDays, daysBetween } from '../../rules/day';
import { partnerName } from '../../rules/partner';
import { nextDateDayCard } from '../../rules/plans';
import { comingPlans, planSpan } from '../../rules/planTime';
import { planIcon } from '../plans/planText';
import { liveDay } from '../../rules/scene';
import { daysTogether, GROUP_LABEL, titleOn, togetherSince, upcoming } from '../../rules/specialDays';
import { ruleOf } from '../../data/settings';

export interface UsRow {
  id: string;
  date: string;
  title: string;
  note: string;
  icon: IconName;
  day?: SpecialDay;
  plan?: Plan;
}

/** When a date day starts: its own time, else the first stop of its plan. */
export const dateTime = (d: SpecialDay): string | null => d.time ?? d.plan.find((p) => p.time)?.time ?? null;

function dayRow(d: SpecialDay, date: string, title: string, partner: string): UsRow {
  const base = { id: d.id, date, day: d };
  if (d.kind === 'date_day') return { ...base, title, note: dateTime(d) ?? 'All day', icon: 'us' };
  if (d.kind === 'movie_night') return { ...base, title: d.apart ? `${title}, apart` : title, note: [d.time, d.film].filter(Boolean).join(', ') || 'Film not picked yet', icon: 'film' };
  if (d.kind === 'birthday') return { ...base, title, note: d.group === 'partner' ? partner : d.group ? GROUP_LABEL[d.group] : 'Birthday', icon: 'cake' };
  return { ...base, title, note: d.kind === 'anniversary' ? 'Anniversary' : 'Special day', icon: d.kind === 'anniversary' ? 'us' : 'star' };
}
/** `p` can be one time of a weekly plan; `whole` is the plan itself. */
function planRow(p: Plan, whole: Plan): UsRow {
  const nights = p.end_date && p.end_date > p.start_date ? daysBetween(p.start_date, p.end_date) : 0;
  return { id: p.id, date: p.start_date, title: p.title, note: [nights ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : '', p.time, p.place].filter(Boolean).join(', ') || 'All day', icon: planIcon(p), plan: whole };
}

export function useUs() {
  const today = useTodayKey();
  const now = useNow(60_000);
  const settings = useSettings();
  const partner = partnerName(settings.partnerName);
  const days = useSpecialDays();
  const plans = usePlans();
  const rule = ruleOf(settings);
  return useMemo(() => {
    const up = upcoming(days, today, partner);
    const coming = [...up.map((u) => dayRow(u.day, u.date, u.title, partner)), ...comingPlans(plans, now, rule).map((p) => planRow(p, plans.find((x) => x.id === p.id) ?? p))].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
    const been = [
      ...days.filter((d) => !!d.date && !d.repeat_yearly && d.date < today).map((d) => dayRow(d, d.date!, titleOn(d, d.date!, partner), partner)),
      ...plans.filter((p) => !p.repeat_weekly && planSpan(p, rule).to <= now.getTime()).map((p) => planRow(p, p)),
    ].sort((a, b) => b.date.localeCompare(a.date));
    const card = nextDateDayCard(days, today, partner);
    return {
      today,
      partner,
      together: daysTogether(days, today),
      since: togetherSince(days, today),
      card,
      next: card.kind === 'next' ? (days.find((d) => d.id === card.id) ?? null) : null,
      movie: up.find((u) => u.day.kind === 'movie_night' && u.inDays === 0)?.day ?? null,
      live: liveDay(days, now, rule, settings.myDay),
      coming,
      been,
      tomorrow: addDays(today, 1),
    };
  }, [days, plans, today, partner, now, rule]);
}
export type Us = ReturnType<typeof useUs>;
