import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { useSettings, useSteps, useTask, useTodayKey } from '../data/hooks';
import { addStep, BoxFullError, completeTask, deleteStep, deleteTask, moveTask, parkTask, startFocus, toggleStep, unparkTask } from '../data/tasksRepo';
import type { Quadrant } from '../rules/config';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { dueLabel, estimateLabel } from './taskLabels';
import s from './tasks.module.css';

const QUADS: Quadrant[] = [1, 2, 3, 4];

/** Task detail: steps, focus timer, move, done, park. */
export function TaskSheet({ taskId, onClose }: { taskId: string | null; onClose: () => void }) {
  const v = useVocab();
  const task = useTask(taskId);
  const steps = useSteps(taskId);
  const today = useTodayKey();
  const settings = useSettings();
  const report = useFeedback((st) => st.report);
  const [newStep, setNewStep] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  if (!taskId || !task) return null;
  const close = () => {
    setMessage(null);
    onClose();
  };
  const guard = async (fn: () => Promise<unknown>) => {
    try {
      setMessage(null);
      await fn();
    } catch (e) {
      if (e instanceof BoxFullError) setMessage(`${fill(v.boxFull, { box: v.boxes[e.quadrant - 1] })}. Finish, move or park one there first.`);
      else throw e;
    }
  };
  const nextStep = steps.find((x) => !x.done);

  return (
    <Sheet open title={task.title} onClose={close}>
      <p className={ui.faint}>
        {v.boxes[task.quadrant - 1]} · {task.list === 'work' ? 'Work' : 'Personal'} · {dueLabel(task.due_date, today)}
        {task.estimate_min ? ` · ${estimateLabel(task.estimate_min)}` : ''}
        {task.actual_min ? ` · ${task.actual_min} min focused` : ''}
      </p>

      {task.status === 'open' && (
        <div className={s.sheetActions}>
          <button
            type="button"
            className={`${ui.btn} ${ui.primary}`}
            onClick={async () => {
              report(await completeTask(task.id), { vars: { task: task.title } });
              close();
            }}
          >
            <Check size={16} aria-hidden /> {v.done}
          </button>
          <button
            type="button"
            className={ui.btn}
            onClick={async () => {
              await startFocus(task.id, settings.focusMin);
              close();
            }}
          >
            {v.startFocus} · {settings.focusMin} min
          </button>
        </div>
      )}

      <span className={ui.label}>
        {v.breakItUp}
        {nextStep ? ` · next: ${nextStep.title}` : ''}
      </span>
      <ul className={s.steps}>
        {steps.map((st) => (
          <li key={st.id} className={ui.listRow}>
            <button
              type="button"
              className={st.done ? `${s.stepTick} ${s.stepDone}` : s.stepTick}
              role="checkbox"
              aria-checked={st.done}
              onClick={async () => report(await toggleStep(st.id))}
            >
              <span className={s.box}>{st.done && <Check size={14} aria-hidden />}</span>
              <span>{st.title}</span>
            </button>
            <button type="button" className={s.iconBtn} aria-label={`Delete step ${st.title}`} onClick={() => deleteStep(st.id)}>
              <Trash2 size={16} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form
        className={ui.row}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!newStep.trim()) return;
          await addStep(task.id, newStep);
          setNewStep('');
        }}
      >
        <input className={ui.input} placeholder={v.addStep} value={newStep} onChange={(e) => setNewStep(e.target.value)} aria-label={v.addStep} />
        <button type="submit" className={ui.btn} aria-label={v.addStep}>
          <Plus size={18} aria-hidden />
        </button>
      </form>

      <span className={ui.label}>Move to</span>
      <div className={ui.chips}>
        {QUADS.map((q) => (
          <button
            key={q}
            type="button"
            className={q === task.quadrant ? `${ui.chip} ${ui.chipOn}` : ui.chip}
            onClick={() => guard(() => moveTask(task.id, q))}
          >
            {v.boxes[q - 1]}
          </button>
        ))}
      </div>
      {message && <p className={ui.error}>{message}</p>}

      <div className={s.sheetActions}>
        {task.status === 'parked' ? (
          <button type="button" className={ui.btn} onClick={() => guard(() => unparkTask(task.id))}>
            Back on the board
          </button>
        ) : (
          task.status === 'open' && (
            <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => parkTask(task.id).then(close)}>
              {v.park}
            </button>
          )
        )}
        <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => deleteTask(task.id).then(close)}>
          Delete
        </button>
      </div>
    </Sheet>
  );
}
