// The phone's calendars and their events, as the app shows them. Pure: the phone reads
// (android CalendarPlugin), this names, picks and tidies. Never guests, notes or links.
import { leaveFor } from './outing';
import { stableId } from '../data/sync/ids';
import { istClock } from './day';
import { planWords } from './planKinds';
import type { TimedPlan } from './planTime';

/** A calendar as Android has it. Stays on the phone. */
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
  /** Its own name, or its e-mail address when that is its name. */
  name: string;
  /** The e-mail address under the name. For his own account and screens only, never in a report. */
  address?: string;
  colour: string;
  /** "Google Calendar", "On this phone". */
  where: string;
  /** From a work account. */
  work?: boolean;
  /** Only on this phone (Samsung Calendar, My calendar): in the closed group, off at first. */
  device?: boolean;
  /** Keys it had when each account's copy was a calendar of its own: a choice made then still counts. */
  was?: string[];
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
  /** One of a series; `original` and `originalAt` when this one was moved out of it. */
  repeats?: boolean;
  original?: string;
  originalAt?: number;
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
  /** The same after it moves; for one of a series, the one of that day. */
  link?: string | null;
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

const isMail = (s: string) => /^[^@\s]+@[^@\s]+$/.test(s) && !/@(group|resource|import)\./i.test(s);
/** "en.indian#holiday@…" and "en-gb.indian#holiday@…" are both the holidays of "indian". */
const holidayRegion = (owner: string) => /^(?:[\w-]+\.)?([\w-]+?)(?:\.official)?#holiday@/i.exec(owner)?.[1].toLowerCase() ?? null;
const isOffice = (c: PhoneCalendar) => /exchange|outlook|office|\beas\b/i.test(c.type);
const isDevice = (c: PhoneCalendar) => !isGoogle(c) && !isOffice(c) && (/local|samsung|osp\.app|sec\.android|contacts/i.test(c.type) || !isMail(c.account));
const keyOf = (c: PhoneCalendar, of: string) => stableId('calendar', `${c.type}|${of}`).slice(0, 8);

/**
 * The phone's calendars, each with its own name and its e-mail address: his own first, then the
 * others, holidays once however many accounts have them, birthdays last and off.
 * `phoneIds` stays on the phone.
 */
export function nameCalendars(list: readonly PhoneCalendar[]): (CalendarInfo & { phoneIds: string[] })[] {
  const seen = new Map<string, CalendarInfo & { phoneIds: string[]; rank: number }>();
  for (const c of list) {
    const old = keyOf(c, isGoogle(c) && c.owner ? c.owner : `${c.account}|${c.owner}|${c.name}`);
    const region = isGoogle(c) ? holidayRegion(c.owner) : null;
    const key = region ? keyOf(c, `holiday:${region}`) : old;
    const same = seen.get(key);
    if (same) {
      same.phoneIds.push(c.id);
      same.write ||= c.canWrite;
      if (region && !same.was!.includes(old)) same.was!.push(old);
      continue;
    }
    const birthdays = isBirthdays(c);
    const device = isDevice(c);
    const address = birthdays || region ? '' : ([c.owner, c.account].find(isMail) ?? '');
    const own = isGoogle(c) && (c.primary || isMail(c.name));
    const work = !birthdays && !region && (isOffice(c) || (isGoogle(c) && isMail(c.account) && !isHome(c.account)));
    const name = birthdays ? 'Birthdays' : c.name.trim() || address || 'Calendar';
    const rank = birthdays ? 5 : own ? (isHome(address) || !address ? 0 : 1) : c.canWrite ? (isGoogle(c) ? 2 : 3) : 4;
    seen.set(key, {
      key,
      name,
      ...(address && address.toLowerCase() !== name.toLowerCase() ? { address } : {}),
      colour: c.colour,
      where: isGoogle(c) ? 'Google Calendar' : isOffice(c) ? 'Outlook' : 'On this phone',
      on: !birthdays && !device && c.visible,
      write: c.canWrite && !birthdays,
      ...(work ? { work } : {}),
      ...(device ? { device } : {}),
      ...(birthdays ? { birthdays } : {}),
      ...(region ? { was: [old] } : {}),
      phoneIds: [c.id],
      rank,
    });
  }
  return [...seen.values()].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name)).map(({ rank: _, ...c }) => c);
}

/** Does he want to see this one? */
export const isShown = (c: Pick<CalendarInfo, 'key' | 'on' | 'was'>, show: Readonly<Record<string, boolean>>): boolean =>
  // Three copies of the holidays, two switched off: he wants it once.
  show[c.key] ?? (c.was ? c.was.some((k) => show[k] ?? c.on) : c.on);
