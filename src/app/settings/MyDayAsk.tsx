import { Btn, cx, Heading } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { useSettings } from '../../data/hooks';
import { saveMyDay } from '../../data/myDayRepo';
import { DEFAULT_SETTINGS } from '../../data/settings';
import { MY_DAY, MY_DAY_ROLLOVER, plainTime, WEEKEND_LABEL, workDaysText } from '../../rules/myDay';
import css from './settings.module.css';

/** Once, on Today: "Is this your day?" Nothing is saved until he answers. */
export function MyDayAsk() {
  const s = useSettings();
  // DEFAULT_SETTINGS itself: his settings are still being read.
  if (s.myDay !== null || s === DEFAULT_SETTINGS) return null;
  const my = MY_DAY;
  return (
    <section className={cx(ui.card, css.ask)} aria-label="Is this your day?">
      <Heading>Is this your day?</Heading>
      <dl className={css.askLines}>
        <dt>Awake</dt>
        <dd>
          {plainTime(my.wake)} to {plainTime(my.sleep)}
        </dd>
        <dt>Work</dt>
        <dd>
          {plainTime(my.work.start)} to {plainTime(my.work.end)}, {workDaysText(my.workDays)}
        </dd>
        <dt>Weekends</dt>
        <dd>{WEEKEND_LABEL[my.weekend]}</dd>
        <dt>New day at</dt>
        <dd>{plainTime(`0${MY_DAY_ROLLOVER / 60}:00`)}</dd>
      </dl>
      <div className={css.askBtns}>
        <Btn size="mid" onClick={() => void saveMyDay(my, MY_DAY_ROLLOVER)}>
          Yes
        </Btn>
        <Btn size="mid" ghost to="/me/settings/day">
          Change
        </Btn>
      </div>
    </section>
  );
}
