import { useState } from 'react';
import { Btn, cx, TextLink } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { DEFAULT_CALENDAR, refreshCalendar } from '../../data/calendarSync';
import type { Plan } from '../../data/db';
import { useCalendars, useSettings } from '../../data/hooks';
import { addToCalendar, askCalendar } from '../../platform/calendar';
import { isAndroid } from '../../platform/native';
import { fullName, isFromEvent, isShown, planCalendar } from '../../rules/calendar';
import type { PlanLike } from '../../rules/plans';
import { SwitchRow } from '../settings/parts';
import { CalendarName } from './CalendarName';
import css from './plans.module.css';

/** What he is told before Android asks. */
export const CALENDAR_ASK = 'Android will ask if Life Tracker may use your calendar. It shows your events here and adds your plans. It never changes anything else.';

/** Not the phone's calendars: the calendar app opens to save it there, or (laptop) a file. */
const BY_HAND = 'by-hand';

/**
 * "Add to Google Calendar" on a plan. With the calendars known, the plan remembers which one and
 * the phone does the rest. Without: Android asks first, and after a no it goes by hand as before.
 */
export function useCalendarChoice(plan: Pick<Plan, 'calendar' | 'calendar_event'> | undefined, isEvent: boolean) {
  const { calendar } = useSettings();
  const list = (useCalendars()?.calendars ?? []).filter((c) => c.write && (!c.device || c.key === calendar.newPlans || c.key === plan?.calendar || isShown(c, calendar.show)));
  const usual = planCalendar(list, calendar.newPlans);
  const [picked, setPicked] = useState<string | null | undefined>(plan ? plan.calendar : undefined);
  const [asking, setAsking] = useState(false);
  // A new plan goes to the calendar once he has set that up.
  const to = picked === undefined ? (usual?.key ?? null) : picked;
  const chosen = to === BY_HAND ? null : (list.find((c) => c.key === to) ?? (to ? usual : null));
  const already = isEvent || (!!plan && isFromEvent(plan));
  const phone = isAndroid();
  const google = !list.length || usual?.where === 'Google Calendar';

  const turn = (on: boolean) => {
    if (!on) return (setPicked(null), setAsking(false));
    if (usual) return setPicked(usual.key);
    if (phone) return setAsking(true);
    setPicked(BY_HAND);
  };
  const allow = async () => {
    const { write } = await askCalendar();
    setAsking(false);
    setPicked(write ? DEFAULT_CALENDAR : BY_HAND);
    if (write) void refreshCalendar();
  };
  const hint = to === BY_HAND ? (phone ? 'Opens your calendar app, you save it there' : 'Saves a small file to open there') : chosen ? `${fullName(chosen)}${!phone && !plan?.calendar_event ? '. Your phone will add it' : ''}` : !phone && !list.length ? 'Saves a small file to open there' : undefined;

  const view = already ? null : (
    <>
      <SwitchRow label={!phone && !list.length ? 'Also add to my calendar' : google ? 'Add to Google Calendar' : 'Add to my calendar'} hint={hint} on={!!to || asking} onChange={turn} />
      {asking && (
        <div className={cx(ui.small, css.askCal)}>
          <p>{CALENDAR_ASK}</p>
          <div className={css.askBtns}>
            <Btn size="mid" onClick={() => void allow()}>
              Allow
            </Btn>
            <TextLink quiet onClick={() => turn(false)}>
              Not now
            </TextLink>
          </div>
        </div>
      )}
      {calendar.newPlans === 'ask' && to && list.length > 1 && (
        <div className={css.kinds} role="radiogroup" aria-label="Which calendar">
          {list.map((c) => (
            <button key={c.key} type="button" role="radio" aria-checked={c.key === chosen?.key} className={cx(ui.small, css.kind, c.key === chosen?.key && css.kindOn)} onClick={() => setPicked(c.key)}>
              <CalendarName c={c} />
            </button>
          ))}
        </div>
      )}
    </>
  );
  return {
    view,
    /** For the plan's own `calendar`. */
    value: already || to === BY_HAND ? null : to,
    /** After saving, when it goes by hand. False: no calendar app answered. */
    finish: async (p: PlanLike): Promise<boolean> => to !== BY_HAND || (await addToCalendar(p)) !== 'no-app',
  };
}
