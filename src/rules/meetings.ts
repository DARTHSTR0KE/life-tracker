// Meetings are part of today (docs/FEATURE-ROUND-4.md § 3): every timed event he shows that is not a
// task or a plan already. He ticks what he was at; Life Tracker never changes the calendar.
import { RULES } from './config';
import { eventLink, type CalEvent } from './calendar';
import { OWN_HOUR } from './ownHour';
import type { AwardSlot } from './types';

const plain = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
/** What comes again and again is called the same in the same calendar. */
export const seriesOf = (e: Pick<CalEvent, 'calendar' | 'title'>): string => `${e.calendar}|${plain(e.title)}`;
/** Does it come again, as far as the calendar was read? */
export const repeats = (e: CalEvent, all: readonly CalEvent[]): boolean => all.some((x) => x.id !== e.id && seriesOf(x) === seriesOf(e) && x.starts_at.slice(0, 10) !== e.starts_at.slice(0, 10));
/** The event's own key: the same after it moves; for one of a series, that day's. */
export const eventKey = (e: Pick<CalEvent, 'id' | 'link'>): string => eventLink(e);

export const met = (key: string): `met:${string}` => `met:${key}`;
export const notMe = (key: string): `notme:${string}` => `notme:${key}`;

/** Without what he said is not for him, once or each time: it is on no day and nothing rings for it. `facts`: kinds of the days' facts. */
export const forMe = <E extends CalEvent>(events: readonly E[], facts: ReadonlySet<string>, notMine: Readonly<Record<string, string>>): E[] => events.filter((e) => !facts.has(notMe(eventKey(e))) && !(seriesOf(e) in notMine));
/** It counts: it has a time, and it isn't the hour he keeps for himself. */
export const isMeeting = (e: Pick<CalEvent, 'all_day' | 'calendar'>): boolean => !e.all_day && e.calendar !== OWN_HOUR;
export const wasThere = (e: Pick<CalEvent, 'id' | 'link'>, facts: ReadonlySet<string>): boolean => facts.has(met(eventKey(e)));

export const meetingAward = (key: string, day: string): AwardSlot => ({ kind: 'meeting', refType: 'event', refId: key, day, pts: RULES.meeting.pts });

/** The two numbers of a day, the same on phone, laptop, pop-up, widgets and watch: never one total. */
export interface DayCount {
  todo: number;
  meetings: number;
}
const s = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
/** "11 to do, 6 meetings"; done with both: "All done"; null: there was nothing. */
export function countWords(c: DayCount, had: boolean): string | null {
  const parts = [c.todo ? `${c.todo} to do` : '', c.meetings ? s(c.meetings, 'meeting', 'meetings') : ''].filter(Boolean);
  return parts.length ? parts.join(', ') : had ? 'All done' : null;
}
