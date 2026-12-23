import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Icon } from '../../components/Icon';
import { Btn, cx, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { updateSettings } from '../../data/base';
import { refreshCalendar, showCalendar } from '../../data/calendarSync';
import { useCalendars, useNow, useSettings } from '../../data/hooks';
import { askCalendar, calendarAccess, type CalendarAccess } from '../../platform/calendar';
import { isAndroid } from '../../platform/native';
import { openAppSettings } from '../../platform/phone';
import { isShown, istTime, planCalendar, type CalendarInfo } from '../../rules/calendar';
import { dayKey } from '../../rules/day';
import { CalendarName } from '../plans/CalendarName';
import { CALENDAR_ASK } from '../plans/useCalendarChoice';
import plans from '../plans/plans.module.css';
import { shortDate } from '../plans/planText';
import { Part, SwitchRow } from './parts';
import css from './settings.module.css';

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

export function CalendarPage() {
  const st = useSettings();
  const state = useCalendars();
  const now = useNow();
  const phone = isAndroid();
  const { access, allow } = useCalendarAccess();
  const { calendar } = st;
  const set = (patch: Partial<typeof calendar>) => updateSettings({ calendar: { ...calendar, ...patch } });
  const list = state?.calendars ?? [];
  const [open, setOpen] = useState(false);
  const mine = list.filter((c) => !c.device);
  const device = list.filter((c) => c.device);
  const usual = calendar.newPlans === 'ask' ? null : planCalendar(list, calendar.newPlans);
  const can = list.filter((c) => c.write && (!c.device || c.key === usual?.key || isShown(c, calendar.show)));
  const row = (c: CalendarInfo) => (
    <div key={c.key} className={css.calRow}>
      <span className={css.dot} style={{ background: c.colour }} aria-hidden />
      <div className={ui.grow}>
        <SwitchRow label={c.name} hint={c.birthdays ? 'Already in Special days' : (c.address ?? (c.name.includes('@') ? undefined : c.where))} on={isShown(c, calendar.show)} onChange={(on) => void showCalendar(c.key, on)} />
      </div>
    </div>
  );
  const chip = (key: string, label: ReactNode, on: boolean) => (
    <button key={key} type="button" role="radio" aria-checked={on} className={cx(ui.small, plans.kind, on && plans.kindOn)} onClick={() => void set({ newPlans: key })}>
      {label}
    </button>
  );

  if (phone && access && !access.read)
    return (
      <>
        <p className={cx(ui.big, css.intro)}>Your phone already has your Google calendars. Life Tracker can show their events here and on the laptop, and add your plans to them.</p>
        <p className={css.lead}>{access.denied ? 'Android has this turned off. On the next page, tap Permissions, then Calendar, and allow it.' : CALENDAR_ASK}</p>
        <Btn block icon="cal" onClick={() => void (access.denied ? openAppSettings() : allow())}>
          {access.denied ? 'Open Android settings' : 'Use my calendars'}
        </Btn>
        <p className={cx(ui.faint, css.after)}>Without it everything else works. A plan can still go to your calendar app by hand.</p>
      </>
    );
  if (!state)
    return <p className={cx(ui.big, css.intro)}>{phone ? 'Reading your calendars…' : 'Your phone has your Google calendars. On the phone, open Settings, then Calendar, and pick the ones to show. They come here by themselves.'}</p>;
  const today = dayKey(now, 0);
  const sent = dayKey(state.at, 0);
  return (
    <>
      <p className={cx(ui.big, css.intro)}>{phone ? 'Your phone already has your Google calendars. Pick the ones to show here. The laptop gets them too.' : `These come from your phone. It last sent them ${sent === today ? 'today' : `on ${shortDate(sent)}`} at ${istTime(Date.parse(state.at))}, and sends again when you open the app there.`}</p>
      <Part title="Show in the app">
        {mine.map(row)}
        {list.length === 0 && <p className={ui.faint}>No calendars on this phone yet. Sign in to Google in Android’s settings and they show up here.</p>}
        {device.length > 0 && (
          <>
            <button type="button" className={css.fold} aria-expanded={open} onClick={() => setOpen(!open)}>
              <span className={ui.grow}>Other calendars on this phone</span>
              <span>{device.length}</span>
              <span className={open ? css.foldOpen : css.foldShut}>
                <Icon name="chev" size={18} />
              </span>
            </button>
            {open && device.map(row)}
          </>
        )}
      </Part>
      {can.length > 0 && (
        <Part title="New plans go to">
          <div className={cx(plans.kinds, css.chips)} role="radiogroup" aria-label="New plans go to">
            {can.map((c) => chip(c.key, <CalendarName c={c} />, usual?.key === c.key))}
            {can.length > 1 && chip('ask', 'Ask me', calendar.newPlans === 'ask')}
          </div>
        </Part>
      )}
      <Part title="On your day">
        <SwitchRow label="Pick a scene by itself" hint="“Flight to Delhi” gets the plane" on={calendar.scene} onChange={(scene) => void set({ scene })} />
        <SwitchRow label="Hide titles on the lock screen" hint={calendar.hideTitles ? 'On the widgets too' : undefined} on={calendar.hideTitles} onChange={(hideTitles) => void set({ hideTitles })} />
      </Part>
      {phone && access && !access.write && (
        <TextLink onClick={() => void allow()}>Let the app add your plans too</TextLink>
      )}
    </>
  );
}
