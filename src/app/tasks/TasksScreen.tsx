// [37] Tasks by when they are for: today, this week, someday.
import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/kit';
import { ListPage } from '../../components/Page';
import { Resting } from '../../components/Resting';
import { GoRow } from '../../components/rows';
import ui from '../../components/ui.module.css';
import { useNotes } from '../../data/hooks';
import { lengthLabel, type TaskView } from '../../rules/route';
import { count } from '../../rules/words';
import { useWide } from '../../theme/useWide';
import { FromBefore } from '../FromBefore';
import { FILTER_WORD, loadFilter, saveFilter, useTaskLists, type ListFilter } from '../useTaskLists';
import { WideTasks } from '../wide/WideTasks';
import { CameToSomeday } from './CameToSomeday';
import { TaskRow, taskNote } from './TaskRow';
import { useDay } from '../useDay';
import { ListRow } from '../day/ListRow';
import { usePlanner, useTakeUp } from '../day/usePlanner';
import { useTaskActions } from '../useTaskActions';
import { placed, soonestOf, type PlanTask } from '../../rules/planner';
import { useOpenTask } from './useOneTask';
import css from './tasks.module.css';

const VIEWS: readonly { id: TaskView; title: string; empty: string }[] = [
  { id: 'today', title: 'Today', empty: 'One small thing is enough to start.' },
  { id: 'week', title: 'This week', empty: 'Things that matter but can wait a few days go here.' },
  { id: 'someday', title: 'Someday', empty: 'Ideas for later go here.' },
];
const FILTERS = ['all', 'work', 'personal'] as const satisfies readonly ListFilter[];

export interface TasksProps {
  lists: ReturnType<typeof useTaskLists>;
  filter: ListFilter;
  setFilter: (f: ListFilter) => void;
}

export function TasksScreen() {
  const wide = useWide();
  const [params, setParams] = useSearchParams();
  const [filter, setF] = useState<ListFilter>(loadFilter);
  const [searching, setSearching] = useState(false);
  const lists = useTaskLists(filter);
  const setFilter = (f: ListFilter) => {
    setF(f);
    saveFilter(f);
  };
  // Old links: one task (widgets, the pop-up, notifications), or a field to type in.
  const linked = params.get('task');
  if (linked) return <Navigate to={`/tasks/${linked}${params.get('steps') === '1' ? '?steps=1' : ''}`} replace />;
  if (params.get('capture') === '1') return <Navigate to="/tasks/new" replace />;
  if (wide) return <WideTasks lists={lists} filter={filter} setFilter={setFilter} />;

  const view = VIEWS.find((x) => x.id === params.get('tab')) ?? VIEWS[0];
  const n = { today: lists.matters.length + lists.quick.length, week: lists.week.length, someday: lists.someday.length };
  const long = view.id === 'someday' ? null : lengthLabel(lists.minutes(view.id === 'today' ? [...lists.matters, ...lists.quick] : lists.week));
  const words = { today: n.today ? `${n.today} left today` : 'Nothing left today', week: `${n.week} this week`, someday: `${n.someday} for someday` }[view.id];
  return (
    <ListPage title="Tasks" sub={[words, long].filter(Boolean).join(', ')} points picture="plan">
      {!searching && (
        <div className={cx(ui.glass, css.views)} role="radiogroup" aria-label="When">
          {VIEWS.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={x === view} className={cx(ui.btn, x === view && ui.primary)} onClick={() => setParams(x.id === 'today' ? {} : { tab: x.id }, { replace: true })}>
              {x.title}
            </button>
          ))}
        </div>
      )}
      {searching ? <Search lists={lists} /> : <List lists={lists} view={view} />}
      {!searching && view.id === 'today' && <Before lists={lists} />}
      {!searching && <ToSort />}
      <div className={cx(ui.glass, css.foot)}>
        <div role="radiogroup" aria-label="Which tasks">
          {FILTERS.map((f) => (
            <button key={f} type="button" role="radio" aria-checked={f === filter} onClick={() => setFilter(f)}>
              {FILTER_WORD[f]}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setSearching(!searching)} aria-label={searching ? 'Close search' : 'Find a task or note'}>
          <Icon name={searching ? 'close' : 'search'} size={22} />
        </button>
      </div>
    </ListPage>
  );
}

