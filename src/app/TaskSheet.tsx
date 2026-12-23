import { useEffect, useRef, useState } from 'react';
import { BoxPicker } from '../components/BoxPicker';
import { Icon } from '../components/Icon';
import { Btn } from '../components/kit';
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
  deleteStep,
  deleteTask,
  moveTask,
  parkTask,
  pinNow,
  reorderSteps,
  restoreTask,
  toggleStep,
  unparkTask,
  updateStep,
  updateTask,
} from '../data/tasksRepo';
import { useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { isLeftover, leftoverSince } from '../rules/tasks';
import { DueField } from './DueField';
import { useFeedback } from './feedback';
import { WhenSheet } from './WhenSheet';
import { useTaskActions } from './useTaskActions';
import { NOTHING } from '../data/outcome';
import { dueLabel, estimateLabel } from './taskLabels';
import s from './taskSheet.module.css';

/** One task: focus on it, its steps, its place on the route, move, park, delete. */
export function TaskSheet({ taskId, onClose, focusSteps = false }: { taskId: string | null; onClose: () => void; focusSteps?: boolean }) {
  const v = useVocab();
  const task = useTask(taskId);
  const steps = useSteps(taskId);
  const today = useTodayKey();
  const settings = useSettings();
  const report = useFeedback((st) => st.report);
  const act = useTaskActions();
  const [message, setMessage] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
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

  const open = task.status === 'open';
  const paused = settings.focusPaused?.taskId === task.id;
  const old = isLeftover(task, today);

  return (
    <Sheet open title={task.title} onClose={close}>
      <p className={ui.faint}>
        {[v.boxes[task.quadrant - 1], task.list === 'work' ? 'Work' : 'Personal', old ? dueLabel(leftoverSince(task, today), today) : '', task.estimate_min ? estimateLabel(task.estimate_min) : ''].filter(Boolean).join(', ')}
        {focused > 0 && (
          <>
            {'. '}
            <Link to="/me/time">{fill(v.time.total, { t: formatDuration(focused) })}</Link>
          </>
        )}
      </p>

      {open && (
        <>
          <div className={s.actions}>
            <Btn
              icon="play"
              onClick={async () => {
                close();
                await act.start(task);
              }}
            >
              {paused ? 'Go on' : `Focus ${settings.focusMin} min`}
            </Btn>
            <Btn
              ghost
              icon="tick"
              onClick={async () => {
                close();
                await act.done(task);
              }}
            >
              {v.done}
            </Btn>
          </div>
          <Btn ghost block size="mid" onClick={() => void pinNow(settings.nowPin?.taskId === task.id ? null : task.id)}>
            {settings.nowPin?.taskId === task.id ? v.panel.unpin : v.panel.doThisNow}
          </Btn>
        </>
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

      {open && (
        <>
          <button type="button" className={s.when} onClick={() => setAsking(true)}>
            <Icon name="clock" size={20} />
            <span className={ui.grow}>{task.plan_day && !old ? [dueLabel(task.plan_day, today), task.plan_time ?? 'any time'].join(', ') : 'When will you pick it up?'}</span>
            <Icon name="chev" size={18} />
          </button>
          {asking && <WhenSheet task={task} onClose={() => setAsking(false)} />}
          <DueField value={task.due_date} onChange={(due_date) => void updateTask(task.id, { due_date })} />
        </>
      )}

      <span className={ui.label}>Move to</span>
      <BoxPicker label="Move to" value={task.quadrant} onChange={(q) => q !== task.quadrant && guard(() => moveTask(task.id, q))} />
      {message && (
        <p className={ui.error} style={{ marginTop: 8 }} role="status">
          {message}
        </p>
      )}

      <div className={s.actions}>
        {task.status === 'parked' ? (
          <Btn ghost size="mid" onClick={() => guard(() => unparkTask(task.id))}>
            Put it back
          </Btn>
        ) : (
          open && (
            <Btn ghost size="mid" onClick={() => parkTask(task.id).then(close)}>
              {v.park}
            </Btn>
          )
        )}
        <Btn
          ghost
          size="mid"
          onClick={async () => {
            await deleteTask(task.id);
            report(NOTHING, { undo: () => restoreTask(task.id) });
            close();
          }}
        >
          Delete
        </Btn>
      </div>
    </Sheet>
  );
}
