import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { BoxPicker } from '../components/BoxPicker';
import { Sheet } from '../components/Sheet';
import { StepsEditor } from '../components/StepsEditor';
import ui from '../components/ui.module.css';
import { Link } from 'react-router-dom';
import { useFocusSessions, useNow, useSettings, useSteps, useTask, useTodayKey } from '../data/hooks';
import { formatDuration } from '../rules/panel';
import { taskMinutes } from '../rules/time';
import {
  addStep,
  BoxFullError,
  completeTask,
  deleteStep,
  deleteTask,
  moveTask,
  parkTask,
  pinNow,
  reorderSteps,
  startFocus,
  toggleStep,
  unparkTask,
  updateStep,
} from '../data/tasksRepo';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { useFeedback } from './feedback';
import { celebrateTask } from './moments';
import { dueLabel, estimateLabel } from './taskLabels';
import s from './tasks.module.css';

/** Task detail: steps (editable), focus timer, move, done, park. */
export function TaskSheet({ taskId, onClose, focusSteps = false }: { taskId: string | null; onClose: () => void; focusSteps?: boolean }) {
  const v = useVocab();
  const task = useTask(taskId);
  const steps = useSteps(taskId);
  const today = useTodayKey();
  const settings = useSettings();
  const report = useFeedback((st) => st.report);
  const [message, setMessage] = useState<string | null>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const ready = !!task;
  const now = useNow(30_000);
  const sessions = useFocusSessions();
  const focused = taskId ? taskMinutes(sessions, taskId, now) : 0;

  // Opened from the panel's "Break it up": jump to the steps and put the cursor in the next-step row.
  useEffect(() => {
    if (!focusSteps || !ready) return;
    const id = setTimeout(() => {
      const el = stepsRef.current;
      el?.scrollIntoView({ block: 'center' });
      const inputs = el?.querySelectorAll<HTMLInputElement>('input[type="text"], input:not([type])');
      inputs?.[inputs.length - 1]?.focus();
    }, 150);
    return () => clearTimeout(id);
  }, [focusSteps, ready, taskId]);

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

  return (
    <Sheet open title={task.title} onClose={close}>
      <p className={s.meta}>
        {v.boxes[task.quadrant - 1]} · {task.list === 'work' ? 'Work' : 'Personal'} · {dueLabel(task.due_date, today)}
        {task.estimate_min ? ` · ${estimateLabel(task.estimate_min)}` : ''}
      </p>
      {focused > 0 && (
        <p className={s.meta}>
          <Link to="/time">{fill(v.time.total, { t: formatDuration(focused) })}</Link>
        </p>
      )}

      {task.status === 'open' && (
        <div className={s.sheetActions}>
          <button
            type="button"
            className={`${ui.btn} ${ui.primary}`}
            onClick={async () => {
              const out = await completeTask(task.id);
              report(out, { vars: { task: task.title } });
              void celebrateTask(task.id, task.title, out);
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
          {settings.nowPin?.taskId === task.id ? (
            <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => void pinNow(null)}>
              {v.panel.unpin}
            </button>
          ) : (
            <button
              type="button"
              className={ui.btn}
              onClick={async () => {
                await pinNow(task.id);
                close();
              }}
            >
              {v.panel.doThisNow}
            </button>
          )}
        </div>
      )}

      <div className={s.block} ref={stepsRef}>
        <StepsEditor
          steps={steps}
          onAdd={(title) => addStep(task.id, title)}
          onEdit={(id, patch) => updateStep(id, patch)}
          onRemove={(id) => deleteStep(id)}
          onReorder={(ids) => reorderSteps(task.id, ids)}
          onToggle={async (id) => report(await toggleStep(id))}
        />
      </div>

      <span className={ui.label}>Move to</span>
      <BoxPicker label="Move to" size="sheet" value={task.quadrant} onChange={(q) => q !== task.quadrant && guard(() => moveTask(task.id, q))} />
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
