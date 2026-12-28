import { IconBtn, TextLink } from '../../components/kit';
import type { ReminderSpec } from '../../rules/notify';
import { Field } from '../WhenPicker';
import css from './plan.module.css';
import { time12 } from '../../rules/clock12';

const WHEN = [
  { value: 0, label: 'On the day' },
  { value: 1, label: 'The day before' },
  { value: 3, label: '3 days before' },
  { value: 7, label: 'A week before' },
  { value: 21, label: 'Three weeks before' },
];

/** When a day is remembered: how many days before, and at what time. */
export function Reminders({ value, onChange }: { value: readonly ReminderSpec[]; onChange: (r: ReminderSpec[]) => void }) {
  const edit = (i: number, patch: Partial<ReminderSpec>) => onChange(value.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <>
      {value.map((r, i) => (
        <div key={i} className={css.remind}>
          <select aria-label={`Reminder ${i + 1}: when`} value={r.daysBefore} onChange={(e) => edit(i, { daysBefore: Number(e.target.value) })}>
            {[...WHEN, ...(WHEN.some((o) => o.value === r.daysBefore) ? [] : [{ value: r.daysBefore, label: `${r.daysBefore} days before` }])].map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Field type="time" label={`Reminder ${i + 1}: time`} value={r.time} show={time12(r.time)} onPick={(time) => edit(i, { time })} />
          <IconBtn icon="close" size={18} label={`Take reminder ${i + 1} off`} onClick={() => onChange(value.filter((_, j) => j !== i))} />
        </div>
      ))}
      <TextLink icon="plus" className={css.more} onClick={() => onChange([...value, { daysBefore: 0, time: '09:00' }])}>
        Add a reminder
      </TextLink>
    </>
  );
}
