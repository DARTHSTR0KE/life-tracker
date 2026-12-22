import { registerPlugin } from '@capacitor/core';
import { calendarEvent, icsText, type PlanLike } from '../rules/plans';
import { isAndroid } from './native';

interface PhoneCalendarPlugin {
  insert(o: { title: string; location: string; allDay: boolean; beginMs: number; endMs: number }): Promise<{ opened: boolean }>;
}
const PhoneCalendar = registerPlugin<PhoneCalendarPlugin>('PhoneCalendar');

/**
 * "Also add to my phone's calendar". Android: the calendar app's new-event screen, filled in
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
