import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { cx, Heading, IconBtn } from '../components/kit';
import { Segmented } from '../components/Segmented';
import ui from '../components/ui.module.css';
import { useNotes } from '../data/hooks';
import type { Quadrant } from '../rules/config';
import { lengthLabel, type TaskView } from '../rules/route';
import type { TaskList } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import { useWide } from '../theme/useWide';
import { NewTaskSheet } from './NewTaskSheet';
import { QuickAddBar } from './QuickAdd';
import { SortCard } from './SortCard';
import { TaskGroup } from './TaskRow';
import { TaskSheet } from './TaskSheet';
import { loadFilter, saveFilter, useTaskLists, type ListFilter } from './useTaskLists';
import { WideTasks } from './wide/WideTasks';
import css from './tasks.module.css';

const NEXT: Record<ListFilter, ListFilter> = { all: 'work', work: 'personal', personal: 'all' };
const FILTER_WORD: Record<ListFilter, string> = { all: 'All', work: 'Work', personal: 'Personal' };
const viewOf = (q: Quadrant): TaskView => (q === 2 ? 'week' : q === 4 ? 'someday' : 'today');

/** Tasks by when they are for: today, this week, someday. */
export function TasksScreen() {
  const wide = useWide();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [view, setView] = useState<TaskView>('today');
  const [filter, setF] = useState<ListFilter>(loadFilter);
  const [openId, setOpenId] = useState<string | null>(params.get('task'));
  const [focusSteps, setFocusSteps] = useState(params.get('steps') === '1');
  const [searching, setSearching] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);

  // A link to one task (widgets, panel, notifications) opens it, also when the tab is already here.
  const linked = params.get('task');
  useEffect(() => {
    if (!linked) return;
    setOpenId(linked);
    setFocusSteps(params.get('steps') === '1');
    setParams({}, { replace: true });
  }, [linked, params, setParams]);

  const lists = useTaskLists(filter);
  const setFilter = (f: ListFilter) => {
    setF(f);
    saveFilter(f);
  };
  const isNew = pathname === '/tasks/new' || draft !== null;
  const sheets = (
    <>
      <TaskSheet
        taskId={openId}
        focusSteps={focusSteps}
        onClose={() => {
          setOpenId(null);
          setFocusSteps(false);
        }}
      />
      {isNew && (
        <NewTaskSheet
          startTitle={draft ?? undefined}
          noteId={params.get('note')}
          startList={(params.get('list') as TaskList | null) ?? (filter === 'all' ? undefined : filter)}
          onClose={(box) => {
            setDraft(null);
            if (box) setView(viewOf(box));
            if (pathname === '/tasks/new') navigate('/tasks', { replace: true });
          }}
        />
      )}
    </>
  );
  const props = { lists, filter, setFilter, view, setView, onOpen: setOpenId, onMore: setDraft, capture: params.get('capture') === '1' };
  if (wide)
    return (
      <>
        <WideTasks {...props} />
        {sheets}
      </>
    );
  return (
    <>
      <header className={css.head}>
        <Heading as="h1" size="screen">
          Tasks
        </Heading>
        <button type="button" className={cx(css.filter, filter !== 'all' && css.filterOn)} onClick={() => setFilter(NEXT[filter])} aria-label={`Showing: ${FILTER_WORD[filter]}. Tap for ${FILTER_WORD[NEXT[filter]]}`}>
          {FILTER_WORD[filter]}
        </button>
        <IconBtn icon={searching ? 'close' : 'search'} label={searching ? 'Close search' : 'Find a task or note'} onClick={() => setSearching(!searching)} />
      </header>
      <div className={css.page}>{searching ? <Search lists={lists} onOpen={setOpenId} /> : <Lists {...props} />}</div>
      {!searching && <QuickAddBar tab={view} focus={props.capture} onMore={setDraft} />}
      {sheets}
    </>
  );
}

export type TasksProps = {
  lists: ReturnType<typeof useTaskLists>;
  filter: ListFilter;
  setFilter: (f: ListFilter) => void;
  view: TaskView;
  setView: (v: TaskView) => void;
  onOpen: (id: string) => void;
  onMore: (title: string) => void;
  capture: boolean;
};

function Lists({ lists: l, view, setView, onOpen }: TasksProps) {
  const v = useVocab();
  const row = { steps: l.steps, today: l.day, onOpen };
  const nothing = !l.matters.length && !l.quick.length && !l.done.matters.length && !l.done.quick.length;
  return (
    <>
      <Segmented<TaskView>
        label="When"
        value={view}
        onChange={setView}
        options={[
          { value: 'today', label: 'Today' },
          { value: 'week', label: 'This week' },
          { value: 'someday', label: 'Someday' },
        ]}
      />
      {view === 'today' && <SortBox />}
      {view === 'today' && (
        <>
          <TaskGroup title={v.boxes[0]} note={lengthLabel(l.minutes(l.matters))} tasks={[...l.matters, ...l.done.matters]} {...row} empty={nothing ? 'A clear list. One small thing is enough to start.' : undefined} />
          <TaskGroup title={v.boxes[2]} note={lengthLabel(l.minutes(l.quick))} tasks={[...l.quick, ...l.done.quick]} {...row} />
        </>
      )}
      {view === 'week' && <TaskGroup title={v.boxes[1]} note={lengthLabel(l.minutes(l.week))} tasks={l.week} {...row} empty="Nothing for this week yet. Things that matter but can wait a few days go here." />}
      {view === 'someday' && (
        <>
          <TaskGroup title={v.boxes[3]} tasks={l.someday} {...row} empty={l.parked.length ? undefined : 'Nothing waiting. Ideas for later go here.'} />
          <TaskGroup title={v.parked} tasks={l.parked} {...row} />
        </>
      )}
    </>
  );
}

function SortBox() {
  const notes = useNotes();
  if (!notes.length) return null;
  return (
    <section className={cx(ui.card, ui.main, css.sort)} aria-label="To sort">
      <SortCard title />
    </section>
  );
}

function Search({ lists, onOpen }: { lists: TasksProps['lists']; onOpen: (id: string) => void }) {
  const [q, setQ] = useState('');
  const notes = useNotes();
  const words = q.trim().toLowerCase();
  const hit = (s: string | null | undefined) => !!s && s.toLowerCase().includes(words);
  const inSteps = (id: string) => lists.steps.some((s) => s.task_id === id && hit(s.title));
  const found = words ? lists.all.filter((t) => hit(t.title) || inSteps(t.id)).sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done')).slice(0, 40) : [];
  const foundNotes = words ? notes.filter((n) => hit(n.text)) : [];
  return (
    <>
      <input className={ui.input} type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a task or note" aria-label="Find a task or note" />
      <TaskGroup tasks={found} steps={lists.steps} today={lists.day} onOpen={onOpen} empty={words && !foundNotes.length ? 'Nothing found. Try one word of it.' : undefined} />
      {foundNotes.length > 0 && (
        <section className={css.group}>
          <Heading>Notes</Heading>
          <ul className={css.rows}>
            {foundNotes.map((n) => (
              <li key={n.id} className={css.row}>
                <Icon name="note" size={20} />
                <span className={cx(ui.grow, css.title)}>{n.text}</span>
              </li>
            ))}
          </ul>
          <p className={ui.faint}>Sort them on the Today tab.</p>
        </section>
      )}
    </>
  );
}
