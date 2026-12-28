import { updateSettings } from '../../data/base';
import { useSettings } from '../../data/hooks';
import { setQuietAsleep } from '../../data/myDayRepo';
import { bedtimeAt, breakOf, clockOf, type AskSettings, type Settings } from '../../data/settings';
import { DAYS } from '../../rules/slipWeeks';
import { Group, More, NumberRow, Part, PickRow, SwitchRow, TimeRow } from './parts';
import { time12 } from '../../rules/clock12';

const TALK_DAYS = [...DAYS.map((label, i) => ({ value: String(i), label })), { value: 'null', label: 'Never' }];
const minutes = (n: number) => `${n} min`;
/** "How's it going?": how often and where; the clock; then the notes that come at their own time. */
export function RemindersPage() {
  const st = useSettings();
  const remind = (patch: Partial<Settings['remind']>) => updateSettings({ remind: { ...st.remind, ...patch } });
  const asks = (patch: Partial<AskSettings>) => updateSettings({ asks: { ...st.asks, ...patch } });
  return (
    <>
      <Group label="How’s it going?">
        <SwitchRow label="How’s it going?" hint="At the end of a clock, or after a quiet hour" on={st.asks.on} onChange={(on) => asks({ on })} />
        <NumberRow label="At most" value={st.asks.max} min={1} max={20} text={(n) => `${n} a day`} onChange={(max) => asks({ max })} />
        <TimeRow label="Never before" value={st.asks.from} onChange={(from) => asks({ from })} />
        <SwitchRow label="Quiet in meetings" on={st.asks.meetings} onChange={(meetings) => asks({ meetings })} />
      </Group>
      <Part title="Where I ask">
        <SwitchRow label="The pop-up on the laptop" on={st.asks.laptop} onChange={(laptop) => asks({ laptop })} />
        <SwitchRow label="A buzz on the watch" on={st.asks.watch} onChange={(watch) => asks({ watch })} />
        <SwitchRow label="A note on this phone" hint="Only if the other two are away" on={st.asks.phone} onChange={(phone) => asks({ phone })} />
        <SwitchRow label="When the watch can’t" hint="On its charger, quiet or out of reach: then the phone rings, and says why" on={st.watchFallback} onChange={(watchFallback) => updateSettings({ watchFallback })} />
        <SwitchRow label="Meetings, 5 minutes before" hint="From your calendar" on={st.meetingBuzz} onChange={(meetingBuzz) => updateSettings({ meetingBuzz })} />
        <NumberRow label="Clock" value={clockOf(st)} step={5} min={5} max={600} text={minutes} onChange={(clockMin) => updateSettings({ clockMin })} />
        <SwitchRow label="Show the running clock" hint="A quiet card on this phone, with the time left" on={st.remind.clock} onChange={(clock) => remind({ clock })} />
        <More>
          <NumberRow label="A pause after" hint="Water, and a stretch" value={breakOf(st)} step={5} min={10} max={600} text={minutes} onChange={(breakMin) => updateSettings({ breakMin })} />
          <SwitchRow label="Quiet while I sleep" hint={st.quietAsleep ? `${time12(st.quietHours.start)} to ${time12(st.quietHours.end)}${st.myDay ? ', from My day' : ''}` : 'Off'} on={st.quietAsleep} onChange={(on) => void setQuietAsleep(on)} />
          <PickRow label="Five minutes about the week" hint="What slipped, and one thing to try" value={String(st.talkDay)} options={TALK_DAYS} onChange={(d) => updateSettings({ talkDay: d === 'null' ? null : Number(d) })} />
          <SwitchRow label="Still open today" hint="In the evening, what is left of the day" on={st.remind.evening} onChange={(evening) => remind({ evening })} />
          {st.remind.evening && <TimeRow label="Tell me at" value={st.remind.eveningAt} onChange={(eveningAt) => remind({ eveningAt })} />}
          <SwitchRow label="Bedtime" hint={time12(bedtimeAt(st))} on={st.remind.bedtime} onChange={(bedtime) => remind({ bedtime })} />
          <SwitchRow label="Trips and plans" hint="The day before, and when to leave" on={st.remind.plans} onChange={(plans) => remind({ plans })} />
          <SwitchRow label="Birthdays and days out" hint="Films at home too" on={st.remind.special} onChange={(special) => remind({ special })} />
        </More>
      </Part>
    </>
  );
}
