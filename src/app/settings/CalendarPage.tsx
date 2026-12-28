import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Btn, cx, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { updateSettings } from '../../data/base';
import { refreshCalendar, showCalendar } from '../../data/calendarSync';
import { forMeAgain } from '../../data/meetingsRepo';
import { useCalendars, useEventPlans, useNow, useSettings, useTodayKey } from '../../data/hooks';
import { askCalendar, calendarAccess, type CalendarAccess } from '../../platform/calendar';
import { isAndroid } from '../../platform/native';
import { openAppSettings } from '../../platform/phone';
import { isShown, looksWork, planCalendar, type CalendarInfo } from '../../rules/calendar';
import { addDays, dayKey } from '../../rules/day';
import { CalendarName } from '../plans/CalendarName';
import { EventSheet } from '../plans/EventSheet';
import { shortDate } from '../plans/planText';
import { CALENDAR_ASK } from '../plans/useCalendarChoice';
import { ButtonRow, Group, More, Part, Say, SwitchRow } from './parts';
import css from './settings.module.css';
import { at12, time12 } from '../../rules/clock12';

/** What Android allows, asked again whenever the app comes back. Null: not known yet. */
export function useCalendarAccess() {
  const [access, setAccess] = useState<CalendarAccess | null>(null);
  const check = useCallback(() => {
    if (isAndroid()) void calendarAccess().then(setAccess);
  }, []);
  useEffect(() => {
    check();
    const seen = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, [check]);
  const allow = async () => {
    const now = await askCalendar();
    setAccess(now);
    if (now.read) await refreshCalendar();
    // Android asks only twice: after that its own page is the way.
    else if (access?.denied) await openAppSettings();
  };
  return { access, allow };
}

const SOON_DAYS = 7;
const MOST = 5;
/** The next things in his work calendar that could be a task of their own. */
function WorkEvents() {
  const today = useTodayKey();
  const calendars = useCalendars()?.calendars ?? [];
  const [open, setOpen] = useState<string | null>(null);
  const isWork = (e: { calendar: string; calendar_name: string }) => calendars.find((c) => c.key === e.calendar)?.work ?? looksWork(e);
  const soon = useEventPlans()
    .filter((e) => e.start_date >= today && e.start_date <= addDays(today, SOON_DAYS) && isWork(e.cal))
    .sort((a, b) => `${a.start_date}${a.time ?? ''}`.localeCompare(`${b.start_date}${b.time ?? ''}`))
    .slice(0, MOST);
  if (!soon.length) return null;
  const dayOf = (d: string) => (d === today ? 'Today' : d === addDays(today, 1) ? 'Tomorrow' : shortDate(d));
  return (
    <Part title="From your work calendar">
      <Say quiet>Keep any of these as a task, with time to do it.</Say>
      {soon.map((e) => (
        <ButtonRow key={e.id} label={e.title} hint={`${dayOf(e.start_date)}${e.time ? `, ${time12(e.time)}` : ''}`} action="Add" say={`Add ${e.title}`} onClick={() => setOpen(e.id)} />
      ))}
      {open && <EventSheet id={open} task onClose={() => setOpen(null)} />}
    </Part>
  );
}

/** What he said "Not for me, every time" to, with the way back. */
function NotMine() {
  const rows = Object.entries(useSettings().notMine).sort((a, b) => a[1].localeCompare(b[1]));
  if (!rows.length) return null;
  return (
    <Part title="Not for me">
      <Say quiet>These stay off your day, every time. They are still in your calendar.</Say>
      {rows.map(([key, title]) => (
        <ButtonRow key={key} label={title} action="Show again" say={`Show ${title} again`} onClick={() => forMeAgain(key)} />
      ))}
    </Part>
  );
}

export function CalendarPage() {
  const st = useSettings();
  const state = useCalendars();
  const now = useNow();
  const phone = isAndroid();
  const { access, allow } = useCalendarAccess();
  const { calendar } = st;
  const set = (patch: Partial<typeof calendar>) => updateSettings({ calendar: { ...calendar, ...patch } });
  const list = state?.calendars ?? [];
  const mine = list.filter((c) => !c.device);
  const device = list.filter((c) => c.device);
  const usual = calendar.newPlans === 'ask' ? null : planCalendar(list, calendar.newPlans);
  const can = list.filter((c) => c.write && (!c.device || c.key === usual?.key || isShown(c, calendar.show)));
  const row = (c: CalendarInfo) => (
    <div key={c.key} className={css.calRow}>
      <span className={css.dot} style={{ background: c.colour }} aria-hidden />
      <SwitchRow label={c.name} hint={c.birthdays ? 'Already under Birthdays' : (c.address ?? (c.name.includes('@') ? undefined : c.where))} on={isShown(c, calendar.show)} onChange={(on) => void showCalendar(c.key, on)} />
    </div>
  );
  const chip = (key: string, label: ReactNode, on: boolean) => (
    <button key={key} type="button" role="radio" aria-checked={on} className={cx(ui.chip, on && ui.chipOn)} onClick={() => void set({ newPlans: key })}>
      {label}
    </button>
  );

  if (phone && access && !access.read)
    return (
      <Group label="Your calendars">
        <Say>Your phone already has your Google calendars. Life Tracker can show their events here and on the laptop, and add your plans to them.</Say>
        <Say quiet>{access.denied ? 'Android has this turned off. On the next page, tap Permissions, then Calendar, and allow it.' : CALENDAR_ASK}</Say>
        <Btn block size="lg" className={css.yes} onClick={() => void (access.denied ? openAppSettings() : allow())}>
          {access.denied ? 'Open Android settings' : 'Use my calendars'}
        </Btn>
        <Say quiet>Without it everything else works. A plan can still go to your calendar app by hand.</Say>
      </Group>
    );
  if (!state)
    return (
      <Group label="Your calendars">
        <Say>{phone ? 'Reading your calendars…' : 'Your phone has your Google calendars. On the phone, open Settings, then Calendars, and pick the ones to show. They come here by themselves.'}</Say>
      </Group>
    );
  const sent = dayKey(state.at, 0);
  return (
    <>
      <Part title="What I can see">
        {mine.map(row)}
        {list.length === 0 && <Say quiet>No calendars on this phone yet. Sign in to Google in Android’s settings and they show up here.</Say>}
        {!phone && (
          <Say quiet>
            They come from your phone. It last sent them {sent === dayKey(now, 0) ? 'today' : `on ${shortDate(sent)}`} at {at12(state.at)}, and sends again when you open the app there.
          </Say>
        )}
        <More>
          {device.length > 0 && (
            <More label="Other calendars on this phone" note={device.length}>
              {device.map(row)}
            </More>
          )}
          {can.length > 0 && (
            <>
              <p className={css.smallHead}>New plans go to</p>
              <div className={cx(ui.chips, css.chips)} role="radiogroup" aria-label="New plans go to">
                {can.map((c) => chip(c.key, <CalendarName c={c} />, usual?.key === c.key))}
                {can.length > 1 && chip('ask', 'Ask me', calendar.newPlans === 'ask')}
              </div>
            </>
          )}
          <SwitchRow label="Pick the picture by itself" hint="“Flight to Delhi” gets the plane" on={calendar.scene} onChange={(scene) => void set({ scene })} />
          <SwitchRow label="Hide titles on the lock screen" hint={calendar.hideTitles ? 'On the widgets too' : undefined} on={calendar.hideTitles} onChange={(hideTitles) => void set({ hideTitles })} />
          {phone && access && !access.write && <TextLink onClick={() => void allow()}>Let the app add your plans too</TextLink>}
        </More>
      </Part>
      <NotMine />
      <WorkEvents />
    </>
  );
}
