// The phone's calendars and their events, as the app shows them. Pure: the phone reads
// (android CalendarPlugin), this names, picks and tidies. Never guests, notes or links.
import { stableId } from '../data/sync/ids';
import { istClock } from './day';
import { planWords } from './planKinds';
import type { TimedPlan } from './planTime';

/** A calendar as Android has it. Stays on the phone: owner and account are e-mail addresses. */
export interface PhoneCalendar {
  id: string;
  name: string;
  owner: string;
  account: string;
  type: string;
  colour: string;
  primary: boolean;
  canWrite: boolean;
  visible: boolean;
}
/** The same calendar as the app and the laptop know it. */
export interface CalendarInfo {
  key: string;
  name: string;
  colour: string;
  /** "Google Calendar", "This phone". */
  where: string;
  /** Shown until he says otherwise. */
  on: boolean;
  write: boolean;
  birthdays?: boolean;
}
/** One time of an event, as Android has it. */
export interface PhoneEvent {
  id: string;
  calendar: string;
  title: string;
  begin: number;
  end: number;
  allDay: boolean;
  place: string;
}
/** An event in the app. The laptop gets the same, without `event_id`. */
export interface CalEvent {
  id: string;
  calendar: string;
  calendar_name: string;
  colour: string | null;
  title: string;
  /** All day: midnight UTC of the first day and of the day after the last. */
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  place: string | null;
  /** The phone's own number for it, for "Open in Calendar". Only on the phone. */
  event_id?: string | null;
}

/** Read from yesterday to this many days ahead. */
export const EVENTS_BACK = 1;
export const EVENTS_AHEAD = 60;
const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const IST = 5.5 * 60 * MIN;

const isGoogle = (c: Pick<PhoneCalendar, 'type'>) => c.type === 'com.google';
const isBirthdays = (c: PhoneCalendar) => c.owner.includes('#contacts@') || /birthday/i.test(c.name);
const isHome = (mail: string) => /@(gmail|googlemail)\.com$/i.test(mail);

/**
 * The phone's calendars with plain names: his own are "Personal" and "Work" instead of e-mail
 * addresses, one that two accounts share (holidays) is there once, birthdays come last and off.
 * `phoneIds` stays on the phone.
 */
export function nameCalendars(list: readonly PhoneCalendar[]): (CalendarInfo & { phoneIds: string[] })[] {
  const seen = new Map<string, CalendarInfo & { phoneIds: string[]; rank: number }>();
  for (const c of list) {
    const shared = isGoogle(c) && c.owner ? c.owner : `${c.account}|${c.owner}|${c.name}`;
    const key = stableId('calendar', `${c.type}|${shared}`).slice(0, 8);
    const same = seen.get(key);
    if (same) {
      same.phoneIds.push(c.id);
      same.write ||= c.canWrite;
      continue;
    }
    const birthdays = isBirthdays(c);
    const mail = [c.name, c.owner].find((x) => x.includes('@') && !x.includes('group.')) ?? '';
    const own = c.primary || c.name.includes('@');
    const name = birthdays ? 'Birthdays' : own && isGoogle(c) ? (!mail || isHome(mail) ? 'Personal' : 'Work') : c.name.includes('@') ? 'Personal' : c.name.trim() || 'Calendar';
    const rank = birthdays ? 5 : own && isGoogle(c) ? (name === 'Personal' ? 0 : 1) : c.canWrite ? (isGoogle(c) ? 2 : 3) : 4;
    const info = { key, name, colour: c.colour, where: isGoogle(c) ? 'Google Calendar' : /exchange|outlook|office/i.test(c.type) ? 'Outlook' : 'On this phone', on: !birthdays && c.visible, write: c.canWrite && !birthdays, phoneIds: [c.id], rank };
    seen.set(key, birthdays ? { ...info, birthdays } : info);
  }
  const names = new Map<string, number>();
  return [...seen.values()]
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
    .map(({ rank: _, ...c }) => {
      const n = (names.get(c.name) ?? 0) + 1;
      names.set(c.name, n);
      return n > 1 ? { ...c, name: `${c.name} ${n}` } : c;
    });
}

/** Does he want to see this one? */
export const isShown = (c: Pick<CalendarInfo, 'key' | 'on'>, show: Readonly<Record<string, boolean>>): boolean => show[c.key] ?? c.on;
/** Where a new plan goes: the one he picked, else his first own one. Null: nowhere to write. */
export function planCalendar(list: readonly CalendarInfo[], picked: string | null): CalendarInfo | null {
  const can = list.filter((c) => c.write);
  return can.find((c) => c.key === picked) ?? can[0] ?? null;
}

