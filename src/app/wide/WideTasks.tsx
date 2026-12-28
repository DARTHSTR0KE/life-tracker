import { useEffect, useMemo, useRef, useState, type PointerEvent as Drag } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { cx, Heading, Tick } from '../../components/kit';
import { ListPage } from '../../components/Page';
import { Resting } from '../../components/Resting';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import type { BrainDumpNote, Task } from '../../data/db';
import { useActiveFocus, useNotes } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { deleteNote, restoreNote, type BoxPlace } from '../../data/tasksRepo';
import { byAdded } from '../../rules/order';
import { lengthLabel } from '../../rules/route';
import { useCommand } from '../CommandBox';
import { useFeedback } from '../feedback';
import { FromBefore } from '../FromBefore';
import { CameToSomeday } from '../tasks/CameToSomeday';
import { lastList } from '../tasks/lastList';
import { noted } from '../tasks/SortScreen';
import { Matters, taskNote } from '../tasks/TaskRow';
import type { TasksProps } from '../tasks/TasksScreen';
import { useOpenTask } from '../tasks/useOneTask';
import { useDay } from '../useDay';
import { useTaskActions } from '../useTaskActions';
import { FILTER_WORD, NEXT_FILTER } from '../useTaskLists';
import { typing } from './keys';
import css from './wideTasks.module.css';

type Col = 'today' | 'week' | 'someday';
interface Card {
  id: string;
  title: string;
  note: string;
  task?: Task;
  jotted?: BrainDumpNote;
}
const COLS: readonly { id: Col; title: string; empty: string }[] = [
  { id: 'today', title: 'Today', empty: 'A clear list. One small thing is enough to start.' },
  { id: 'week', title: 'This week', empty: 'Things that matter but can wait a few days.' },
  { id: 'someday', title: 'Someday', empty: 'Ideas for later, and what you jot down.' },
];
const KEYS: readonly (readonly [string, string])[] = [
  ['N', 'New'],
  ['T', 'Today'],
  ['W', 'This week'],
  ['S', 'Someday'],
  ['Space', 'Done'],
  ['F', 'Start the clock'],
  ['Enter', 'Open'],
  ['Arrows', 'Move around'],
  ['Ctrl K', 'Add or find anything'],
  ['?', 'This list'],
];
const BY_KEY: Record<string, Col> = { t: 'today', w: 'week', s: 'someday' };
/** The mouse has to move this far before a press is a drag. */
const DRAG_PX = 6;

