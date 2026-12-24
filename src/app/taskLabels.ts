import { addDays, dayKey, daysBetween, istClock } from '../rules/day';

const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'UTC' });
const short = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Neutral due label: "Today", "Tomorrow", "Mon", "12 Jan", or "From Mon" for overdue (never "late"). */
export function dueLabel(due: string | null, today: string): string {
  if (!due) return 'Someday';
  const d = daysBetween(today, due);
  const date = new Date(`${due}T00:00:00Z`);
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d < 0) return `From ${d >= -6 ? weekday.format(date) : short.format(date)}`;
  if (d < 7) return weekday.format(date);
  return short.format(date);
}

const longDay = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });
/** For something due later: "By tomorrow", "Before Friday", "Before 12 Jan". */
export function beforeLabel(due: string, today: string): string {
  const d = daysBetween(today, due);
  return d === 1 ? 'By tomorrow' : `Before ${d < 7 ? longDay.format(new Date(`${due}T00:00:00Z`)) : dueLabel(due, today)}`;
}

/** "Tomorrow, 11:00", "Monday 28", "17:10" */
export function whenBack(at: string | Date, today: string): string {
  const day = dayKey(at);
  const c = istClock(at);
  const time = `${c.hour}:${String(c.minute).padStart(2, '0')}`;
  return day === today ? time : `${dueLabel(day, today)}, ${time}`;
}

export function estimateLabel(min: number | null): string {
  if (!min) return '';
  return min >= 60 ? '~1 h+' : `~${min} min`;
}

export { addDays };
