import { addDays, daysBetween } from '../rules/day';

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

export function estimateLabel(min: number | null): string {
  if (!min) return '';
  return min >= 60 ? '~1 h+' : `~${min} min`;
}

export { addDays };
