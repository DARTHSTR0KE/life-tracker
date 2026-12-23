import { cx, Plus, Tick } from '../components/kit';
import ui from '../components/ui.module.css';
import type { Task, TaskStep } from '../data/db';
import { RULES } from '../rules/config';
import { lengthLabel, minutesLeft } from '../rules/route';
import { orderedSteps } from '../rules/steps';
import { beforeLabel, dueLabel } from './taskLabels';
import { useTaskActions } from './useTaskActions';
import css from './tasks.module.css';

/** The quiet line under a task: its time, where its steps are, how long, which day. */
export function taskNote(t: Task, steps: readonly TaskStep[], today: string): string {
  const own = orderedSteps(steps, t.id);
  const done = own.filter((s) => s.done).length;
  const day = t.plan_day ?? t.due_date;
  const mins = minutesLeft(t, steps);
  return [
    day && day !== today ? (day > today && !t.plan_day ? beforeLabel(day, today) : dueLabel(day, today)) : '',
    t.plan_time && t.plan_day && t.plan_day >= today ? t.plan_time : '',
    own.length ? (done === own.length ? 'All steps done' : `Step ${done + 1} of ${own.length}`) : t.plan_time && t.plan_day === today ? '' : lengthLabel(mins),
  ]
    .filter(Boolean)
    .join(', ');
}

/** A task: tick, title, one quiet line, its points. */
export function TaskRow({ t, steps, today, onOpen }: { t: Task; steps: readonly TaskStep[]; today: string; onOpen: () => void }) {
  const act = useTaskActions();
  const done = t.status === 'done';
  const note = done ? '' : taskNote(t, steps, today);
  return (
    <li className={css.row}>
      {t.status !== 'parked' && <Tick done={done} label={t.title} disabled={done} onChange={() => void act.done(t)} />}
      <button type="button" className={cx(css.open, done && css.done)} onClick={onOpen} aria-label={`Open ${t.title}`}>
        <span className={css.title}>{t.title}</span>
        {note && <span className={css.note}>{note}</span>}
      </button>
      <Plus n={RULES.tasks.byQuadrant[t.quadrant].pts} />
    </li>
  );
}

export function TaskGroup({ title, note, tasks, steps, today, onOpen, empty }: { title?: string; note?: string; tasks: readonly Task[]; steps: readonly TaskStep[]; today: string; onOpen: (id: string) => void; empty?: string }) {
  if (!tasks.length && !empty) return null;
  return (
    <section className={css.group} aria-label={title}>
      {title && (
        <div className={css.groupHead}>
          <h2 className={cx(ui.h, ui.section)}>{title}</h2>
          {note && <span className={ui.faint}>{note}</span>}
        </div>
      )}
      {tasks.length ? (
        <ul className={css.rows}>
          {tasks.map((t) => (
            <TaskRow key={t.id} t={t} steps={steps} today={today} onOpen={() => onOpen(t.id)} />
          ))}
        </ul>
      ) : (
        <p className={css.empty}>{empty}</p>
      )}
    </section>
  );
}
