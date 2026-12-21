import { useEffect, useState } from 'react';
import { Link, useMatch, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, ListTodo, Plus } from 'lucide-react';
import { BoxPicker } from '../components/BoxPicker';
import { ScreenHeader, SectionTitle } from '../components/ScreenHeader';
import { Segmented } from '../components/Segmented';
import ui from '../components/ui.module.css';
import { useAllSteps, useNotes, useTasks, useTodayKey } from '../data/hooks';
import type { Task, TaskStep } from '../data/db';
import { RULES, type Quadrant } from '../rules/config';
import { firstOpenStep, orderedSteps } from '../rules/steps';
import { sortBoxTasks } from '../rules/tasks';
import type { ThemeLayout } from '../theme/layout';
import { money, useLayout, useVocab } from '../theme/themeStore';
import { fill } from '../theme/vocabulary';
import { BrainDumpSheet } from './BrainDumpSheet';
import { NewTaskSheet } from './NewTaskScreen';
import { dueLabel, estimateLabel } from './taskLabels';
import { TaskSheet } from './TaskSheet';
import s from './tasks.module.css';

type ListFilter = 'work' | 'personal' | 'all';
const FILTER_KEY = 'lt-task-filter';
const BOX_KEY = 'lt-task-box';

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

/** Jobs board / Desk: a compact 2×2 picker, and the chosen box's list fills the screen (rule 6). */
export function TasksScreen() {
  const v = useVocab();
  const layout = useLayout();
  const tasks = useTasks();
  const steps = useAllSteps();
  const notes = useNotes();
  const today = useTodayKey();
  const navigate = useNavigate();
  const newOpen = !!useMatch('/tasks/new');
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<ListFilter>(() => readStored(FILTER_KEY, ['work', 'personal', 'all'], 'work'));
  const [box, setBox] = useState<Quadrant>(() => Number(readStored(BOX_KEY, ['1', '2', '3', '4'], '1')) as Quadrant);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showParked, setShowParked] = useState(false);
  const dumpOpen = params.get('capture') === '1';
  const [focusSteps, setFocusSteps] = useState(false);

  // Deep link from the desktop panel's "Break it up": /tasks?task=<id>&steps=1 opens that task's steps editor.
  const linkTask = params.get('task');
  useEffect(() => {
    if (!linkTask) return;
    setOpenId(linkTask);
    setFocusSteps(params.get('steps') === '1');
    const next = new URLSearchParams(params);
    next.delete('task');
    next.delete('steps');
    setParams(next, { replace: true });
  }, [linkTask, params, setParams]);

  const visible = tasks.filter((t) => filter === 'all' || t.list === filter);
  const open = visible.filter((t) => t.status === 'open');
  const parked = visible.filter((t) => t.status === 'parked');
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 } as Record<Quadrant, number>;
  for (const t of open) counts[t.quadrant] += 1;
  const inBox = sortBoxTasks(open.filter((t) => t.quadrant === box).map((t) => ({ ...t, completed_day: null })));
  const room = filter === 'all' ? 0 : Math.max(0, RULES.tasks.capPerBox - inBox.length);
  const reward = RULES.tasks.byQuadrant[box].pts;

  const setF = (f: ListFilter) => {
    setFilter(f);
    store(FILTER_KEY, f);
  };
  const pick = (q: Quadrant) => {
    setBox(q);
    store(BOX_KEY, String(q));
  };

  return (
    <>
      <ScreenHeader title={v.titles.tasks} meta={`${open.length} open`} />
      <div className={ui.pad}>
        <Segmented
          label="List"
          value={filter}
          onChange={setF}
          options={[
            { value: 'work', label: 'Work' },
            { value: 'personal', label: 'Personal' },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>

      <div className={s.picker}>
        <BoxPicker label="Boxes" value={box} onChange={pick} counts={counts} />
        <p className={s.caption}>{v.boxCaption}</p>
      </div>

      <section className={s.boxList} aria-label={v.boxes[box - 1]}>
        <SectionTitle
          title={v.boxes[box - 1]}
          color={`var(--q${box}-title, var(--q${box}))`}
          note={filter === 'all' ? `${inBox.length} open` : `${inBox.length} of ${RULES.tasks.capPerBox} · +${money(v, reward)} each`}
        />
        <ul className={s.rows}>
          {inBox.map((t) => (
            <TaskRow key={t.id} task={t} steps={steps} today={today} layout={layout} onOpen={() => setOpenId(t.id)} />
          ))}
        </ul>
        {room > 0 && (
          <div className={s.room}>
            {Array.from({ length: room }, (_, i) => (
              <span key={i} className={s.slot} aria-hidden />
            ))}
            <span className={s.roomText}>{fill(v.roomFor, { n: room })}</span>
          </div>
        )}
        {inBox.length === 0 && filter === 'all' && <p className={s.roomText}>Nothing here.</p>}
      </section>

      {parked.length > 0 && (
        <div className={s.parked}>
          <button type="button" className={s.parkedToggle} onClick={() => setShowParked(!showParked)} aria-expanded={showParked}>
            {v.parked} · {parked.length}
          </button>
          {showParked && (
            <ul className={s.rows}>
              {parked.map((t) => (
                <TaskRow key={t.id} task={t} steps={steps} today={today} layout={layout} onOpen={() => setOpenId(t.id)} parked />
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Brain dump bar and + share one row pinned above the nav, so the + never covers the bar. */}
      <div className={s.actionRow}>
        <button type="button" className={s.dumpBar} onClick={() => setParams({ capture: '1' })}>
          <span className={s.dumpName}>{v.brainDump}</span>
          <span className={s.dumpCount}>{notes.length ? `${notes.length} waiting to sort` : 'Get it out of your head'}</span>
        </button>
        <Link to={`/tasks/new${filter === 'personal' ? '?list=personal' : ''}`} className={s.fab} aria-label={v.newTask}>
          <Plus size={26} strokeWidth={2.6} aria-hidden />
        </Link>
      </div>

      <TaskSheet
        taskId={openId}
        focusSteps={focusSteps}
        onClose={() => {
          setOpenId(null);
          setFocusSteps(false);
        }}
      />
      <BrainDumpSheet open={dumpOpen} onClose={() => (params.get('capture') ? navigate('/tasks', { replace: true }) : undefined)} />
      {newOpen && <NewTaskSheet onDone={(q) => q && pick(q)} />}
    </>
  );
}

function TaskRow({
  task,
  steps,
  today,
  layout,
  onOpen,
  parked = false,
}: {
  task: Task;
  steps: readonly TaskStep[];
  today: string;
  layout: ThemeLayout;
  onOpen: () => void;
  parked?: boolean;
}) {
  const v = useVocab();
  const own = orderedSteps(steps, task.id);
  const next = firstOpenStep(own);
  const doneCount = own.filter((x) => x.done).length;
  const word = v.stepWord.charAt(0).toUpperCase() + v.stepWord.slice(1);
  const sub = parked
    ? v.boxes[task.quadrant - 1]
    : [next ? `${doneCount === 0 ? `First ${v.stepWord}` : `Next ${v.stepWord}`}: ${next.title}` : own.length ? `All ${v.stepWord}s done` : '', dueLabel(task.due_date, today)]
        .filter(Boolean)
        .join(' · ');
  return (
    <li>
      <button type="button" className={s.row} onClick={onOpen} aria-label={`${task.title}. ${sub}`}>
        {layout.look === 'soft' ? (
          <span className={`${s.avatar} ${s[`av${task.quadrant}`]}`} aria-hidden>
            <ListTodo size={22} strokeWidth={2} />
          </span>
        ) : (
          <span className={s.marker} style={{ background: `var(--q${task.quadrant})` }} aria-hidden />
        )}
        <span className={s.rowMain}>
          <span className={s.rowLine}>
            <span className={s.rowTitle}>{task.title}</span>
            {task.estimate_min ? <span className={s.rowTime}>{estimateLabel(task.estimate_min).replace('~', '')}</span> : null}
          </span>
          {sub && <span className={s.rowSub}>{sub}</span>}
          {layout.levelSegments && own.length > 0 && (
            <span className={s.phases} aria-label={`${word}s: ${doneCount} of ${own.length} done`}>
              {own.map((x) => (
                <span key={x.id} className={x.done ? `${s.phase} ${s.phaseDone}` : s.phase} />
              ))}
            </span>
          )}
        </span>
        {layout.levelSegments && <ChevronRight size={18} className={s.chev} aria-hidden />}
      </button>
    </li>
  );
}