function List({ lists: l, view }: { lists: TasksProps['lists']; view: (typeof VIEWS)[number] }) {
  const open = useOpenTask();
  const d = useDay();
  const { plan, change } = usePlanner(d);
  const takeUp = useTakeUp(d);
  const act = useTaskActions();
  const [row, setRow] = useState<string | null>(null);
  const tasks = view.id === 'today' ? [...l.matters, ...l.quick, ...l.done.matters, ...l.done.quick] : view.id === 'week' ? l.week : [...l.someday, ...l.parked];
  return (
    <section className={cx(ui.glass, css.list)} aria-label={view.title}>
      {view.id === 'someday' && <CameToSomeday />}
      {tasks.length ? (
        <ul>
          {tasks.map((t) => {
            // The same row as next to his day; what is done, put away or on right now only opens.
            const p = t.status === 'open' ? plan.tasks.find((x) => x.id === t.id) : undefined;
            if (!p) return <TaskRow key={t.id} t={t} steps={l.steps} today={l.day} onOpen={() => open(t.id)} />;
            const set = (part: Partial<PlanTask>) => change(plan.tasks.map((x) => (x.id === t.id ? { ...x, ...part } : x)), '');
            const put = (at: number, len?: number) => {
              const next = placed(plan, t.id, at, len);
              if (next) change(next.tasks, next.say);
              return !!next;
            };
            return (
              <li key={t.id}>
                <ListRow t={{ ...p, small: p.at === null ? taskNote({ ...t, estimate_min: null }, l.steps, l.day) : undefined }} star={t.quadrant === 1} wide={false} open={row === t.id} now={soonestOf(plan)} to={plan.to} onTap={() => setRow(row === t.id ? null : t.id)}
                  onLen={(len) => (p.at === null ? set({ len }) : void put(p.at, len))} onTime={put} onName={(title) => set({ title })} onStart={() => void takeUp(t.id)} onDone={() => void act.done(t)} onOpen={() => open(t.id)} />
              </li>
            );
          })}
        </ul>
      ) : (
        <Resting>{view.empty}</Resting>
      )}
    </section>
  );
}

function Before({ lists: l }: { lists: TasksProps['lists'] }) {
  const open = useOpenTask();
  if (!l.before.length) return null;
  return (
    <div className={cx(ui.glass, css.list)}>
      <FromBefore tasks={l.before} steps={l.steps} today={l.day} onOpen={open} />
    </div>
  );
}

export function ToSort() {
  const notes = useNotes();
  if (!notes.length) return null;
  return (
    <div className={cx(ui.glass, css.sort)}>
      <GoRow icon="note" title={`${count(notes.length, 'quick note')} to sort`} to="/tasks/sort" />
    </div>
  );
}

function Search({ lists }: { lists: TasksProps['lists'] }) {
  const [q, setQ] = useState('');
  const notes = useNotes();
  const open = useOpenTask();
  const navigate = useNavigate();
  const words = q.trim().toLowerCase();
  const hit = (s: string | null | undefined) => !!s && s.toLowerCase().includes(words);
  const inSteps = (id: string) => lists.steps.some((s) => s.task_id === id && hit(s.title));
  const found = words ? lists.all.filter((t) => hit(t.title) || inSteps(t.id)).sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done')).slice(0, 40) : [];
  const foundNotes = words ? notes.filter((n) => hit(n.text)) : [];
  return (
    <section className={cx(ui.glass, css.list, css.search)} aria-label="Find">
      <input className={ui.input} type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a task or note" aria-label="Find a task or note" />
      <ul>
        {found.map((t) => (
          <TaskRow key={t.id} t={t} steps={lists.steps} today={lists.day} onOpen={() => open(t.id)} />
        ))}
        {foundNotes.map((n) => (
          <li key={n.id}>
            <GoRow icon="note" title={n.text} small="A note to sort" onClick={() => navigate('/tasks/sort')} />
          </li>
        ))}
      </ul>
      {words && !found.length && !foundNotes.length && <p className={css.empty}>Nothing found. Try one word of it.</p>}
    </section>
  );
}