/** [80] Three cards on the floor: drag between them, or use the keys. Notes to sort wait under Someday. */
export function WideTasks({ lists: l, filter, setFilter }: TasksProps) {
  const navigate = useNavigate();
  const onOpen = useOpenTask();
  const act = useTaskActions();
  const report = useFeedback((s) => s.report);
  const command = useCommand((s) => s.show);
  const d = useDay();
  const focus = useActiveFocus();
  const notes = useNotes();
  const [picked, setPicked] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; over: Col | null } | null>(null);
  const press = useRef<{ id: string; from: Col; x: number; y: number } | null>(null);
  const dragged = useRef(false);

  const nowId = d.route.now?.id;
  const cards = useMemo((): Record<Col, Card[]> => {
    const card = (t: Task): Card => ({ id: t.id, title: t.title, note: t.status === 'done' ? '' : t.id === nowId ? 'now' : taskNote(t, l.steps, l.day), task: t });
    const open = [...l.matters, ...l.quick];
    return {
      today: [...open.filter((t) => t.id === nowId), ...open.filter((t) => t.id !== nowId), ...l.done.matters, ...l.done.quick].map(card),
      week: l.week.map(card),
      someday: [
        ...[...notes].sort((a, b) => byAdded({ ...a, title: a.text }, { ...b, title: b.text })).map((n) => ({ id: n.id, title: n.text, note: noted(n.created_at, l.day), jotted: n })),
        ...[...l.someday, ...l.parked].map(card),
      ],
    };
  }, [l, notes, nowId]);
  const colOf = (id: string | null): Col | undefined => (id ? COLS.find((c) => cards[c.id].some((x) => x.id === id))?.id : undefined);
  const find = (id: string | null) => {
    const c = colOf(id);
    return c ? cards[c].find((x) => x.id === id) : undefined;
  };

  const move = async (card: Card, to: Col) => {
    if ((to === colOf(card.id) && !card.jotted) || card.task?.status === 'done') return;
    const place: BoxPlace = to === 'today' ? (card.task?.quadrant === 1 ? 'matters' : 'quick') : to;
    if (card.jotted) await act.sort(card.jotted, place, lastList());
    else await act.place(card.id, place);
  };
  const finish = async (card: Card) => {
    if (card.task) return card.task.status === 'open' ? act.done(card.task) : card.task.status === 'done' ? act.reopen(card.task) : undefined;
    await deleteNote(card.id);
    report(NOTHING, { undo: () => restoreNote(card.id) });
  };

  const keys = (e: KeyboardEvent) => {
    if (typing(e)) return;
    const k = e.key.toLowerCase();
    const card = find(picked);
    const go = (run: () => unknown) => {
      e.preventDefault();
      run();
    };
    if (k === 'n') return go(() => command());
    if (e.key === '?') return go(() => setHelp(true));
    if (k.startsWith('arrow')) return go(() => setPicked(next(cards, picked, k.slice(5) as Arrow)));
    if (!card) return;
    // A tick box or a button in focus keeps its own Space and Enter.
    const onButton = (e.target as HTMLElement).closest?.('button, a');
    if (BY_KEY[k]) go(() => void move(card, BY_KEY[k]));
    else if (k === ' ' && !onButton) go(() => void finish(card));
    else if (k === 'enter' && !onButton && card.task) go(() => onOpen(card.id));
    else if (k === 'f' && card.task?.status === 'open') go(() => (focus?.task_id === card.id ? act.open(card.id) : void act.start(card.task!)));
    else if (k === 'escape') setPicked(null);
  };
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    const on = (e: KeyboardEvent) => latest.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  useEffect(() => {
    if (picked) document.querySelector(`[data-card="${picked}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [picked]);

  // Dragging with the mouse or a pen. (The Windows app keeps the browser's own drag for files.)
  const onMove = (e: Drag) => {
    const p = press.current;
    if (!p) return;
    const [x, y] = [e.clientX - p.x, e.clientY - p.y];
    if (!drag && Math.hypot(x, y) < DRAG_PX) return;
    if (!drag) e.currentTarget.setPointerCapture?.(e.pointerId);
    const over = document.elementsFromPoint(e.clientX, e.clientY).map((el) => (el as HTMLElement).dataset?.col).find(Boolean) as Col | undefined;
    setDrag({ id: p.id, x, y, over: over && (over !== p.from || find(p.id)?.jotted) ? over : null });
  };
  const onDrop = () => {
    const card = find(press.current?.id ?? null);
    press.current = null;
    if (!drag) return;
    dragged.current = true;
    setTimeout(() => (dragged.current = false), 0);
    if (card && drag.over) void move(card, drag.over);
    setDrag(null);
  };

  const open = [...l.matters, ...l.quick];
  const heads: Record<Col, string> = { today: open.length ? `${lengthLabel(l.minutes(open)) || open.length} left` : '', week: lengthLabel(l.minutes(l.week)), someday: 'no rush' };
  return (
    <ListPage
      title="Tasks"
      picture="home"
      sub="Star up to three big things a day"
      under={
        <button type="button" className={css.filter} onClick={() => setFilter(NEXT_FILTER[filter])} aria-label={`Showing: ${FILTER_WORD[filter]}. Click for ${FILTER_WORD[NEXT_FILTER[filter]]}`}>
          {filter === 'all' ? 'Work and personal' : `Only ${FILTER_WORD[filter].toLowerCase()}`}
        </button>
      }
    >
      {COLS.map((c) => (
        <section key={c.id} data-col={c.id} className={cx(ui.glass, css.col, drag?.over === c.id && css.over)} aria-label={c.title} onPointerMove={onMove} onPointerUp={onDrop} onPointerCancel={onDrop}>
          <div className={css.head}>
            <Heading size="title">{c.title}</Heading>
            <span>{heads[c.id]}</span>
          </div>
          {c.id === 'someday' && <CameToSomeday />}
          <ul>
            {cards[c.id].map((x) => {
              const done = x.task?.status === 'done';
              const parked = x.task?.status === 'parked';
              const starred = x.task?.quadrant === 1;
              return (
                <li
                  key={x.id}
                  data-card={x.id}
                  className={cx(css.card, x.id === picked && css.picked, done && css.done, drag?.id === x.id && css.dragging)}
                  style={drag?.id === x.id ? { transform: `translate(${drag.x}px, ${drag.y}px)` } : undefined}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'touch' || e.button !== 0 || done) return;
                    press.current = { id: x.id, from: c.id, x: e.clientX, y: e.clientY };
                  }}
                  onClick={() => !dragged.current && setPicked(x.id)}
                >
                  {parked ? <span className={css.noTick} /> : <Tick done={done} label={x.title} onChange={() => void finish(x)} />}
                  <button type="button" className={css.open} onClick={() => !dragged.current && (x.task ? onOpen(x.id) : navigate('/tasks/sort'))} aria-label={x.task ? `Open ${x.title}` : `Sort ${x.title}`}>
                    <span className={ui.cut}>{x.title}</span>
                    {(x.note || parked) && <small>{parked ? 'Put away for now' : x.note}</small>}
                  </button>
                  {c.id === 'today' && !done && x.task ? (
                    <button type="button" className={cx(css.star, starred && css.starOn)} aria-pressed={starred} aria-label={`${x.title} is a big thing`} onClick={() => void act.place(x.id, starred ? 'quick' : 'matters')}>
                      <Icon name="star" size={21} filled={starred} />
                    </button>
                  ) : (
                    starred && !done && <Matters />
                  )}
                </li>
              );
            })}
          </ul>
          {cards[c.id].length === 0 && (COLS.find((x) => !cards[x.id].length) === c ? <Resting>{c.empty}</Resting> : <p className={css.empty}>{c.empty}</p>)}
          {c.id === 'today' && <FromBefore tasks={l.before} steps={l.steps} today={l.day} onOpen={onOpen} className={css.before} />}
        </section>
      ))}
      <Sheet open={help} title="Keys" onClose={() => setHelp(false)}>
        <ul className={css.help}>
          {KEYS.map(([k, word]) => (
            <li key={k}>
              <span>{word}</span>
              <kbd>{k}</kbd>
            </li>
          ))}
        </ul>
        <p className={ui.faint}>Pick a task with the arrows or a click first. You can also drag it.</p>
      </Sheet>
    </ListPage>
  );
}

type Arrow = 'up' | 'down' | 'left' | 'right';
/** The card next to this one: up and down in its column, left and right to the same height. */
export function next(cards: Record<Col, readonly { id: string }[]>, from: string | null, way: Arrow): string | null {
  const cols = COLS.map((c) => cards[c.id]);
  let c = cols.findIndex((list) => list.some((x) => x.id === from));
  if (c < 0) return (cards.today[0] ?? cols.find((x) => x.length)?.[0])?.id ?? null;
  let i = cols[c].findIndex((x) => x.id === from);
  if (way === 'up' || way === 'down') i = Math.max(0, Math.min(cols[c].length - 1, i + (way === 'up' ? -1 : 1)));
  else {
    const step = way === 'left' ? -1 : 1;
    let to = c + step;
    while (cols[to] && !cols[to].length) to += step;
    if (!cols[to]) return from;
    c = to;
    i = Math.min(i, cols[c].length - 1);
  }
  return cols[c][i].id;
}