/** "Family, me@gmail.com" on one line. */
export const fullName = (c: Pick<CalendarInfo, 'name' | 'address'>): string => [c.name, c.address].filter(Boolean).join(', ');
/** Where a new plan goes: the one he picked, else his first own one. Null: nowhere to write. */
export function planCalendar(list: readonly CalendarInfo[], picked: string | null): CalendarInfo | null {
  const can = list.filter((c) => c.write);
  return can.find((c) => c.key === picked) ?? can[0] ?? null;
}

const linkOf = (key: string, e: PhoneEvent): string => {
  const at = e.originalAt || e.begin;
  return stableId('calendar_link', e.repeats || e.original ? `${key}|${e.original || e.id}|${e.allDay ? utcDay(at) : istDay(at)}` : `${key}|${e.id}`);
};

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
      link: linkOf(c.key, e),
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
/** `way`: minutes he needs to get there ("Time to get there"); he leaves so long before. */
export function eventPlan(e: CalEvent, scenes: boolean, way = 0): EventPlan {
  const words = scenes ? planWords(e.title) : null;
  const when = whenOf(Date.parse(e.starts_at), Date.parse(e.ends_at), e.all_day);
  return { id: `cal:${e.id}`, title: e.title, place: e.place, ...when, ...(way && when.time ? { leave_at: leaveFor(when.time, way) } : {}), kind: words?.kind ?? 'other', going_by: words?.going_by ?? null, event: true, cal: e };
}

/** From a work account, as far as the name says: its address, or "Work" from an earlier version. */
export const looksWork = (e: Pick<CalEvent, 'calendar_name'>): boolean => /^Work\b/.test(e.calendar_name) || (isMail(e.calendar_name) && !isHome(e.calendar_name));
/** Under its title on the day: "Work calendar", "Google Calendar" or the calendar's name, never an address. */
export const calendarNote = (e: Pick<CalEvent, 'calendar_name'>): string => (looksWork(e) ? 'Work calendar' : isMail(e.calendar_name) || e.calendar_name === 'Personal' ? 'Google Calendar' : e.calendar_name);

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

// --- "Make it a task" ---

export interface EventTask {
  title: string;
  status: string;
  deleted_at?: string | null;
  plan_day?: string | null;
  plan_time?: string | null;
  /** The event it was made from, and when that was as last seen. */
  calendar_event?: string | null;
  calendar_event_at?: string | null;
}
export const eventLink = (e: Pick<CalEvent, 'id' | 'link'>): string => e.link ?? e.id;
const dayTime = (day: string | null | undefined, time: string | null | undefined) => [day, time].filter(Boolean).join(' ');
/** "2026-12-23 15:00", or only the day. */
export function eventAt(e: CalEvent): string {
  const w = whenOf(Date.parse(e.starts_at), Date.parse(e.ends_at), e.all_day);
  return dayTime(w.start_date, w.time);
}

/** Events that are a task now are there once, as the task. The task deleted, the event is back. */
export function withoutTasks(events: readonly CalEvent[], tasks: readonly EventTask[]): CalEvent[] {
  const live = tasks.filter((t) => t.calendar_event && !t.deleted_at);
  if (!live.length) return [...events];
  const made = new Set(live.map((t) => t.calendar_event));
  // A new phone gives its events new numbers.
  const same = new Set(live.map((t) => `${plain(t.title)}|${t.calendar_event_at ?? ''}`));
  return events.filter((e) => !made.has(eventLink(e)) && !same.has(`${plain(e.title)}|${eventAt(e)}`));
}

/** The event moved: its open task goes along, unless he gave it another time himself. Null: nothing to do. */
export function followEvent(t: EventTask, events: readonly CalEvent[]): Pick<EventTask, 'plan_day' | 'plan_time' | 'calendar_event_at'> | null {
  if (!t.calendar_event || t.deleted_at || t.status !== 'open') return null;
  const e = events.find((x) => eventLink(x) === t.calendar_event);
  if (!e) return null;
  const at = eventAt(e);
  if (at === t.calendar_event_at) return null;
  if (dayTime(t.plan_day, t.plan_time) !== t.calendar_event_at) return { calendar_event_at: at };
  const w = whenOf(Date.parse(e.starts_at), Date.parse(e.ends_at), e.all_day);
  return { plan_day: w.start_date, plan_time: w.time, calendar_event_at: at };
}

/** For the list: something that comes again and again (a daily call) is there once, the next time. */
export function nextOfEach<T extends TimedPlan>(events: readonly T[]): T[] {
  const seen = new Set<string>();
  return events.filter((e) => {
    const key = `${plain(e.title)}|${e.time ?? ''}`;
    return !seen.has(key) && !!seen.add(key);
  });
}
