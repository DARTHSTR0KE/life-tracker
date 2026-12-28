import type { MouseEvent, ReactNode } from 'react';
import { cx } from '../components/kit';
import ui from '../components/ui.module.css';
import { useHelps } from '../data/hooks';
import { addDays } from '../rules/day';
import { briefDay } from './useDay';
import { useWhen } from './useWhen';
import css from './when.module.css';
import { time12 } from '../rules/clock12';

/** `day` undefined: not answered yet; null: "Not sure yet". `time` null: any time that day. */
export interface When {
  day: string | null | undefined;
  time: string | null;
}

/** The day, then a time from his hours. The first free gap is picked for him; one tap changes it. */
export function WhenPicker({ value, onChange, minutes, taskId, unsure = true }: { value: When; onChange: (w: When) => void; minutes: number | null; taskId?: string; unsure?: boolean }) {
  const w = useWhen(taskId);
  const { needsTime } = useHelps();
  const tomorrow = addDays(w.today, 1);
  const { day, time } = value;
  const other = day && day !== w.today && day !== tomorrow ? day : null;
  const pickDay = (to: string | null) => onChange({ day: to, time: to ? (day === to ? time : w.gap(to, minutes)) : null });
  const gap = day ? w.gap(day, minutes) : null;
  const chips = day ? w.chips(day) : [];
  const offered = [...(gap && !chips.some((c) => c.time === gap) ? [{ label: 'Free at', time: gap }] : []), ...chips];
  const own = time && !offered.some((c) => c.time === time) ? time : null;
  return (
    <>
      <div className={ui.chips} role="radiogroup" aria-label="Day">
        <Choice on={day === w.today} onClick={() => pickDay(w.today)}>
          Today
        </Choice>
        <Choice on={day === tomorrow} onClick={() => pickDay(tomorrow)}>
          Tomorrow
        </Choice>
        <Field type="date" label="Pick a day" min={w.today} value={other} show={other ? briefDay(other) : null} onPick={pickDay} />
        {unsure && (
          <Choice on={day === null} onClick={() => pickDay(null)}>
            Not sure yet
          </Choice>
        )}
      </div>
      {day && (
        <div className={cx(ui.chips, css.times)} role="radiogroup" aria-label="Time">
          {offered.map((c) => (
            <Choice key={c.label} on={time === c.time} onClick={() => onChange({ day, time: c.time })}>
              {c.label}
              <span className={css.clock}>{time12(c.time)}</span>
            </Choice>
          ))}
          <Field type="time" label="Pick a time" value={own} show={own && time12(own)} onPick={(t) => onChange({ day, time: t })} />
          {!(needsTime && day === w.today) && (
            <Choice on={!time} onClick={() => onChange({ day, time: null })}>
              Any time
            </Choice>
          )}
        </div>
      )}
    </>
  );
}

const Choice = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" role="radio" aria-checked={on} className={cx(ui.chip, on && ui.chipOn)} onClick={onClick}>
    {children}
  </button>
);

/** A chip with the phone's own picker under it. */
export function Field({ type, label, value, show, min, onPick }: { type: 'date' | 'time'; label: string; value: string | null; show: string | null; min?: string; onPick: (v: string) => void }) {
  const open = (e: MouseEvent<HTMLInputElement>) => {
    try {
      e.currentTarget.showPicker();
    } catch {
      /* the field itself still works */
    }
  };
  return (
    <span className={cx(ui.chip, css.field, show && ui.chipOn)}>
      <span aria-hidden>{show ?? label}</span>
      <input type={type} aria-label={label} value={value ?? ''} min={min} onClick={open} onChange={(e) => e.target.value && onPick(e.target.value)} />
    </span>
  );
}
