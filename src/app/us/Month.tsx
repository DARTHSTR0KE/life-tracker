import { useMemo, type ReactNode } from 'react';
import { cx, Heading, IconBtn } from '../../components/kit';
import { addDays } from '../../rules/day';
import { monthGrid } from '../../rules/plans';
import { fullDay } from '../useDay';
import css from '../plans/plan.module.css';

const NAME = new Intl.DateTimeFormat('en-IN', { month: 'long', timeZone: 'UTC' });
const at = (day: string) => new Date(`${day}T12:00:00Z`);
export const shiftMonth = (month: string, by: number): string => {
  const d = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + by, 1));
  return d.toISOString().slice(0, 7);
};
/** "December", and with its year when that is not this one. */
export const monthName = (month: string, today: string): string => `${NAME.format(at(`${month}-01`))}${month.slice(0, 4) === today.slice(0, 4) ? '' : ` ${month.slice(0, 4)}`}`;

export type Dot = 'both' | 'plan' | null;

/** A month with a dot where something is; a heart-red one where it is for both. */
export function Month({ month, onMonth, today, picked, onPick, dot, compact, head }: { month: string; onMonth: (m: string) => void; today: string; picked: string | null; onPick: (day: string) => void; dot: (day: string) => Dot; compact?: boolean; /** Instead of the arrows (laptop). */ head?: ReactNode }) {
  const weeks = useMemo(() => monthGrid(month), [month]);
  const name = monthName(month, today);
  return (
    <div className={compact ? css.compact : undefined}>
      <div className={css.monthHead}>
        <Heading>{name}</Heading>
        <span className={css.arrows}>
          {head}
          <IconBtn icon="left" size={22} label="The month before" onClick={() => onMonth(shiftMonth(month, -1))} />
          <IconBtn icon="chev" size={22} label="The next month" onClick={() => onMonth(shiftMonth(month, 1))} />
        </span>
      </div>
      <div className={css.grid} role="group" aria-label={name}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className={css.dow} aria-hidden>
            {d}
          </span>
        ))}
        {weeks.flat().map((d, i) => {
          if (!d) return <span key={`x${i}`} className={css.late} />;
          const is = dot(d);
          return (
            <button key={d} type="button" className={cx(css.day, d === today && css.today, d === picked && css.picked)} aria-pressed={d === picked} aria-label={`${fullDay(d)}${is === 'both' ? ', something for both of you' : is ? ', something planned' : ''}`} onClick={() => onPick(d)}>
              <span>{Number(d.slice(8))}</span>
              {is && <span className={cx(css.dot, is === 'both' && css.both)} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
export const monthEnd = (month: string): string => addDays(`${shiftMonth(month, 1)}-01`, -1);
