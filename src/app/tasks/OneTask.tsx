// [39] One task: its steps, Start, Move it, and everything else about it under More.
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BoxPicker } from '../../components/BoxPicker';
import { Btn, Heading, TextLink } from '../../components/kit';
import { ListPage } from '../../components/Page';
import { Ask, GoRow } from '../../components/rows';
import { Sheet } from '../../components/Sheet';
import { StepsEditor } from '../../components/StepsEditor';
import ui from '../../components/ui.module.css';
import type { Task, TaskStep } from '../../data/db';
import { useFocusSessions, useNow, useSettings, useSteps, useTask, useTodayKey } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { addStep, BoxFullError, deleteStep, deleteTask, moveTask, parkTask, pinNow, reorderSteps, restoreTask, toggleStep, unparkTask, updateStep, updateTask } from '../../data/tasksRepo';
import { RULES } from '../../rules/config';
import { formatDuration } from '../../rules/panel';
import { lengthLabel, minutesLeft } from '../../rules/route';
import { isLeftover, leftoverSince } from '../../rules/tasks';
import { taskMinutes } from '../../rules/time';
import { count } from '../../rules/words';
import { useVocab } from '../../theme/themeStore';
import { useWide } from '../../theme/useWide';
import { fill } from '../../theme/vocabulary';
import { DueField } from '../DueField';
import { useFeedback } from '../feedback';
import { beforeLabel, dueLabel } from '../taskLabels';
import { shortDay } from '../useDay';
import { useTaskActions } from '../useTaskActions';
import { WhenSheet } from '../WhenSheet';
import { taskPicture } from './taskPicture';
import { useOneTask } from './useOneTask';
import css from './tasks.module.css';

/** "Saturday 26, 2 hr in 4 steps", "Today, 16:40, 10 min" */
export function aboutTask(t: Task, steps: readonly TaskStep[], today: string): string {
  const old = isLeftover(t, today);
  const day = old ? dueLabel(leftoverSince(t, today), today) : t.plan_day ? (t.plan_day === today ? 'Today' : shortDay(t.plan_day)) : t.due_date ? beforeLabel(t.due_date, today) : t.quadrant === 4 ? 'Someday' : t.quadrant === 2 ? 'This week' : 'Today';
  const mins = lengthLabel(minutesLeft(t, steps));
  const own = steps.filter((s) => s.task_id === t.id).length;
  const long = own ? (mins ? `${mins} in ${count(own, 'step')}` : count(own, 'step')) : mins;
  return [t.status === 'done' ? 'Done' : t.status === 'parked' ? 'Put away for now' : day, !old && t.status === 'open' && t.plan_day ? t.plan_time : null, long].filter(Boolean).join(', ');
}

/** The page on the phone. On the laptop the list stays, with the task in a sheet over it. */
export function OneTaskPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const wide = useWide();
  const task = useTask(id);
  const focusSteps = params.get('steps') === '1';
  useEffect(() => {
    if (wide) useOneTask.getState().show(id, focusSteps);
  }, [wide, id, focusSteps]);
  if (wide) return <Navigate to="/tasks" replace />;
  // `null` once it is known that there is none (deleted on another device).
  if (task === null) return <Navigate to="/tasks" replace />;
  return (
    <ListPage title="Tasks" sub="One task" points picture={taskPicture(task?.title ?? '')}>
      {task && (
        <section className={`${ui.glass} ${css.one}`} aria-label={task.title}>
          <TaskBody task={task} focusSteps={focusSteps} head onClose={() => navigate('/tasks')} />
        </section>
      )}
    </ListPage>
  );
}

export function OneTaskSheet() {
  const { id, steps, hide } = useOneTask();
  const task = useTask(id);
  if (!id || !task) return null;
  return (
    <Sheet open title={task.title} onClose={hide}>
      <TaskBody key={id} task={task} focusSteps={steps} onClose={hide} />
    </Sheet>
  );
}

