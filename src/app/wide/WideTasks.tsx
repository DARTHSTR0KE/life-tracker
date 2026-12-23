import { useEffect, useMemo, useRef, useState, type PointerEvent as Drag } from 'react';
import { cx, Heading, IconBtn, Plus, Tick } from '../../components/kit';
import { Sheet } from '../../components/Sheet';
import ui from '../../components/ui.module.css';
import type { BrainDumpNote, Task } from '../../data/db';
import { useActiveFocus, useNotes } from '../../data/hooks';
import { NOTHING } from '../../data/outcome';
import { deleteNote, restoreNote, type BoxPlace } from '../../data/tasksRepo';
import { RULES } from '../../rules/config';
import { byAdded } from '../../rules/order';
import { QUICK_MIN } from '../../rules/quickAdd';
import { lengthLabel, minutesLeft } from '../../rules/route';
import { orderedSteps } from '../../rules/steps';
import { useVocab } from '../../theme/themeStore';
import { useCommand } from '../CommandBox';
import { useFeedback } from '../feedback';
import { FromBefore } from '../FromBefore';
import { lastList } from '../NewTaskSheet';
import { noted } from '../SortCard';
import type { TasksProps } from '../TasksScreen';
import { taskNote } from '../TaskRow';
import { useDay } from '../useDay';
import { useTaskActions } from '../useTaskActions';
import { FILTER_WORD, NEXT_FILTER } from '../useTaskLists';
import { useWorld } from '../useWorld';
import { WorldScene } from '../WorldScene';
import { typing } from './keys';
import css from './wideTasks.module.css';

type Col = 'sort' | 'today' | 'week' | 'someday';
interface Card {
  id: string;
  title: string;
  note: string;
  task?: Task;
  jotted?: BrainDumpNote;
}
const COLS: readonly { id: Col; title: string; empty: string }[] = [
  { id: 'sort', title: 'To sort', empty: 'All sorted. Anything you jot down lands here.' },
  { id: 'today', title: 'Today', empty: 'A clear list. One small thing is enough to start.' },
  { id: 'week', title: 'This week', empty: 'Things that matter but can wait a few days.' },
  { id: 'someday', title: 'Someday', empty: 'Ideas for later.' },
];
const KEYS: readonly (readonly [string, string])[] = [
  ['N', 'New'],
  ['T', 'Today'],
  ['W', 'This week'],
  ['S', 'Someday'],
  ['Space', 'Done'],
  ['F', 'Focus'],
];
const MORE_KEYS: readonly (readonly [string, string])[] = [...KEYS, ['Enter', 'Open'], ['Arrows', 'Move around'], ['Ctrl K', 'Add or find anything'], ['?', 'This list']];
const BY_KEY: Record<string, Col> = { t: 'today', w: 'week', s: 'someday' };
/** The mouse has to move this far before a press is a drag. */
const DRAG_PX = 6;

