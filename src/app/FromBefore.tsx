import { useState } from 'react';
import { Icon } from '../components/Icon';
import { cx, TextLink, Tick } from '../components/kit';
import ui from '../components/ui.module.css';
import type { Task, TaskStep } from '../data/db';
import { leftoverSince } from '../rules/tasks';
import { lengthLabel, minutesLeft } from '../rules/route';
import { dueLabel } from './taskLabels';
import { useTaskActions } from './useTaskActions';
import { WhenSheet } from './WhenSheet';
import css from './fromBefore.module.css';

/** With more than this the group starts closed. */
const OPEN_UP_TO = 3;

/** Tasks of earlier days, quietly under today's: they count in none of today's numbers. */
export function FromBefore({ tasks, steps, today, onOpen, className, closed }: { tasks: readonly Task[]; steps: readonly TaskStep[]; today: string; onOpen: (id: string) => void; className?: string; /** Closed until he opens it. */ closed?: boolean }) {
  const act = useTaskActions();
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [when, setWhen] = useState<Task | null>(null);
  const sheet = when && <WhenSheet task={when} onClose={() => setWhen(null)} />;
  if (!tasks.length) return sheet;
  const open = chosen ?? (!closed && tasks.length <= OPEN_UP_TO);
  return (
    <section className={cx(css.group, className)} aria-label="From before">
      <button type="button" className={css.head} aria-expanded={open} onClick={() => setChosen(!open)}>
        <span className={ui.grow}>From before</span>
        <span>{tasks.length}</span>
        <span className={cx(css.chev, open && css.down)}>
          <Icon name="chev" size={18} />
        </span>
      </button>
      {open && (
        <>
          <ul className={css.rows}>
            {tasks.map((t) => (
              <li key={t.id}>
                <Tick done={false} size={24} label={t.title} onChange={() => void act.done(t)} />
                <div className={css.task}>
                  <button type="button" className={css.name} onClick={() => onOpen(t.id)} aria-label={`Open ${t.title}`}>
                    <span>{t.title}</span>
                    <span className={ui.faint}>{[dueLabel(leftoverSince(t, today), today), lengthLabel(minutesLeft(t, steps))].filter(Boolean).join(', ')}</span>
                  </button>
                  <span className={css.acts}>
                    <TextLink label={`${t.title}: today`} onClick={() => void act.plan(t, today, null)}>
                      Today
                    </TextLink>
                    <TextLink quiet label={`${t.title}: pick a day`} onClick={() => setWhen(t)}>
                      Pick a day
                    </TextLink>
                    <TextLink quiet label={`${t.title}: someday`} onClick={() => void act.place(t.id, 'someday')}>
                      Someday
                    </TextLink>
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {tasks.length > 1 && (
            <div className={css.all}>
              <button type="button" className={ui.chip} onClick={() => void act.allFromBefore('today')}>
                Bring all to today
              </button>
              <button type="button" className={ui.chip} onClick={() => void act.allFromBefore('someday')}>
                Move all to Someday
              </button>
            </div>
          )}
        </>
      )}
      {sheet}
    </section>
  );
}
