import { useRef, useState } from 'react';
import { Btn, cx } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import { useSettings } from '../../data/hooks';
import { changeDayStart, saveMyDay } from '../../data/myDayRepo';
import { DEFAULT_SETTINGS } from '../../data/settings';
import { BAR_STEP, barPlaces, fitDay, MY_DAY, MY_DAY_ROLLOVER, moveBar, plainTime, WEEKEND_LABEL, workDaysText, type BarHandle, type MyDay, type Weekend } from '../../rules/myDay';
import { Line, PickValue, Row, TimeValue, ValueButton } from './parts';
import css from './settings.module.css';

const DAY = 1440;
const HANDLES: { id: BarHandle; label: string; up: boolean }[] = [
  { id: 'start', label: 'Work starts', up: true },
  { id: 'end', label: 'Work ends', up: false },
  { id: 'sleep', label: 'I sleep', up: true },
];
const timeOf = (my: MyDay, h: BarHandle) => (h === 'sleep' ? my.sleep : my.work[h]);

/** The day from waking to waking. Its lines can be dragged, or moved with the arrow keys. */
function DayBar({ my, onChange }: { my: MyDay; onChange: (my: MyDay) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<MyDay | null>(null);
  const shown = draft ?? my;
  const p = barPlaces(shown);
  const pct = (m: number) => `${(m / DAY) * 100}%`;
  const parts = [
    { part: 'free', from: 0, to: p.start },
    { part: 'work', from: p.start, to: p.end },
    { part: 'free', from: p.end, to: p.sleep },
    { part: 'sleep', from: p.sleep, to: DAY },
  ];
  const at = (x: number) => {
    const r = box.current!.getBoundingClientRect();
    return ((x - r.left) / r.width) * DAY;
  };
  return (
    <div ref={box} className={css.bar}>
      {parts.map((s, i) =>
        s.to > s.from ? (
          <span key={i} className={css.seg} data-part={s.part} style={{ left: `calc(${pct(s.from)} + 1px)`, width: `calc(${pct(s.to - s.from)} - 2px)` }} aria-hidden>
            <span>{{ free: 'Free', work: 'Work', sleep: 'Sleep' }[s.part]}</span>
          </span>
        ) : null,
      )}
      <span className={css.at} data-up="false" data-edge="true" style={{ left: 0 }} aria-hidden>
        {plainTime(shown.wake)}
      </span>
      {HANDLES.map((h) => (
        <span key={h.id}>
          <span className={css.at} data-up={h.up} style={{ left: `clamp(18px, ${pct(p[h.id])}, calc(100% - 18px))` }} aria-hidden>
            {plainTime(timeOf(shown, h.id))}
          </span>
          <button
            type="button"
            role="slider"
            className={css.handle}
            style={{ left: pct(p[h.id]) }}
            aria-label={h.label}
            aria-valuemin={0}
            aria-valuemax={DAY - BAR_STEP}
            aria-valuenow={p[h.id]}
            aria-valuetext={plainTime(timeOf(shown, h.id))}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDraft(my);
            }}
            onPointerMove={(e) => {
              if (draft) setDraft(moveBar(draft, h.id, at(e.clientX)));
            }}
            onPointerUp={() => {
              if (draft && timeOf(draft, h.id) !== timeOf(my, h.id)) onChange(draft);
              setDraft(null);
            }}
            onPointerCancel={() => setDraft(null)}
            onKeyDown={(e) => {
              const by = { ArrowLeft: -BAR_STEP, ArrowDown: -BAR_STEP, ArrowRight: BAR_STEP, ArrowUp: BAR_STEP, PageDown: -60, PageUp: 60 }[e.key];
              if (!by) return;
              e.preventDefault();
              onChange(moveBar(my, h.id, p[h.id] + by));
            }}
          />
        </span>
      ))}
    </div>
  );
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({ label, day: (i + 1) % 7 }));
function WorkDaysSheet({ my, onChange, onClose }: { my: MyDay; onChange: (my: MyDay) => void; onClose: () => void }) {
  return (
    <Sheet open title="Work days" onClose={onClose}>
      <div className={css.days}>
        {WEEK.map(({ label, day }) => {
          const on = my.workDays.includes(day);
          return (
            <button key={day} type="button" aria-pressed={on} className={cx(ui.chip, on && ui.chipOn)} onClick={() => onChange({ ...my, workDays: (on ? my.workDays.filter((d) => d !== day) : [...my.workDays, day]).sort((a, b) => a - b) })}>
              {label}
            </button>
          );
        })}
      </div>
      <Btn block onClick={onClose}>
        Done
      </Btn>
    </Sheet>
  );
}

