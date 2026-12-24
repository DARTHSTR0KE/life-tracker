// How plans read: icons, days and times.
import type { IconName } from '../../components/Icon';
import { dayKey, daysBetween, type DayRule } from '../../rules/day';
import { kindOf, wayOf, type GoingBy, type PlanKind } from '../../rules/planKinds';
import { manyDays, planSpan, shortName, type PlanMoment, type TimedPlan } from '../../rules/planTime';

export const KIND_ICON: Record<PlanKind, IconName> = { day_out: 'today', trip: 'plane', movie: 'film', show: 'music', dinner: 'food', friends: 'friends', gym: 'gym', wedding: 'rings', comic_con: 'mask', other: 'pin' };
const WAY_ICON: Record<GoingBy, IconName> = { flight: 'plane', train: 'train', bus: 'bus', car: 'car', ferry: 'ferry', two_wheeler: 'bike' };
export const planIcon = (p: TimedPlan): IconName => WAY_ICON[wayOf(p) ?? ('' as GoingBy)] ?? KIND_ICON[kindOf(p)];

const at = (day: string) => new Date(`${day}T12:00:00Z`);
const WEEKDAY = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const weekday = (day: string): string => WEEKDAY.format(at(day));
const dayMonth = (day: string) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
/** "Fri 5 Feb" */
export const shortDate = (day: string): string => `${weekday(day).slice(0, 3)} ${dayMonth(day)}`;
/** "16 to 18 Jan", "30 Mar to 2 Apr" */
export const dateRange = (a: string, b: string): string => (a.slice(0, 7) === b.slice(0, 7) ? `${Number(a.slice(8))} to ${dayMonth(b)}` : `${dayMonth(a)} to ${dayMonth(b)}`);
/** "today", "tomorrow", "in 4 days" */
export const inDays = (n: number): string => (n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

const BY: Record<GoingBy, string> = { flight: 'by flight', train: 'by train', bus: 'by bus', car: 'by car', ferry: 'by ferry', two_wheeler: 'by two-wheeler' };

/** The line under a plan in a list: "Thu, 21:30, PVR Juhu", "16 to 18 Jan, by ferry", "Every Monday, 08:00". */
export function planNote(p: TimedPlan, today: string, rule?: DayRule): string {
  const s = planSpan(p, rule);
  const soon = daysBetween(today, s.first) < 7;
  const long = manyDays(p);
  const way = kindOf(p) === 'trip' ? wayOf(p) : null;
  const when = p.repeat_weekly ? `Every ${weekday(p.start_date)}` : long && s.first <= today ? `Until ${daysBetween(today, s.last) < 7 ? weekday(s.last) : shortDate(s.last)}` : long ? dateRange(s.first, s.last) : s.first <= today ? 'Today' : soon ? weekday(s.first).slice(0, 3) : shortDate(s.first);
  return [when, long ? null : p.time, way && !soon ? BY[way] : null, p.place?.trim() && !(way && !soon) ? p.place.trim() : null].filter(Boolean).join(', ');
}

/** What Today says under the date when a plan has the day. Null: as always. */
export function dayLineOf(m: PlanMoment<TimedPlan> | null, today: string, rule?: DayRule): string | null {
  if (!m) return null;
  const { plan: p, phase } = m;
  const kind = kindOf(p);
  if (phase === 'eve') return `${shortName(p)} is tomorrow. Time to pack.`;
  if (phase === 'away') {
    const s = planSpan(p, rule);
    return s.last === today ? `Home from ${shortName(p)} today${p.end_time ? `, ${p.end_time}` : ''}` : `In ${shortName(p)} until ${daysBetween(today, s.last) < 7 ? weekday(s.last) : shortDate(s.last)}`;
  }
  if (kind === 'trip') return 'Travel day. The rest can wait.';
  if (kind === 'wedding') return 'Wedding day. The rest can wait.';
  if (kind === 'comic_con') return 'Comic con. The rest can wait.';
  return null;
}

const clock = (ms: number) => new Date(ms + 5.5 * 3_600_000).toISOString().slice(11, 16);
/** The small line on the card: "Tomorrow, 08:15", "Today, 14:35", "On now, until 23:30". */
export function cardWhen(m: PlanMoment<TimedPlan>, now: number, rule?: DayRule): string {
  const s = planSpan(m.plan, rule);
  const time = m.plan.time ? `, ${m.plan.time}` : '';
  if (m.phase === 'eve') return `Tomorrow${time}`;
  if (now >= s.from && m.phase === 'now' && kindOf(m.plan) !== 'trip') return manyDays(m.plan) ? 'On now' : `On now, until ${clock(s.to)}`;
  if (manyDays(m.plan) && s.first < dayKey(now, rule)) return `Until ${weekday(s.last)}`;
  return `Today${time}`;
}
/** When it is over or he is back: "Mon 8", "23:30". Null when nobody said. */
export function backText(p: TimedPlan): string | null {
  if (manyDays(p)) return `${weekday(p.end_date!).slice(0, 3)} ${Number(p.end_date!.slice(8))}`;
  return p.end_time || null;
}
