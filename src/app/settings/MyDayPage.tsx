import { useRef, useState } from 'react';
import { Btn, cx } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { updateSettings } from '../../data/base';
import { useSettings } from '../../data/hooks';
import { saveMyDay } from '../../data/myDayRepo';
import { DEFAULT_SETTINGS, stopOf } from '../../data/settings';
import { BAR_STEP, barAt, handleTime, moveHandle, type BarHandle } from '../../rules/dayBar';
import { fitDay, MY_DAY, WEEKEND_LABEL, workDaysText, type MyDay, type Weekend } from '../../rules/myDay';
import { Group, More, NumberRow, PickRow, SwitchRow, TimeRow, TimeValue } from './parts';
import css from './settings.module.css';
import { time12 } from '../../rules/clock12';

const DAY = 1440;
const pct = (m: number) => `${(m / DAY) * 100}%`;

/** One bar from six to six with a handle at each end: drag it, or move it with the arrow keys. */
export function DayBar({ my, ends, labels, onChange, strong }: { my: MyDay; ends: [BarHandle, BarHandle]; labels: [string, string]; onChange: (my: MyDay) => void; strong?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<MyDay | null>(null);
  const shown = draft ?? my;
  const [a, b] = ends.map((h) => barAt(handleTime(shown, h)));
  // Past six in the morning it goes on at the other end.
  const parts = a <= b ? [[a, b]] : [[a, DAY], [0, b]];
  return (
    <div ref={box} className={css.bar}>
      {parts.map(([from, to]) => (
        <span key={from} className={cx(css.stretch, strong && css.strong)} style={{ left: pct(from), width: pct(to - from) }} aria-hidden />
      ))}
      {ends.map((h, i) => (
        <button
          key={h}
          type="button"
          role="slider"
          className={css.handle}
          style={{ left: pct(barAt(handleTime(shown, h))) }}
          aria-label={labels[i]}
          aria-valuemin={0}
          aria-valuemax={DAY - BAR_STEP}
          aria-valuenow={barAt(handleTime(shown, h))}
          aria-valuetext={time12(handleTime(shown, h))}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraft(my);
          }}
          onPointerMove={(e) => {
            if (!draft) return;
            const r = box.current!.getBoundingClientRect();
            setDraft(moveHandle(my, h, ((e.clientX - r.left) / r.width) * DAY));
          }}
          onPointerUp={() => {
            if (draft && handleTime(draft, h) !== handleTime(my, h)) onChange(draft);
            setDraft(null);
          }}
          onPointerCancel={() => setDraft(null)}
          onKeyDown={(e) => {
            const by = { ArrowLeft: -BAR_STEP, ArrowDown: -BAR_STEP, ArrowRight: BAR_STEP, ArrowUp: BAR_STEP, PageDown: -60, PageUp: 60 }[e.key];
            if (!by) return;
            e.preventDefault();
            onChange(moveHandle(my, h, barAt(handleTime(my, h)) + by));
          }}
        />
      ))}
      {draft && (
        <span className={css.dragging} aria-hidden>
          {ends.map((h) => time12(handleTime(draft, h))).join(' to ')}
        </span>
      )}
    </div>
  );
}

