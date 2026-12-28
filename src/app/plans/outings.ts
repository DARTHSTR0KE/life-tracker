// A plan as the pages see it, whichever of the two tables it is in: a day out for both and a movie
// night are special days, everything else is a plan.
import type { Plan, PlanStop, SpecialDay } from '../../data/db';
import { addDays, type DayRule } from '../../rules/day';
import { leaveFor, whatOfPlan, whatOfSpecial, type What } from '../../rules/outing';
import type { Quiet } from '../../rules/onlyMine';
import { FRIENDS, PARTNER, wayOf, type GoingBy } from '../../rules/planKinds';
import { comingPlans, planSpan } from '../../rules/planTime';
import { planPicture, type Picture } from '../../rules/scene';
import { titleOn, upcoming } from '../../rules/specialDays';
import { whoOfPlan, whoOfSpecial, type Who } from '../../rules/who';

export interface Outing {
  id: string;
  table: 'plan' | 'day';
  what: What;
  title: string;
  who: Who;
  /** For the two of them, while nothing may say so (rules/onlyMine.ts): the pages leave out who goes. */
  quiet: boolean;
  /** A name he typed himself ("Kabir"), never in the title. */
  name: string | null;
  date: string;
  endDate: string | null;
  time: string | null;
  endTime: string | null;
  place: string | null;
  film: string | null;
  apart: boolean;
  stops: PlanStop[];
  travel: number | null;
  /** When he leaves the house, said by himself or worked out from the way there. */
  leave: string | null;
  /** He leaves then because he said so, not because of the way there. */
  leaveSaid: boolean;
  tickets: boolean | null;
  bag: Plan['bag'];
  goingBy: GoingBy | null;
  weekly: boolean;
  /** "That's the day" was said. */
  settled: boolean;
  started: string | null;
  left: string | null;
  picture: Picture;
  plan: Plan | null;
  day: SpecialDay | null;
}

/** Its own time, else its first stop. */
export const startOf = (o: Pick<Outing, 'time' | 'stops'>): string | null => o.time ?? o.stops.find((s) => s.time)?.time ?? null;
const ownName = (name: string | null) => (name && name !== PARTNER && name !== FRIENDS ? name : null);
const leaving = (start: string | null, travel: number | null) => (start && travel ? leaveFor(start, travel) : null);
/** Something without a picture of its own shows who goes. */
const OUT: Record<Who, Picture> = { me: 'walk', both: 'date', friends: 'friends' };
export const pictureFor = (what: What, who: Who, o: { apart?: boolean; goingBy?: GoingBy | null } = {}): Picture =>
  what === 'movie_night'
    ? who === 'both'
      ? o.apart
        ? 'apart'
        : 'movie'
      : 'movie_1'
    : (planPicture({ id: '', title: '', start_date: '', end_date: null, time: null, place: null, kind: what === 'cinema' ? 'movie' : what, who, going_by: o.goingBy ?? null }, '') ?? OUT[who]);

export function ofPlan(p: Plan & Quiet, partner: string): Outing {
  const what = whatOfPlan(p);
  const who = whoOfPlan(p, partner);
  const stops = p.stops ?? [];
  const goingBy = what === 'trip' ? wayOf(p) : null;
  return {
    id: p.id, table: 'plan', what, title: p.title, who, quiet: !!p.quiet, name: ownName(p.with_name), date: p.start_date, endDate: p.end_date, time: p.time, endTime: p.end_time,
    place: p.place?.trim() || null, film: null, apart: false, stops, travel: p.travel_min, leave: p.leave_at ?? leaving(p.time ?? stops.find((s) => s.time)?.time ?? null, p.travel_min), leaveSaid: !!p.leave_at && !p.travel_min,
    tickets: p.tickets, bag: p.bag, goingBy, weekly: p.repeat_weekly, settled: true, started: null, left: p.left_at, picture: pictureFor(what, who, { goingBy }), plan: p, day: null,
  };
}
export function ofDay(d: SpecialDay & Quiet, partner: string, date = d.date ?? ''): Outing {
  const what = whatOfSpecial(d.kind);
  const who = whoOfSpecial(d, partner);
  return {
    id: d.id, table: 'day', what, title: titleOn(d, date, partner), who, quiet: !!d.quiet, name: ownName(d.with_name), date, endDate: null, time: d.time, endTime: null,
    place: null, film: d.film, apart: d.apart, stops: d.plan, travel: d.travel_min, leave: leaving(d.time ?? d.plan.find((s) => s.time)?.time ?? null, d.travel_min), leaveSaid: false,
    tickets: null, bag: null, goingBy: null, weekly: false, settled: d.plan_final, started: d.started_at, left: null, picture: pictureFor(what, who, d), plan: null, day: d,
  };
}
export const isOuting = (d: Pick<SpecialDay, 'kind'>): boolean => d.kind === 'date_day' || d.kind === 'movie_night';

const byStart = (a: Outing, b: Outing) => a.date.localeCompare(b.date) || (startOf(a) ?? '').localeCompare(startOf(b) ?? '') || a.title.localeCompare(b.title);

/** Everything still to come, by when it starts; a weekly one once, on its next day. */
export function comingOutings(plans: readonly Plan[], days: readonly SpecialDay[], now: Date | number, today: string, partner: string, rule?: DayRule): Outing[] {
  return [...comingPlans(plans, now, rule).map((p) => ofPlan(p, partner)), ...upcoming(days.filter(isOuting), today, partner).map((u) => ofDay(u.day, partner, u.date))].sort(byStart);
}
/** What was, newest first. */
export function pastOutings(plans: readonly Plan[], days: readonly SpecialDay[], now: number, today: string, partner: string, rule?: DayRule): Outing[] {
  return [
    ...plans.filter((p) => !p.repeat_weekly && !p.deleted_at && planSpan(p, rule).to <= now).map((p) => ofPlan(p, partner)),
    ...days.filter((d) => isOuting(d) && !d.deleted_at && !d.repeat_yearly && !!d.date && d.date < today).map((d) => ofDay(d, partner)),
  ].sort((a, b) => byStart(b, a));
}
/** Does it take this day (a trip: any of its days)? */
export const isOn = (o: Outing, day: string): boolean => (o.weekly ? day >= o.date && (Date.parse(day) - Date.parse(o.date)) % (7 * 86_400_000) === 0 : o.date <= day && (o.endDate ?? o.date) >= day);
export const nights = (o: Outing): number => (o.endDate && o.endDate > o.date ? Math.round((Date.parse(o.endDate) - Date.parse(o.date)) / 86_400_000) : 0);
/** The first working day after it, for "Work waits till Monday". */
export function backToWork(day: string, workDays: readonly number[]): string | null {
  for (let i = 1; i <= 7; i++) {
    const d = addDays(day, i);
    if (workDays.includes(new Date(`${d}T12:00:00Z`).getUTCDay())) return d;
  }
  return null;
}
