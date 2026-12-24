import { Fragment, useRef, useState } from 'react';
import { ScreenHeader } from '../components/ScreenHeader';
import { cx, Heading, TextLink, Tick } from '../components/kit';
import ui from '../components/ui.module.css';
import type { Task } from '../data/db';
import { useAllSteps, useTasks, useTodayKey } from '../data/hooks';
import { addDays } from '../rules/day';
import { lengthLabel, minutesLeft, todayTasks } from '../rules/route';
import { leftovers } from '../rules/tasks';
import { FromBefore } from './FromBefore';
import css from './fromBefore.module.css';
import { HabitRow } from './Habits';
import { useTaskActions } from './useTaskActions';
import { WhenSheet } from './WhenSheet';
import { useAsksWhy, WhySlipped } from './WhySlipped';

/** Behind the evening reminder: what is still open today, each to do now, tomorrow or another day. */
export function EveningScreen() {
  const act = useTaskActions();
  const today = useTodayKey();
  const tasks = useTasks();
  const steps = useAllSteps();
  const [when, setWhen] = useState<Task | null>(null);
  const slip = useAsksWhy();
  const open = todayTasks(tasks, today);
  // The one he just moved keeps its place while it is asked about.
  const places = useRef<string[]>([]);
  const asked = slip && !open.some((t) => t.id === slip.task_id) && places.current.includes(slip.task_id) ? places.current.indexOf(slip.task_id) : -1;
  if (!slip) places.current = open.map((t) => t.id);
  else if (asked < 0) places.current = [...new Set([...places.current, ...open.map((t) => t.id)])];
  const at = asked < 0 ? -1 : places.current.slice(0, asked).filter((id) => open.some((t) => t.id === id)).length;
  const why = slip && (
    <li key={slip.id} className={css.asked}>
      <div className={css.task}>
        <p className={css.moved}>{slip.title}</p>
        <WhySlipped slip={slip} />
      </div>
    </li>
  );
  return (
    <>
      <ScreenHeader title="Still open today" backTo="/" />
      <div className={css.page}>
        {open.length || at >= 0 ? (
          <ul className={cx(css.rows, css.evening)}>
            {open.map((t, i) => (
              <Fragment key={t.id}>
              {i === at && why}
              <li>
                <Tick done={false} size={24} label={t.title} onChange={() => void act.done(t)} />
                <div className={css.task}>
                  <button type="button" className={css.name} onClick={() => act.open(t.id)} aria-label={`Open ${t.title}`}>
                    <span>{t.title}</span>
                    <span className={ui.faint}>{[t.plan_time, lengthLabel(minutesLeft(t, steps))].filter(Boolean).join(', ')}</span>
                  </button>
                  <span className={css.acts}>
                    <TextLink label={`${t.title}: do it now`} onClick={() => void act.start(t)}>
                      Do it now
                    </TextLink>
                    <TextLink quiet label={`${t.title}: tomorrow`} onClick={() => void act.plan(t, addDays(today, 1), null)}>
                      Tomorrow
                    </TextLink>
                    <TextLink quiet label={`${t.title}: pick a day`} onClick={() => setWhen(t)}>
                      Pick a day
                    </TextLink>
                  </span>
                </div>
              </li>
              </Fragment>
            ))}
            {at === open.length && why}
          </ul>
        ) : (
          <p className={ui.muted}>No tasks left for today.</p>
        )}
        <Heading as="h2" className={css.habits}>
          Habits
        </Heading>
        <HabitRow />
        <FromBefore tasks={leftovers(tasks, today)} steps={steps} today={today} onOpen={act.open} />
        {slip && at < 0 && <ul className={css.rows}>{why}</ul>}
      </div>
      {when && <WhenSheet task={when} onClose={() => setWhen(null)} />}
    </>
  );
}
