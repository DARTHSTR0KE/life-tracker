import type { CalendarInfo } from '../rules/calendar';

/** In `meta`: which calendars the phone has and when it last read (or, on the laptop, sent) them. */
export const CALENDARS = 'calendar:state';
export interface CalendarState {
  calendars: CalendarInfo[];
  /** ISO time. */
  at: string;
}
