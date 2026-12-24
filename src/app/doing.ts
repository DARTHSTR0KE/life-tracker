import { addDays, minuteOfDay, type DayRule } from '../rules/day';
import type { OnThing } from '../rules/deck';
import { kindOf, USUAL_LENGTH } from '../rules/planKinds';
import { planSpan, spellOut, type TimedPlan } from '../rules/planTime';
import { isCall, LUNCH_MIN } from '../rules/scene';

const MIN = 60_000;
export const LUNCH = 'lunch';

/** What is on at this moment that is not a task: lunch, a plan, a call, a date day, a film. */
export function doingNow(i: { now: number; day: string; from: number; dayMin: number; lunch: string | null; plans: readonly TimedPlan[]; calendar: readonly TimedPlan[]; rule: DayRule; live: { id: string; kind: 'date' | 'movie'; title: string; from: number; to: number | null } | null }): OnThing[] {
  const out: OnThing[] = [];
  if (i.live) out.push(i.live);
  const near = [...spellOut(i.plans, i.day, addDays(i.day, 1)), ...spellOut(i.calendar, i.day, addDays(i.day, 1))] as (TimedPlan & { id: string })[];
  const on = near
    .map((p) => ({ p, s: planSpan(p, i.rule) }))
    .filter(({ p, s }) => s.timed && s.leave <= i.now && i.now < s.to && !(p.end_date && p.end_date > p.start_date))
    .sort((a, b) => b.s.from - a.s.from);
  for (const { p, s } of on) {
    const kind = kindOf(p);
    out.push({ id: p.id, kind: p.event ? 'event' : 'plan', title: p.title, from: s.leave, to: p.end_time || USUAL_LENGTH[kind] !== null ? s.to : null, counts: kind === 'gym' || isCall(p.title) });
  }
  if (i.lunch) {
    const start = minuteOfDay(i.lunch, i.from);
    if (i.dayMin >= start && i.dayMin < start + LUNCH_MIN) out.push({ id: LUNCH, kind: 'lunch', title: 'Lunch', from: i.now - (i.dayMin - start) * MIN, to: i.now + (start + LUNCH_MIN - i.dayMin) * MIN });
  }
  return out;
}