function TaskBody({ task, focusSteps, head, onClose }: { task: Task; focusSteps: boolean; /** Its name is not above it already. */ head?: boolean; onClose: () => void }) {
  const steps = useSteps(task.id);
  const today = useTodayKey();
  const settings = useSettings();
  const report = useFeedback((s) => s.report);
  const act = useTaskActions();
  const [asking, setAsking] = useState(false);
  const [more, setMore] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // "Break it up" on the pop-up: the cursor is in the row for the next step.
  useEffect(() => {
    if (!focusSteps) return;
    const id = setTimeout(() => {
      const input = box.current?.querySelector<HTMLInputElement>('[data-new-step]');
      input?.scrollIntoView({ block: 'center' });
      input?.focus();
    }, 150);
    return () => clearTimeout(id);
  }, [focusSteps]);
  const open = task.status === 'open';
  return (
    <div ref={box} className={css.body}>
      <p className={css.about}>{aboutTask(task, steps, today)}</p>
      {head && (
        <Heading as="h2" size="title" className={css.oneTitle}>
          {task.title}
        </Heading>
      )}
      <StepsEditor
        steps={steps}
        onAdd={(title) => addStep(task.id, title)}
        onEdit={(id, patch) => updateStep(id, patch)}
        onRemove={(id) => deleteStep(id)}
        onReorder={(ids) => reorderSteps(task.id, ids)}
        onToggle={async (id) => report(await toggleStep(id))}
      />
      {open && (
        <>
          <div className={css.acts}>
            <Btn
              icon="play"
              onClick={async () => {
                onClose();
                await act.start(task);
              }}
            >
              {settings.focusPaused?.taskId === task.id ? 'Go on' : 'Start'}
            </Btn>
            <Btn line onClick={() => setAsking(true)}>
              Move it
            </Btn>
          </div>
          <div className={css.links}>
            <TextLink
              onClick={async () => {
                onClose();
                await act.done(task);
              }}
            >
              It’s done
            </TextLink>
            <TextLink onClick={() => setMore(!more)}>{more ? 'Less' : 'More'}</TextLink>
          </div>
        </>
      )}
      {task.status === 'parked' && (
        <div className={css.acts}>
          <Btn onClick={() => void act.kindly(() => unparkTask(task.id))}>Take it up again</Btn>
        </div>
      )}
      {!open && (
        <div className={css.links}>
          <TextLink onClick={() => setMore(!more)}>{more ? 'Less' : 'More'}</TextLink>
        </div>
      )}
      {more && <TaskMore task={task} onClose={onClose} />}
      {asking && <WhenSheet task={task} onClose={() => setAsking(false)} />}
    </div>
  );
}

function TaskMore({ task, onClose }: { task: Task; onClose: () => void }) {
  const v = useVocab();
  const settings = useSettings();
  const report = useFeedback((s) => s.report);
  const [full, setFull] = useState<string | null>(null);
  const [name, setName] = useState(task.title);
  const focused = taskMinutes(useFocusSessions(), task.id, useNow(30_000));
  const pinned = settings.nowPin?.taskId === task.id;
  const open = task.status === 'open';
  const move = async (q: Task['quadrant']) => {
    setFull(null);
    try {
      await moveTask(task.id, q);
    } catch (e) {
      if (!(e instanceof BoxFullError)) throw e;
      setFull(`${fill(v.boxFull, { box: v.boxes[e.quadrant - 1] })}. Finish, move or put one away there first.`);
    }
  };
  return (
    <div className={css.more}>
      <Ask htmlFor="task-name">Its name</Ask>
      <input
        id="task-name"
        className={ui.input}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => {
          const title = name.trim();
          if (!title) setName(task.title);
          else if (title !== task.title) void updateTask(task.id, { title });
        }}
      />
      {open && (
        <>
          <Ask>Where does it go?</Ask>
          <BoxPicker label="Where does it go?" value={task.quadrant} onChange={(q) => q !== task.quadrant && void move(q)} detail={(q) => `+${RULES.tasks.byQuadrant[q].pts}`} />
          {full && (
            <p className={ui.error} role="status">
              {full}
            </p>
          )}
          <Ask>Work or personal?</Ask>
          <ListPicker value={task.list} onChange={(list) => void updateTask(task.id, { list })} />
          <DueField value={task.due_date} onChange={(due_date) => void updateTask(task.id, { due_date })} />
          <GoRow title={pinned ? v.panel.unpin : v.panel.doThisNow} small={pinned ? undefined : 'It comes first on Today'} plain line onClick={() => void pinNow(pinned ? null : task.id)} />
          <GoRow title={v.park} small="It leaves the lists and can come back" plain line onClick={() => void parkTask(task.id).then(onClose)} />
        </>
      )}
      <GoRow
        title="Throw it away"
        plain
        onClick={async () => {
          onClose();
          await deleteTask(task.id);
          report(NOTHING, { undo: () => restoreTask(task.id) });
        }}
      />
      {focused > 0 && (
        <p className={css.spent}>
          <Link to="/me/time" onClick={onClose}>
            {fill(v.time.total, { t: formatDuration(focused) })}
          </Link>
        </p>
      )}
    </div>
  );
}

export const ListPicker = ({ value, onChange }: { value: Task['list']; onChange: (l: Task['list']) => void }) => (
  <div className={`${ui.seg} ${css.lists}`} role="radiogroup" aria-label="Work or personal">
    {(['work', 'personal'] as const).map((l) => (
      <button key={l} type="button" role="radio" aria-checked={value === l} className={value === l ? ui.segOn : undefined} onClick={() => onChange(l)}>
        {l === 'work' ? 'Work' : 'Personal'}
      </button>
    ))}
  </div>
);