/** What the phone read, as the app keeps it: without its own plans' events, and each thing once. */
export function toEvents(events: readonly PhoneEvent[], calendars: readonly (CalendarInfo & { phoneIds: string[] })[], own: ReadonlySet<string>): CalEvent[] {
  const byPhoneId = new Map(calendars.flatMap((c) => c.phoneIds.map((id) => [id, c] as const)));
  const order = new Map(calendars.map((c, i) => [c.key, i]));
  const once = new Map<string, CalEvent>();
  for (const e of [...events].sort((a, b) => (order.get(byPhoneId.get(a.calendar)?.key ?? '') ?? 99) - (order.get(byPhoneId.get(b.calendar)?.key ?? '') ?? 99))) {
    const c = byPhoneId.get(e.calendar);
    if (!c || own.has(e.id)) continue;
    const title = e.title.trim() || 'Busy';
    // The same meeting in two calendars.
    const same = `${title}|${e.begin}|${e.end}|${e.allDay}`;
    if (once.has(same)) continue;
    once.set(same, {
      id: stableId('calendar_event', `${c.key}|${e.id}|${e.begin}`),
      calendar: c.key,
      calendar_name: c.name,
      colour: c.colour || null,
      title: title.slice(0, 200),
      starts_at: new Date(e.begin).toISOString(),
      ends_at: new Date(Math.max(e.begin, e.end)).toISOString(),
      all_day: e.allDay,
      place: e.place.trim().slice(0, 200) || null,
      event_id: e.id,
    });
  }
  return [...once.values()].sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.title.localeCompare(b.title));
}

const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const istDay = (ms: number) => utcDay(ms + IST);
export const istTime = (ms: number): string => {
  const { hour, minute } = istClock(ms);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

/** When something is, in a plan's words (dates and India times). */
export function whenOf(begin: number, end: number, allDay: boolean): Pick<TimedPlan, 'start_date' | 'end_date' | 'time'> & { end_time: string | null } {
  if (allDay) {
    const [a, b] = [utcDay(begin), utcDay(Math.max(begin, end - 1))];
    return { start_date: a, end_date: b > a ? b : null, time: null, end_time: null };
  }
  const [a, b] = [istDay(begin), istDay(end)];
  return { start_date: a, end_date: b > a && end - begin >= DAY ? b : null, time: istTime(begin), end_time: end > begin ? istTime(end) : null };
}

export interface EventPlan extends TimedPlan {
  event: true;
  cal: CalEvent;
}
/** An event as the day sees it: its own time, and the scene its title asks for (when he wants that). */
export function eventPlan(e: CalEvent, scenes: boolean): EventPlan {
  const words = scenes ? planWords(e.title) : null;
  return { id: `cal:${e.id}`, title: e.title, place: e.place, ...whenOf(Date.parse(e.starts_at), Date.parse(e.ends_at), e.all_day), kind: words?.kind ?? 'other', going_by: words?.going_by ?? null, event: true, cal: e };
}

/** "Work calendar" under its title on the day. */
export const calendarNote = (e: Pick<CalEvent, 'calendar_name'>): string => (e.calendar_name === 'Personal' ? 'Google Calendar' : /^Work\b/.test(e.calendar_name) ? `${e.calendar_name} calendar` : e.calendar_name);

/** A plan made from an event remembers which, so the two never show together. */
export const FROM_EVENT = 'from:';
export const fromEvent = (e: Pick<CalEvent, 'id'>): string => `${FROM_EVENT}${e.id}`;
export const isFromEvent = (p: { calendar_event?: string | null }): boolean => !!p.calendar_event?.startsWith(FROM_EVENT);

const plain = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
/** Events that aren't one of his plans already (a plan and its own event never show twice). */
export function withoutPlans(events: readonly CalEvent[], plans: readonly (TimedPlan & { calendar_event?: string | null })[]): CalEvent[] {
  const live = plans.filter((p) => !p.deleted_at);
  const made = new Set(live.map((p) => p.calendar_event).filter((x) => x?.startsWith(FROM_EVENT)));
  const same = new Set(live.map((p) => `${plain(p.title)}|${p.start_date}|${p.time ?? ''}`));
  return events.filter((e) => {
    const w = whenOf(Date.parse(e.starts_at), Date.parse(e.ends_at), e.all_day);
    return !made.has(fromEvent(e)) && !same.has(`${plain(e.title)}|${w.start_date}|${w.time ?? ''}`);
  });
}

/** For the list: something that comes again and again (a daily call) is there once, the next time. */
export function nextOfEach<T extends TimedPlan>(events: readonly T[]): T[] {
  const seen = new Set<string>();
  return events.filter((e) => {
    const key = `${plain(e.title)}|${e.time ?? ''}`;
    return !seen.has(key) && !!seen.add(key);
  });
}
