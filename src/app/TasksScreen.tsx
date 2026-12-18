import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { ScreenHeader } from '../components/ScreenHeader';
import { Segmented } from '../components/Segmented';
import ui from '../components/ui.module.css';
import { useAllSteps, useNotes, useTasks, useTodayKey } from '../data/hooks';
import type { Task } from '../data/db';
import { RULES, type Quadrant } from '../rules/config';
import { BOX_DISPLAY_ORDER, sortBoxTasks } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { BrainDumpSheet } from './BrainDumpSheet';
import { dueLabel, estimateLabel } from './taskLabels';
import { TaskSheet } from './TaskSheet';
import s from './tasks.module.css';

type ListFilter = 'work' | 'personal' | 'all';
const FILTER_KEY = 'lt-task-filter';
const HINTS = ['Important · urgent', 'Important · not urgent', 'Urgent · not important', 'Not urgent · not important'];
const BOX_REWARD = (q: Quadrant) => RULES.tasks.byQuadrant[q].pts;

function readFilter(): ListFilter {
  try {
    const f = localStorage.getItem(FILTER_KEY);
    return f === 'personal' || f === 'all' ? f : 'work';
  } catch {
    return 'work';
  }
}

export function TasksScreen() {
  const v = useVocab();
  const tasks = useTasks();
  const steps = useAllSteps();
  const notes = useNotes();
  const today = useTodayKey();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<ListFilter>(readFilter);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showParked, setShowParked] = useState(false);
  const dumpOpen = params.get('capture') === '1';

  const visible = tasks.filter((t) => filter === 'all' || t.list === filter);
  const open = visible.filter((t) => t.status === 'open');
  const parked = visible.filter((t) => t.status === 'parked');
  const stepInfo = useMemo(() => {
    const map = new Map<string, { done: number; total: number }>();
    for (const st of steps) {
      const m = map.get(st.task_id) ?? { done: 0, total: 0 };
      m.total += 1;
      if (st.done) m.done += 1;
      map.set(st.task_id, m);
    }
    return map;
  }, [steps]);

  const setF = (f: ListFilter) => {
    setFilter(f);
    try {
      localStorage.setItem(FILTER_KEY, f);
    } catch {
      /* ignore */
    }
  };

  const meta = (t: Task) => {
    const st = stepInfo.get(t.id);
    return [dueLabel(t.due_date, today), estimateLabel(t.estimate_min), st && st.total ? `step ${Math.min(st.done + 1, st.total)} of ${st.total}` : '']
      .filter(Boolean)
      .join(' · ');
  };

  return (
    <>
      <ScreenHeader eyebrow={`${open.length} open`} title={v.titles.tasks} />
      <div className={s.filter}>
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
      <div className={s.axis} aria-hidden>
        <span>← Not urgent</span>
        <span>Urgent →</span>
      </div>
      <div className={s.board}>
        {BOX_DISPLAY_ORDER.map((q) => {
          const inBox = sortBoxTasks(open.filter((t) => t.quadrant === q));
          const cap = filter === 'all' ? '' : ` · max ${RULES.tasks.capPerBox}`;
          return (
            <section key={q} className={`${s.quad} ${s[`q${q}`]}`} aria-label={v.boxes[q - 1]}>
              <h2 className={s.quadName}>{v.boxes[q - 1]}</h2>
              <p className={s.quadHint}>{HINTS[q - 1]}</p>
              <ul className={s.quadList}>
                {inBox.map((t) => (
                  <li key={t.id}>
                    <button type="button" className={s.taskBtn} onClick={() => setOpenId(t.id)}>
                      <span className={s.taskTitle}>{t.title}</span>
                      <span className={s.taskMeta}>{meta(t)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className={s.quadFoot}>
                {inBox.length} open{cap} · +{BOX_REWARD(q)} each
              </p>
            </section>
          );
        })}
      </div>

      {parked.length > 0 && (
        <div className={s.parked}>
          <button type="button" className={`${ui.btn} ${ui.ghost}`} onClick={() => setShowParked(!showParked)} aria-expanded={showParked}>
            {v.parked} · {parked.length}
          </button>
          {showParked && (
            <ul className={s.quadList}>
              {parked.map((t) => (
                <li key={t.id}>
                  <button type="button" className={s.taskBtn} onClick={() => setOpenId(t.id)}>
                    <span className={s.taskTitle}>{t.title}</span>
                    <span className={s.taskMeta}>{v.boxes[t.quadrant - 1]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Brain dump bar and + share one row pinned above the nav, so the + never covers the bar. */}
      <div className={s.actionRow}>
        <button type="button" className={s.dumpBar} onClick={() => setParams({ capture: '1' })}>
          <span>
            {v.brainDump} · {notes.length} unsorted {notes.length === 1 ? 'note' : 'notes'}
          </span>
          <span className={s.dumpSort}>{notes.length ? 'Sort' : 'Add'}</span>
        </button>
        <Link to={`/tasks/new${filter === 'personal' ? '?list=personal' : ''}`} className={s.fab} aria-label={v.newTask}>
          <Plus size={28} strokeWidth={2} aria-hidden />
        </Link>
      </div>

      <TaskSheet taskId={openId} onClose={() => setOpenId(null)} />
      <BrainDumpSheet open={dumpOpen} onClose={() => (params.get('capture') ? navigate('/tasks', { replace: true }) : undefined)} />
    </>
  );
}
