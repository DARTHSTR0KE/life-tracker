import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Btn, cx, Heading, IconBtn, TextLink, Tick } from '../components/kit';
import { Sheet } from '../components/Sheet';
import ui from '../components/ui.module.css';
import { useActiveFocus, useSettings, useSteps, useTask } from '../data/hooks';
import { extendFocus, keepForLater } from '../data/tasksRepo';
import { Dial } from './Dial';
import { TaskSheet } from './TaskSheet';
import { useTaskActions } from './useTaskActions';
import { useWorld } from './useWorld';
import { WorldScene } from './WorldScene';
import css from './focus.module.css';

/** One task and its timer: Ro works along. */
export function FocusScreen() {
  const { taskId = '' } = useParams();
  const navigate = useNavigate();
  const act = useTaskActions();
  const world = useWorld();
  const settings = useSettings();
  const task = useTask(taskId || null);
  const steps = useSteps(taskId || null);
  const focus = useActiveFocus();
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const running = focus && (focus.task_id ?? '') === taskId ? focus : null;
  const paused = settings.focusPaused?.taskId === taskId ? settings.focusPaused : null;
  const planned = running?.planned_min ?? paused?.leftMin ?? settings.focusMin;
  const leave = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));

  if (task === undefined) return null;
  // An old link to a task that was deleted.
  if (!task) return <Navigate to="/" replace />;
  const open = steps.find((s) => !s.done);
  const done = task.status !== 'open';
  const finish = async () => {
    await act.done(task);
    leave();
  };
  return (
    <div className={css.page}>
      <header className={css.scene}>
        <WorldScene world={world} activity="work" left={0} />
        <div className={css.fade} />
        <div className={css.top}>
          <IconBtn icon="back" label="Back" onClick={leave} className={css.round} />
          <IconBtn icon="more" label="More" onClick={() => setMenu(true)} className={css.round} />
        </div>
      </header>
      <Heading as="h1" className={css.title}>
        {task.title}
      </Heading>
      <Dial planned={planned} startedAt={running?.started_at ?? null} size={200} />
      {steps.length > 0 && (
        <ul className={css.steps}>
          {steps.map((s) => (
            <li key={s.id} className={cx(css.step, s.done && css.stepDone, s.id === open?.id && css.stepNow)}>
              <Tick size={24} done={s.done} label={s.title} onChange={() => void act.tickStep(s.id)} />
              <span className={ui.grow}>{s.title}</span>
              {s.est_min && !s.done && <span className={ui.faint}>{s.est_min} min</span>}
            </li>
          ))}
        </ul>
      )}
      <footer className={css.foot}>
        {done ? (
          <Btn block size="lg" onClick={leave}>
            Done. Back to today
          </Btn>
        ) : (
          <div className={css.buttons}>
            {running ? (
              <Btn ghost size="lg" className={css.pause} onClick={() => void act.pause(running.id)}>
                Pause
              </Btn>
            ) : (
              <Btn ghost={!!paused} icon="play" size="lg" className={paused ? css.pause : undefined} block={!paused} onClick={() => void act.start(task)}>
                {paused ? 'Go on' : 'Start'}
              </Btn>
            )}
            {(running || paused) &&
              (open ? (
                <Btn block size="lg" icon="tick" onClick={() => void act.tickStep(open.id)}>
                  Step done
                </Btn>
              ) : (
                <Btn block size="lg" icon="tick" onClick={() => void finish()}>
                  Done
                </Btn>
              ))}
          </div>
        )}
        {!done && (
          <TextLink
            quiet
            onClick={async () => {
              await keepForLater(taskId);
              leave();
            }}
          >
            Keep for later
          </TextLink>
        )}
      </footer>
      <Sheet open={menu} title={task.title} onClose={() => setMenu(false)}>
        <div className={ui.stack}>
          {running && (
            <Btn
              ghost
              block
              icon="plus"
              onClick={() => {
                void extendFocus(running.id);
                setMenu(false);
              }}
            >
              10 more minutes
            </Btn>
          )}
          <Btn
            ghost
            block
            icon="tasks"
            onClick={() => {
              setMenu(false);
              setEditing(true);
            }}
          >
            Break it up
          </Btn>
          {!done && open && (
            <Btn ghost block icon="tick" onClick={() => void finish()}>
              The whole task is done
            </Btn>
          )}
        </div>
      </Sheet>
      <TaskSheet taskId={editing ? task.id : null} focusSteps onClose={() => setEditing(false)} />
    </div>
  );
}
