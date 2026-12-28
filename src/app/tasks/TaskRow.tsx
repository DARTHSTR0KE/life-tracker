import { Icon } from '../../components/Icon';
import { cx, Tick } from '../../components/kit';
import ui from '../../components/ui.module.css';
import type { Task, TaskStep } from '../../data/db';
import { lengthLabel, minutesLeft } from '../../rules/route';
import { orderedSteps } from '../../rules/steps';
import { beforeLabel, dueLabel } from '../taskLabels';
import { useTaskActions } from '../useTaskActions';
import css from './tasks.module.css';
import { time12 } from '../../rules/clock12';

/** The quiet line under a task: "6:00 pm", "Before Sunday", "2 hr, in 4 steps", "Step 2 of 4". */
export function taskNote(t: Task, steps: readonly TaskStep[], today: string): string {
  const own = orderedSteps(steps, t.id);
  const done = own.filter((s) => s.done).length;
  const day = t.plan_day ?? t.due_date;
  const mins = lengthLabel(minutesLeft(t, steps));
  const clock = t.plan_time && t.plan_day && t.plan_day >= today ? time12(t.plan_time) : '';
  return [
    day && day !== today ? (day > today && !t.plan_day ? beforeLabel(day, today) : dueLabel(day, today)) : '',
    clock,
    own.length ? (done === own.length ? 'All steps done' : done ? `Step ${done + 1} of ${own.length}` : [mins, `in ${own.length} ${own.length === 1 ? 'step' : 'steps'}`].filter(Boolean).join(', ')) : clock && t.plan_day === today ? '' : mins,
  ]
    .filter(Boolean)
    .join(', ');
}

/** What matters has a star at its end. */
export const Matters = () => (
  <span className={css.star} role="img" aria-label="Matters">
    <Icon name="star" size={21} />
  </span>
);

/** A task in a list: its tick, its name, one quiet line. */
export function TaskRow({ t, steps, today, note, onOpen }: { t: Task; steps: readonly TaskStep[]; today: string; note?: string; onOpen: () => void }) {
  const act = useTaskActions();
  const done = t.status === 'done';
  const small = done ? '' : t.status === 'parked' ? 'Put away for now' : (note ?? taskNote(t, steps, today));
  return (
    <li className={css.row}>
      {t.status === 'parked' ? <span className={css.noTick} /> : <Tick done={done} label={t.title} onChange={() => void (done ? act.reopen(t) : act.done(t))} />}
      <button type="button" className={cx(css.open, done && css.done)} onClick={onOpen} aria-label={`Open ${t.title}`}>
        <span className={cx(ui.grow, css.name)}>{t.title}</span>
        {small && <small>{small}</small>}
      </button>
      {t.quadrant === 1 && !done && <Matters />}
    </li>
  );
}