/** The four boxes as four columns: drag between them, or use the keys. */
export function WideTasks({ lists: l, filter, setFilter, onOpen, capture }: TasksProps) {
  const v = useVocab();
  const act = useTaskActions();
  const report = useFeedback((s) => s.report);
  const command = useCommand((s) => s.show);
  const d = useDay();
  const world = useWorld();
  const focus = useActiveFocus();
  const notes = useNotes();
  const [picked, setPicked] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; over: Col | null } | null>(null);
  const press = useRef<{ id: string; from: Col; x: number; y: number } | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    if (capture) command();
  }, [capture, command]);

  const nowId = d.route.now?.id;
  const cards = useMemo((): Record<Col, Card[]> => {
    const card = (t: Task): Card => {
      const own = orderedSteps(l.steps, t.id);
      const fresh = own.length > 0 && !own.some((s) => s.done);
      const base = taskNote(t, l.steps, l.day);
      const time = lengthLabel(minutesLeft(t, l.steps));
      const note = fresh ? [base.split(', ').slice(0, -1).join(', '), [time, `in ${own.length} ${own.length === 1 ? 'step' : 'steps'}`].filter(Boolean).join(', ')].filter(Boolean).join(', ') : base;
      return { id: t.id, title: t.title, note: t.status === 'done' ? '' : t.id === nowId ? ['Now', note.replace(/^\d\d:\d\d(, )?/, '').replace(/^Step/, 'step')].filter(Boolean).join(', ') : note, task: t };
    };
    const open = [...l.matters, ...l.quick];
    return {
      sort: [...notes].sort((a, b) => byAdded({ ...a, title: a.text }, { ...b, title: b.text })).map((n) => ({ id: n.id, title: n.text, note: noted(n.created_at, l.day), jotted: n })),
      today: [...open.filter((t) => t.id === nowId), ...open.filter((t) => t.id !== nowId), ...l.done.matters, ...l.done.quick].map(card),
      week: l.week.map(card),
      someday: [...l.someday, ...l.parked].map(card),
    };
  }, [l, notes, nowId]);
  const colOf = (id: string | null): Col | undefined => (id ? COLS.find((c) => cards[c.id].some((x) => x.id === id))?.id : undefined);
  const find = (id: string | null) => {
    const c = colOf(id);
    return c ? cards[c].find((x) => x.id === id) : undefined;
  };

  const move = async (card: Card, to: Col) => {
    if (to === 'sort' || to === colOf(card.id) || card.task?.status === 'done') return;
    const quick = (card.task?.estimate_min ?? Infinity) <= QUICK_MIN || card.task?.quadrant === 3;
    const place: BoxPlace = to === 'today' ? (quick ? 'quick' : 'matters') : to;
    if (card.jotted) await act.sort(card.jotted, place, lastList());
    else await act.place(card.id, place);
  };
  const finish = async (card: Card) => {
    if (card.task) return card.task.status === 'open' ? act.done(card.task) : undefined;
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
    setDrag({ id: p.id, x, y, over: over && over !== 'sort' && over !== p.from ? over : null });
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

  const note = (c: Col) => (c === 'today' ? lengthLabel(l.minutes([...l.matters, ...l.quick])) : c === 'week' ? lengthLabel(l.minutes(l.week)) : cards[c].length || '');
  return (
    <div className={css.page}>
      <header className={css.head}>
        <Heading as="h1" className={css.title}>
          Tasks
        </Heading>
        <button type="button" className={cx(css.filter, filter !== 'all' && css.filterOn)} onClick={() => setFilter(NEXT_FILTER[filter])} aria-label={`Showing: ${FILTER_WORD[filter]}. Click for ${FILTER_WORD[NEXT_FILTER[filter]]}`}>
          {FILTER_WORD[filter]}
        </button>
      </header>
      <div className={css.cols} onPointerMove={onMove} onPointerUp={onDrop} onPointerCancel={onDrop}>
        {COLS.map((c) => (
          <section key={c.id} data-col={c.id} className={cx(css.col, drag?.over === c.id && css.over)} aria-label={c.title}>
            <div className={css.colHead}>
              <Heading>{c.title}</Heading>
              <span className={ui.muted}>{note(c.id)}</span>
            </div>
            <ul className={css.cards}>
              {cards[c.id].map((x) => {
                const done = x.task?.status === 'done';
                const parked = x.task?.status === 'parked';
                return (
                  <li
                    key={x.id}
                    data-card={x.id}
                    className={cx(ui.small, css.card, x.id === nowId && css.now, x.id === picked && css.picked, done && css.done, drag?.id === x.id && css.dragging)}
                    style={drag?.id === x.id ? { transform: `translate(${drag.x}px, ${drag.y}px)` } : undefined}
                    onPointerDown={(e) => {
                      if (e.pointerType === 'touch' || e.button !== 0 || done) return;
                      press.current = { id: x.id, from: c.id, x: e.clientX, y: e.clientY };
                    }}
                    onClick={() => !dragged.current && setPicked(x.id)}
                  >
                    {parked ? <span className={css.noTick} /> : <Tick size={24} done={done} disabled={done} label={x.title} onChange={() => void finish(x)} />}
                    <button type="button" className={css.open} disabled={!x.task} onClick={() => !dragged.current && x.task && onOpen(x.id)} aria-label={x.task ? `Open ${x.title}` : x.title}>
                      <span className={css.name}>{x.title}</span>
                      {(x.note || parked) && <span className={css.note}>{parked ? v.parked : x.note}</span>}
                    </button>
                    {x.task ? (
                      <Plus n={RULES.tasks.byQuadrant[x.task.quadrant].pts} />
                    ) : (
                      <IconBtn
                        icon="close"
                        size={16}
                        label={`Delete ${x.title}`}
                        className={css.del}
                        onClick={async () => {
                          await deleteNote(x.id);
                          report(NOTHING, { undo: () => restoreNote(x.id) });
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
            {cards[c.id].length === 0 && <p className={css.empty}>{c.empty}</p>}
            {c.id === 'today' && <FromBefore tasks={l.before} steps={l.steps} today={l.day} onOpen={onOpen} className={css.before} />}
            {c.id === 'someday' && (
              <div className={cx(ui.small, css.peek)}>
                <WorldScene world={world} activity={world.activity === 'walk' ? 'visit' : world.activity} at={0.31} h={180} />
              </div>
            )}
          </section>
        ))}
        <div className={css.keys} aria-label="Keys">
          {KEYS.map(([k, word]) => (
            <span key={k}>
              <kbd>{k}</kbd>
              {word}
            </span>
          ))}
          <button type="button" onClick={() => setHelp(true)} aria-label="All keys">
            <kbd>?</kbd>
          </button>
        </div>
      </div>
      <Sheet open={help} title="Keys" onClose={() => setHelp(false)}>
        <ul className={css.help}>
          {MORE_KEYS.map(([k, word]) => (
            <li key={k}>
              <span>{word}</span>
              <kbd>{k}</kbd>
            </li>
          ))}
        </ul>
        <p className={ui.faint}>Pick a task with the arrows or a click first. You can also drag it.</p>
      </Sheet>
    </div>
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
