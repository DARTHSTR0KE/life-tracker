import { registerPlugin } from '@capacitor/core';
import type { PhoneCalendar, PhoneEvent } from '../rules/calendar';
import type { EventFields, OwnEvent } from '../rules/calendarLink';
import { calendarEvent, icsText, type PlanLike } from '../rules/plans';
import { openUrl } from '@tauri-apps/plugin-opener';
import { isDesktop } from './desktop';
import { isAndroid } from './native';

/** What Android allows. `denied`: it won't ask again, only its own page for the app can change it. */
export interface CalendarAccess {
  read: boolean;
  write: boolean;
  denied: boolean;
}
interface PhoneCalendarPlugin {
  access(): Promise<CalendarAccess>;
  ask(): Promise<CalendarAccess>;
  calendars(): Promise<{ calendars: PhoneCalendar[] }>;
  events(o: { calendars: string[]; from: number; to: number }): Promise<{ events: PhoneEvent[] }>;
  own(): Promise<{ events: OwnEvent[] }>;
  save(o: EventFields & { plan: string; calendar?: string; event?: string }): Promise<{ id: string | null }>;
  remove(o: { event: string; plan: string }): Promise<{ removed: boolean }>;
  open(o: { event: string; begin: number; end: number }): Promise<{ opened: boolean }>;
  insert(o: { title: string; location: string; allDay: boolean; beginMs: number; endMs: number }): Promise<{ opened: boolean }>;
  addListener(name: 'changed', cb: () => void): Promise<{ remove: () => Promise<void> }>;
}
const PhoneCalendar = registerPlugin<PhoneCalendarPlugin>('PhoneCalendar');

const NO: CalendarAccess = { read: false, write: false, denied: false };
export const calendarAccess = async (): Promise<CalendarAccess> => (isAndroid() ? PhoneCalendar.access().catch(() => NO) : NO);
/** Android's own question. Only after a plain sentence, from Settings or a plan. */
export const askCalendar = async (): Promise<CalendarAccess> => (isAndroid() ? PhoneCalendar.ask().catch(() => NO) : NO);

// The phone's calendars (data/calendarSync.ts). These throw when Android can't answer.
export const phoneCalendars = async (): Promise<PhoneCalendar[]> => (await PhoneCalendar.calendars()).calendars;
export const phoneEvents = async (calendars: string[], from: number, to: number): Promise<PhoneEvent[]> => (await PhoneCalendar.events({ calendars, from, to })).events;
export const ownEvents = async (): Promise<OwnEvent[]> => (await PhoneCalendar.own()).events;
/** Adds an event, or changes one this app made. Null: it couldn't (then nothing was touched). */
export const saveEvent = async (o: EventFields & { plan: string; calendar?: string; event?: string }): Promise<string | null> => (await PhoneCalendar.save(o)).id;
export const removeEvent = async (event: string, plan: string): Promise<boolean> => (await PhoneCalendar.remove({ event, plan })).removed;

/** Another app changed something in the calendar while this one is open. */
export function onCalendarChanged(cb: () => void): () => void {
  if (!isAndroid()) return () => {};
  const listening = PhoneCalendar.addListener('changed', cb).then((h) => h.remove, () => null);
  return () => void listening.then((remove) => remove?.());
}

/** "Open in Calendar". On the laptop: that day in Google Calendar, in the browser. */
export async function openEvent(e: { event_id?: string | null; starts_at: string; ends_at: string }, day: string): Promise<boolean> {
  if (isAndroid()) return e.event_id ? PhoneCalendar.open({ event: e.event_id, begin: Date.parse(e.starts_at), end: Date.parse(e.ends_at) }).then((r) => r.opened, () => false) : false;
  const url = `https://calendar.google.com/calendar/r/day/${day.replaceAll('-', '/')}`;
  if (isDesktop()) return openUrl(url).then(() => true, () => false);
  window.open(url, '_blank', 'noopener');
  return true;
}

/**
 * Without the calendar permission. Android: the calendar app's new-event screen, filled in
 * (you save it there). Windows and the browser: an .ics file to open in Outlook or Calendar.
 * Returns what happened, for a short message.
 */
export async function addToCalendar(p: PlanLike): Promise<'opened' | 'downloaded' | 'no-app'> {
  if (isAndroid()) {
    const e = calendarEvent(p);
    // Android's calendar stores all-day events at UTC midnights.
    const utc = (key: string) => Date.parse(`${key}T00:00:00Z`);
    const lastExclusive = new Date(e.endMs + 5.5 * 3600_000).toISOString().slice(0, 10);
    const event = e.allDay ? { ...e, beginMs: utc(p.start_date), endMs: utc(lastExclusive) } : e;
    try {
      return (await PhoneCalendar.insert(event)).opened ? 'opened' : 'no-app';
    } catch {
      return 'no-app';
    }
  }
  const blob = new Blob([icsText(p, new Date().toISOString())], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${p.title.replace(/[^\w\- ]+/g, '').trim() || 'plan'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}