const STARTS = [0, 1, 2, 3, 4, 5, 6].map((h) => ({ value: String(h * 60), label: `${h}:00` }));

/** My day: when he is up, at work and asleep. Reminders, Ro and the watch follow it. */
export function MyDayPage() {
  const s = useSettings();
  const [days, setDays] = useState(false);
  // Nothing is saved until he says that this is his day.
  const [draft, setDraft] = useState({ my: MY_DAY, start: MY_DAY_ROLLOVER });
  if (s === DEFAULT_SETTINGS) return null;
  const known = s.myDay !== null;
  const my = s.myDay ?? draft.my;
  const start = known ? s.rolloverMin : draft.start;
  const save = (next: MyDay) => (known ? void saveMyDay(next) : setDraft({ ...draft, my: next }));
  return (
    <>
      <p className={css.lead}>Drag the lines. Reminders, Ro and the watch follow this.</p>
      <DayBar my={my} onChange={save} />
      <div className={css.two}>
        <div>
          <Row label="I wake up">
            <span className={cx(ui.small, css.value)}>
              <TimeValue label="I wake up" value={my.wake} onChange={(wake) => save(fitDay({ ...my, wake }, 'wake'))} />
            </span>
          </Row>
          <Row label="Work">
            <span className={cx(ui.small, css.value)}>
              <TimeValue label="Work starts at" value={my.work.start} onChange={(t) => save(fitDay({ ...my, work: { ...my.work, start: t } }, 'work'))} />
              <span>&nbsp;to&nbsp;</span>
              <TimeValue label="Work ends at" value={my.work.end} onChange={(t) => save(fitDay({ ...my, work: { ...my.work, end: t } }, 'work'))} />
            </span>
          </Row>
          <Row label="I sleep" hint={s.remind.bedtime ? 'Reminder 30 minutes before' : undefined}>
            <span className={cx(ui.small, css.value)}>
              <TimeValue label="I sleep" value={my.sleep} onChange={(sleep) => save(fitDay({ ...my, sleep }, 'sleep'))} />
            </span>
          </Row>
          <Line />
        </div>
        <div>
          <Row label="Work days">
            <ValueButton label={`Work days: ${workDaysText(my.workDays)}`} onClick={() => setDays(true)}>
              {workDaysText(my.workDays)}
            </ValueButton>
          </Row>
          <Row label="Weekends" hint="What Ro does by day">
            <PickValue<Weekend> label="Weekends" value={my.weekend} onChange={(weekend) => save({ ...my, weekend })} options={(['game', 'out', 'read'] as const).map((value) => ({ value, label: WEEKEND_LABEL[value] }))} />
          </Row>
          <Line />
          <Row label="A new day starts at" hint={start ? 'Push-ups at 00:30 still count for tonight' : 'Midnight, like most calendars'}>
            <PickValue label="A new day starts at" value={String(start)} onChange={(x) => (known ? void changeDayStart(Number(x)) : setDraft({ ...draft, start: Number(x) }))} options={STARTS} />
          </Row>
        </div>
      </div>
      {!known && (
        <Btn block size="lg" icon="tick" onClick={() => void saveMyDay(my, start)}>
          Yes, this is my day
        </Btn>
      )}
      {days && <WorkDaysSheet my={my} onChange={save} onClose={() => setDays(false)} />}
    </>
  );
}
