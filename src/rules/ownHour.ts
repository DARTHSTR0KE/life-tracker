// "One hour nobody gets" (rules/tries.ts): an hour of every work day that is taken. It goes through the
// day like an event of his calendar, so nothing is planned, suggested or asked in it.
import type { EventPlan } from './calendar';
import { minToHm, hmToMin } from './route';

export const OWN_HOUR = 'own-hour';
export function ownHour(day: string, time: string): EventPlan {
  const end = (hmToMin(time) + 60) % 1440;
  return {
    id: OWN_HOUR, title: 'Your hour', place: null, start_date: day, end_date: null, time, end_time: minToHm(end), kind: 'other', going_by: null, event: true,
    cal: { id: OWN_HOUR, calendar: OWN_HOUR, calendar_name: 'Nobody gets it', colour: null, title: 'Your hour', starts_at: `${day}T00:00:00Z`, ends_at: `${day}T01:00:00Z`, all_day: false, place: null },
  };
}
