// Behind the evening reminder: what is still open today, each to do now, tomorrow or another day.
import { useState } from 'react';
import { Btn, TextLink } from '../components/kit';
import { Card, ListPage } from '../components/Page';
import { Resting } from '../components/Resting';
import type { Task } from '../data/db';
import { useAllSteps, useTasks, useTodayKey } from '../data/hooks';
import { addDays } from '../rules/day';
import { lengthLabel, minutesLeft, todayTasks } from '../rules/route';
import { leftovers } from '../rules/tasks';
import { FromBefore } from './FromBefore';
import { HabitRow } from './Habits';
import { TickRow, Ticks } from './mentor/parts';
import { useTaskActions } from './useTaskActions';
import { WhenSheet } from './WhenSheet';
import css from './evening.module.css';
import { time12 } from '../rules/clock12';

export function EveningScreen() {
  const act = useTaskActions();
  const today = useTodayKey();
  const tasks = useTasks();
  const steps = useAllSteps();
  const [when, setWhen] = useState<Task | null>(null);
  const open = todayTasks(tasks, today);
  const before = leftovers(tasks, today);
  return (
    <ListPage title="Still open today" back="/" picture="chai" blur>
      {!open.length && (
        <Card label="Tasks">
          <Resting>Nothing left for today. The evening is yours.</Resting>
        </Card>
      )}
      {open.length > 0 && (
        <Card label="Tasks">
          <Ticks>
            {open.map((t) => (
              <div key={t.id} className={css.one}>
                <TickRow on={false} title={t.title} small={[t.plan_time && time12(t.plan_time), lengthLabel(minutesLeft(t, steps))].filter(Boolean).join(', ')} onClick={() => void act.done(t)} />
                <div className={css.acts}>
                  <TextLink label={`${t.title}: do it now`} onClick={() => void act.start(t)}>
                    Do it now
                  </TextLink>
                  <TextLink quiet label={`${t.title}: in 30 minutes`} onClick={() => void act.soon(t)}>
                    In 30 minutes
                  </TextLink>
                  <TextLink quiet label={`${t.title}: tomorrow`} onClick={() => void act.plan(t, addDays(today, 1), null)}>
                    Tomorrow
                  </TextLink>
                  <TextLink quiet label={`${t.title}: pick a day`} onClick={() => setWhen(t)}>
                    Pick a day
                  </TextLink>
                </div>
              </div>
            ))}
          </Ticks>
        </Card>
      )}
      <Card title="Habits">
        <HabitRow />
      </Card>
      {before.length > 0 && (
        <Card label="Earlier days">
          <FromBefore tasks={before} steps={steps} today={today} onOpen={act.open} />
        </Card>
      )}
      <Btn block size="lg" to="/goodnight">
        Close the day
      </Btn>
      {when && <WhenSheet task={when} onClose={() => setWhen(null)} />}
    </ListPage>
  );
}
