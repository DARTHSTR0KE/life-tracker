// How plans read: days and times.
import { daysBetween, type DayRule } from '../../rules/day';
import { kindOf } from '../../rules/planKinds';
import { planSpan, shortName, type PlanMoment, type TimedPlan } from '../../rules/planTime';
import { time12 } from '../../rules/clock12';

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

/** What Today says under the date when a plan has the day. Null: as always. */
export function dayLineOf(m: PlanMoment<TimedPlan> | null, today: string, rule?: DayRule): string | null {
  if (!m) return null;
  const { plan: p, phase } = m;
  const kind = kindOf(p);
  if (phase === 'eve') return `${shortName(p)} is tomorrow. Time to pack.`;
  if (phase === 'away') {
    const s = planSpan(p, rule);
    return s.last === today ? `Home from ${shortName(p)} today${p.end_time ? `, ${time12(p.end_time)}` : ''}` : `In ${shortName(p)} until ${daysBetween(today, s.last) < 7 ? weekday(s.last) : shortDate(s.last)}`;
  }
  if (kind === 'trip') return 'Travel day. The rest can wait.';
  if (kind === 'wedding') return 'Wedding day. The rest can wait.';
  if (kind === 'comic_con') return 'Comic con. The rest can wait.';
  return null;
}

