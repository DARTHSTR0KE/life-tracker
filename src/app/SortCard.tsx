import { useEffect, useRef, useState } from 'react';
import { Btn, cx, Heading, IconBtn } from '../components/kit';
import ui from '../components/ui.module.css';
import type { BrainDumpNote as Note } from '../data/db';
import { useNotes, useTodayKey } from '../data/hooks';
import { deleteNote, restoreNote } from '../data/tasksRepo';
import { NOTHING } from '../data/outcome';
import { addDays, dayKey, istClock } from '../rules/day';
import type { TaskList } from '../rules/tasks';
import { useFeedback } from './feedback';
import { lastList, rememberList } from './tasks/lastList';
import { useTaskActions } from './useTaskActions';
import css from './sortCard.module.css';

const SWIPE = 90;

const oldestFirst = (a: Note, b: Note) => a.created_at.localeCompare(b.created_at);

/** "Noted today", "Noted last night". */
export function noted(at: string, today: string): string {
  const day = dayKey(at);
  if (day === today) return 'Noted today';
  if (day !== addDays(today, -1)) return 'Noted earlier';
  return istClock(new Date(at)).hour >= 18 ? 'Noted last night' : 'Noted yesterday';
}

/** Notes to sort, one at a time: right for today, left for someday, up for this week. */
export function SortCard({ onEmpty, title, asked }: { onEmpty?: () => void; title?: boolean; /** "When will you pick it up?" comes later (Plan the day). */ asked?: boolean }) {
  const notes = [...useNotes()].sort(oldestFirst);
  const today = useTodayKey();
  const act = useTaskActions();
  const report = useFeedback((s) => s.report);
  const [list, setList] = useState<TaskList>(lastList);
  const [asking, setAsking] = useState(false);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const [total, setTotal] = useState(notes.length);
  useEffect(() => setTotal((t) => Math.max(t, notes.length)), [notes.length]);
  const note = notes[0];
  const empty = !note;
  useEffect(() => {
    if (empty && total > 0) onEmpty?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empty]);
  if (!note) return null;

  const put = async (place: 'matters' | 'quick' | 'week' | 'someday') => {
    setAsking(false);
    rememberList(list);
    await act.sort(note, place, list, asked);
  };
  const drop = () => {
    const d = drag;
    from.current = null;
    setDrag(null);
    if (!d) return;
    if (d.x > SWIPE) setAsking(true);
    else if (d.x < -SWIPE) void put('someday');
    else if (d.y < -SWIPE) void put('week');
  };
  return (
    <div>
      {title && (
        <div className={ui.between}>
          <div>
            <Heading className={css.title}>{notes.length} to sort</Heading>
            <p className={ui.faint}>Swipe right for today, left for someday</p>
          </div>
          {total > 1 && (
            <span className={ui.faint}>
              {total - notes.length + 1} of {total}
            </span>
          )}
        </div>
      )}
      <div
        className={cx(ui.small, css.note)}
        style={drag ? { transform: `translate(${drag.x}px, ${Math.min(0, drag.y)}px) rotate(${drag.x / 24}deg)`, transition: 'none' } : undefined}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          from.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => from.current && setDrag({ x: e.clientX - from.current.x, y: e.clientY - from.current.y })}
        onPointerUp={drop}
        onPointerCancel={drop}
      >
        <span className={ui.grow}>
          <span className={css.text}>{note.text}</span>
          <span className={ui.faint}>{noted(note.created_at, today)}</span>
        </span>
        <IconBtn
          icon="close"
          size={18}
          label="Delete this note"
          onClick={async () => {
            await deleteNote(note.id);
            report(NOTHING, { undo: () => restoreNote(note.id) });
          }}
        />
      </div>
      {asking ? (
        <div className={css.row}>
          <Btn size="mid" onClick={() => void put('matters')}>
            It matters
          </Btn>
          <Btn size="mid" ghost onClick={() => void put('quick')}>
            It’s quick
          </Btn>
        </div>
      ) : (
        <div className={css.row}>
          <Btn size="mid" ghost onClick={() => void put('someday')}>
            Someday
          </Btn>
          <Btn size="mid" ghost onClick={() => void put('week')}>
            This week
          </Btn>
          <Btn size="mid" ghost onClick={() => setAsking(true)}>
            Today
          </Btn>
        </div>
      )}
      <div className={css.lists} role="radiogroup" aria-label="Work or personal">
        {(['work', 'personal'] as const).map((x) => (
          <button key={x} type="button" role="radio" aria-checked={list === x} className={cx(css.list, list === x && css.listOn)} onClick={() => setList(x)}>
            {x === 'work' ? 'Work' : 'Personal'}
          </button>
        ))}
      </div>
    </div>
  );
}
