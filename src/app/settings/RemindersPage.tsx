import { Segmented } from '../../components/Segmented';
import { cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { updateSettings } from '../../data/base';
import { useSettings } from '../../data/hooks';
import { setQuietAsleep } from '../../data/myDayRepo';
import { bedtimeAt, type NudgeStyle, type Settings } from '../../data/settings';
import { RULES } from '../../rules/config';
import { plainTime } from '../../rules/myDay';
import { Line, NumberValue, Row, SwitchRow, TimeValue, Value } from './parts';
import css from './settings.module.css';

export const NUDGES: Record<NudgeStyle, string> = { gentle: 'Gentle', normal: 'Normal', persistent: 'Often' };

/** How often, when never, which ones; then the focus timer. */
export function RemindersPage() {
  const st = useSettings();
  const remind = (patch: Partial<Settings['remind']>) => updateSettings({ remind: { ...st.remind, ...patch } });
  return (
    <>
      <p className={css.ask1}>How often should I nudge you?</p>
      <Segmented<NudgeStyle> label="How often" value={st.nudgeStyle} onChange={(nudgeStyle) => updateSettings({ nudgeStyle })} options={(['gentle', 'normal', 'persistent'] as const).map((value) => ({ value, label: NUDGES[value] }))} />
      <p className={cx(ui.faint, css.after)}>
        Up to {RULES.nudges.maxPerDay[st.nudgeStyle]} a day, at least {RULES.nudges.minGapMin} minutes apart.
      </p>
      <div className={css.two}>
        <div>
          <SwitchRow label="Quiet while I sleep" hint={st.quietAsleep ? `${plainTime(st.quietHours.start)} to ${plainTime(st.quietHours.end)}${st.myDay ? ', from My day' : ''}` : 'Off'} on={st.quietAsleep} onChange={(on) => void setQuietAsleep(on)} />
          <SwitchRow label="Still open today" hint="In the evening, what is left of the day" on={st.remind.evening} onChange={(evening) => remind({ evening })} />
          {st.remind.evening && (
            <Row label="Remind me at">
              <Value>
                <TimeValue label="Still open today at" value={st.remind.eveningAt} onChange={(eveningAt) => remind({ eveningAt })} />
              </Value>
            </Row>
          )}
          <SwitchRow label="Bedtime reminder" hint={plainTime(bedtimeAt(st))} on={st.remind.bedtime} onChange={(bedtime) => remind({ bedtime })} />
          <SwitchRow label="Trips and plans" hint="The day before and on the day" on={st.remind.plans} onChange={(plans) => remind({ plans })} />
          <SwitchRow label="Special days" hint="Birthdays, date days, movie nights" on={st.remind.special} onChange={(special) => remind({ special })} />
          <Line />
        </div>
        <div>
          <Row label="Focus timer">
            <NumberValue value={st.focusMin} unit={() => 'min'} label="Focus timer minutes" max={600} onChange={(focusMin) => updateSettings({ focusMin })} />
          </Row>
          <Row label="Break after">
            <NumberValue value={st.breakMin} unit={() => 'min'} label="Break reminder minutes" max={600} onChange={(breakMin) => updateSettings({ breakMin })} />
          </Row>
        </div>
      </div>
    </>
  );
}
