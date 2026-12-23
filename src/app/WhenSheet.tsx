import { useState } from 'react';
import { Btn } from '../components/kit';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { Task } from '../data/db';
import { useAllSteps, useTodayKey } from '../data/hooks';
import { minutesLeft } from '../rules/route';
import { isLeftover } from '../rules/tasks';
import { useTaskActions } from './useTaskActions';
import { WhenPicker, type When } from './WhenPicker';
import css from './when.module.css';

/** Change when you pick a task up: tap its time. */
export function WhenSheet({ task, onClose }: { task: Task; onClose: () => void }) {
  const today = useTodayKey();
  const steps = useAllSteps();
  const act = useTaskActions();
  const old = isLeftover(task, today);
  const [when, setWhen] = useState<When>({ day: old ? undefined : (task.plan_day ?? undefined), time: old ? null : task.plan_time });
  return (
    <Sheet open title="When will you pick it up?" onClose={onClose}>
      <p className={`${ui.muted} ${css.task}`}>{task.title}</p>
      <WhenPicker value={when} onChange={setWhen} minutes={minutesLeft(task, steps)} taskId={task.id} unsure={!old} />
      <Btn
        block
        size="lg"
        className={css.save}
        disabled={when.day === undefined}
        onClick={async () => {
          onClose();
          await act.plan(task, when.day ?? null, when.time);
        }}
      >
        Save
      </Btn>
    </Sheet>
  );
}