/** Waking and work, each with its times and its bar. */
export function HoursCard({ my, onChange }: { my: MyDay; onChange: (my: MyDay) => void }) {
  const work = (patch: Partial<MyDay['work']>) => onChange(fitDay({ ...my, work: { ...my.work, ...patch } }, 'work'));
  return (
    <>
      <div className={css.hours}>
        <span>Awake</span>
        <span>
          <TimeValue label="I wake up" value={my.wake} onChange={(wake) => onChange(fitDay({ ...my, wake }, 'wake'))} /> to <TimeValue label="I sleep" value={my.sleep} onChange={(sleep) => onChange(fitDay({ ...my, sleep }, 'sleep'))} />
        </span>
      </div>
      <DayBar my={my} ends={['wake', 'sleep']} labels={['I wake up', 'I sleep']} onChange={onChange} />
      <div className={css.hours}>
        <span>Work</span>
        <span>
          <TimeValue label="Work starts at" value={my.work.start} onChange={(start) => work({ start })} /> to <TimeValue label="Work ends at" value={my.work.end} onChange={(end) => work({ end })} />
        </span>
      </div>
      <DayBar my={my} ends={['start', 'end']} labels={['Work starts', 'Work ends']} onChange={onChange} strong />
      <div className={css.scale} aria-hidden>
        {['6 am', '12 pm', '6 pm', '12 am', '6 am'].map((h, i) => (
          <span key={i}>{h}</span>
        ))}
      </div>
    </>
  );
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({ label, day: (i + 1) % 7 }));
const WEEKDAYS = [1, 2, 3, 4, 5];

/** My day: when he is up, at work and asleep. Reminders, the pictures and the watch follow it. */
export function MyDayPage() {
  const s = useSettings();
  // Nothing is saved until he says that this is his day.
  const [draft, setDraft] = useState(MY_DAY);
  if (s === DEFAULT_SETTINGS) return null;
  const known = s.myDay !== null;
  const my = s.myDay ?? draft;
  const save = (next: MyDay) => (known ? void saveMyDay(next) : setDraft(next));
  const weekendOff = !my.workDays.includes(6) && !my.workDays.includes(0);
  const workDays = (days: readonly number[]) => save({ ...my, workDays: [...days].sort((a, b) => a - b) });
  return (
    <>
      <Group label="My hours">
        <HoursCard my={my} onChange={save} />
        {!known && (
          <Btn block size="lg" className={css.yes} onClick={() => void saveMyDay(my)}>
            Yes, this is my day
          </Btn>
        )}
      </Group>
      <Group label="In the day">
        {s.lunch && <TimeRow label="Lunch" value={s.lunch} onChange={(lunch) => updateSettings({ lunch })} />}
        <SwitchRow label="Weekends" hint="Later start, no work unless you add it" on={weekendOff} onChange={(off) => workDays(off ? my.workDays.filter((d) => WEEKDAYS.includes(d)) : [...new Set([...my.workDays, 6, 0])])} />
        <NumberRow label="Plan at most" hint="Of the free time. The rest is for life" value={s.planPart} step={5} min={50} max={90} text={(n) => `${n}%`} onChange={(planPart) => updateSettings({ planPart })} />
        <TimeRow label="Done with the day by" value={stopOf(s)} onChange={(stop) => updateSettings({ stop })} />
        <TimeRow label="Ask me to close the day" value={s.closeAt} onChange={(closeAt) => updateSettings({ closeAt })} />
        <More>
          <div className={css.weekRow}>
            <span>Work days</span>
            <span className={css.quiet}>{workDaysText(my.workDays)}</span>
          </div>
          <div className={css.days} role="group" aria-label="Work days">
            {WEEK.map(({ label, day }) => {
              const on = my.workDays.includes(day);
              return (
                <button key={day} type="button" aria-pressed={on} aria-label={label} className={cx(ui.chip, on && ui.chipOn)} onClick={() => workDays(on ? my.workDays.filter((d) => d !== day) : [...my.workDays, day])}>
                  {label.slice(0, 2)}
                </button>
              );
            })}
          </div>
          <PickRow<Weekend> label="On days off" hint="What Ro does when nothing is on" value={my.weekend} onChange={(weekend) => save({ ...my, weekend })} options={(['game', 'out', 'read'] as const).map((value) => ({ value, label: WEEKEND_LABEL[value] }))} />
          <SwitchRow label="Lunch on my day" on={s.lunch !== null} onChange={(on) => updateSettings({ lunch: on ? '13:30' : null })} />
        </More>
      </Group>
    </>
  );
}
