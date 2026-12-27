import { useState } from 'react';
import { create } from 'zustand';
import { Btn, cx } from '../components/kit';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import type { Task } from '../data/db';
import { useAllSteps, useHelps, useTask, useTodayKey } from '../data/hooks';
import type { PickUp } from '../data/tasksRepo';
import { minutesLeft } from '../rules/route';
import { isLeftover } from '../rules/tasks';
import { useTaskActions } from './useTaskActions';
import { useWhen } from './useWhen';
import { WhenPicker, type When } from './WhenPicker';
import css from './when.module.css';

interface Ask {
  title: string;
  /** Filled in with today and its first free time, or not answered yet. */
  start: 'today' | 'open';
  go: (when: PickUp) => void;
}
/** Asked over any screen, when a note becomes a task, or for the time you tapped. */
export const useWhenAsk = create<{ ask: Ask | null; taskId: string | null; show: (a: Ask) => void; change: (taskId: string) => void; hide: () => void }>()((set) => ({
  ask: null,
  taskId: null,
  show: (ask) => set({ ask, taskId: null }),
  change: (taskId) => set({ taskId, ask: null }),
  hide: () => set({ ask: null, taskId: null }),
}));

export function WhenAsk() {
  const { ask, taskId, hide } = useWhenAsk();
  const task = useTask(taskId);
  if (ask) return <AskSheet {...ask} onClose={hide} />;
  return task ? <WhenSheet key={task.id} task={task} onClose={hide} /> : null;
}

/** Change when you pick a task up: tap its time. */
export function WhenSheet({ task, onClose }: { task: Task; onClose: () => void }) {
  const today = useTodayKey();
  const steps = useAllSteps();
  const act = useTaskActions();
  const old = isLeftover(task, today);
  return (
    <TheSheet
      title={task.title}
      first={{ day: old ? undefined : (task.plan_day ?? undefined), time: old ? null : task.plan_time }}
      minutes={minutesLeft(task, steps)}
      taskId={task.id}
      unsure={!old}
      onClose={onClose}
      go={(w) => void act.plan(task, w.day, w.time)}
      other={(place) => void act.place(task.id, place)}
    />
  );
}

function AskSheet({ title, start, go, onClose }: Ask & { onClose: () => void }) {
  const w = useWhen();
  return <TheSheet title={title} first={start === 'today' ? { day: w.today, time: w.gap(w.today, null) } : { day: undefined, time: null }} minutes={null} onClose={onClose} go={go} />;
}

function TheSheet({ title, first, minutes, taskId, unsure, onClose, go, other }: { /** Not on a day at all. */ other?: (place: 'week' | 'someday') => void; title: string; first: When; minutes: number | null; taskId?: string; unsure?: boolean; onClose: () => void; go: (w: PickUp) => void }) {
  const [when, setWhen] = useState(first);
  // "Give it a time": nothing goes on today without one.
  const [needsTime, today] = [useHelps().needsTime, useTodayKey()];
  return (
    <Sheet open title="When will you pick it up?" onClose={onClose}>
      <p className={`${ui.muted} ${css.task}`}>{title}</p>
      <WhenPicker value={when} onChange={setWhen} minutes={minutes} taskId={taskId} unsure={unsure} />
      <Btn
        block
        size="lg"
        className={css.save}
        disabled={when.day === undefined || (needsTime && when.day === today && !when.time)}
        onClick={() => {
          onClose();
          go({ day: when.day ?? null, time: when.time });
        }}
      >
        Save
      </Btn>
      {other && (
        <>
          <span className={cx(ui.label, css.other)}>Or not on a day</span>
          <div className={ui.chips}>
            {(['week', 'someday'] as const).map((place) => (
              <button key={place} type="button" className={ui.chip} onClick={() => (onClose(), other(place))}>
                {place === 'week' ? 'This week' : 'Someday'}
              </button>
            ))}
          </div>
        </>
      )}
    </Sheet>
  );
}
