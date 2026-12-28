import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Icon } from './Icon';
import { RULES } from '../rules/config';
import { moveItem } from '../rules/steps';
import { useVocab } from '../theme/themeStore';
import { cx, Tick } from './kit';
import ui from './ui.module.css';
import styles from './StepsEditor.module.css';

export interface EditableStep {
  id: string;
  title: string;
  est_min: number | null;
  done?: boolean;
}

interface Props {
  steps: readonly EditableStep[];
  onAdd: (title: string) => void;
  onEdit: (id: string, patch: { title?: string; est_min?: number | null }) => void;
  onRemove: (id: string) => void;
  onReorder: (orderedIds: string[]) => void;
  /** Task detail only: tick a step (5 points through the ledger). */
  onToggle?: (id: string) => void;
}

const SWIPE_REMOVE_PX = 90;

/**
 * The small steps of a task, typed by hand. Enter adds one and stays for the next; tap a step to
 * change its words, time or place, or to remove it; swiping it left removes it too.
 */
export function StepsEditor({ steps, onAdd, onEdit, onRemove, onReorder, onToggle }: Props) {
  const v = useVocab();
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; order: string[] } | null>(null);
  const newRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());

  const byId = new Map(steps.map((s) => [s.id, s]));
  const shown = drag ? drag.order.map((id) => byId.get(id)).filter((s): s is EditableStep => !!s) : steps;

  const add = (more: unknown = true) => {
    const t = draft.trim();
    if (t) onAdd(t);
    setDraft('');
    if (more) newRef.current?.focus();
  };

  const move = (id: string, delta: number) => {
    const ids = steps.map((s) => s.id);
    const from = ids.indexOf(id);
    onReorder(moveItem(ids, from, from + delta));
  };

  // Drag the grip: rows reorder live under the finger; the order is saved on release.
  const startDrag = (id: string, e: ReactPointerEvent) => {
    e.preventDefault();
    setEditing(null);
    let order = steps.map((s) => s.id);
    setDrag({ id, order });
    const onMove = (ev: PointerEvent) => {
      const over = order.findIndex((rid) => {
        const r = rowRefs.current.get(rid)?.getBoundingClientRect();
        return r && ev.clientY >= r.top && ev.clientY <= r.bottom;
      });
      const from = order.indexOf(id);
      if (over >= 0 && over !== from) {
        order = moveItem(order, from, over);
        setDrag({ id, order });
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setDrag(null);
      if (order.join() !== steps.map((s) => s.id).join()) onReorder(order);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div className={styles.editor}>
      <ol className={styles.list} aria-label={v.stepsLabel}>
        {shown.map((st, i) => (
          <StepRow
            key={st.id}
            step={st}
            index={i}
            count={shown.length}
            dragging={drag?.id === st.id}
            editing={editing === st.id}
            rowRef={(el) => {
              if (el) rowRefs.current.set(st.id, el);
              else rowRefs.current.delete(st.id);
            }}
            onOpen={() => setEditing(editing === st.id ? null : st.id)}
            onEdit={(patch) => onEdit(st.id, patch)}
            onRemove={() => {
              setEditing(null);
              onRemove(st.id);
            }}
            onMove={(d) => move(st.id, d)}
            onGrip={(e) => startDrag(st.id, e)}
            onToggle={onToggle ? () => onToggle(st.id) : undefined}
          />
        ))}
      </ol>
      <div className={styles.newRow}>
        <button type="button" onClick={add} aria-label={v.addStep}>
          <Icon name="plus" size={22} />
        </button>
        <input
          ref={newRef}
          data-new-step
          value={draft}
          placeholder={v.addStep}
          aria-label={v.nextStepPlaceholder}
          enterKeyHint="enter"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => draft.trim() && add(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
      </div>
    </div>
  );
}

interface RowProps {
  step: EditableStep;
  index: number;
  count: number;
  dragging: boolean;
  editing: boolean;
  rowRef: (el: HTMLLIElement | null) => void;
  onOpen: () => void;
  onEdit: (patch: { title?: string; est_min?: number | null }) => void;
  onRemove: () => void;
  onMove: (delta: number) => void;
  onGrip: (e: ReactPointerEvent) => void;
  onToggle?: () => void;
}

function StepRow({ step, index, count, dragging, editing, rowRef, onOpen, onEdit, onRemove, onMove, onGrip, onToggle }: RowProps) {
  const v = useVocab();
  const [text, setText] = useState(step.title);
  const [dx, setDx] = useState(0);
  const swipe = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const moved = useRef(false);
  useEffect(() => setText(step.title), [step.title]);

  const save = () => {
    if (text.trim() !== step.title) onEdit({ title: text });
  };

  // Swipe left to remove (horizontal only; vertical scrolling still works).
  const onPointerDown = (e: ReactPointerEvent) => {
    if ((e.target as HTMLElement).closest('input,[data-grip],[role=checkbox]')) return;
    swipe.current = { x: e.clientX, y: e.clientY, active: false };
    moved.current = false;
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const s = swipe.current;
    if (!s) return;
    const ddx = e.clientX - s.x;
    if (!s.active && Math.abs(ddx) > 12 && Math.abs(ddx) > Math.abs(e.clientY - s.y)) s.active = true;
    if (s.active) {
      moved.current = true;
      setDx(Math.min(0, ddx));
    }
  };
  const onPointerUp = () => {
    if (swipe.current?.active && dx < -SWIPE_REMOVE_PX) onRemove();
    swipe.current = null;
    setDx(0);
  };

  const cls = [styles.row, step.done ? styles.done : '', dragging ? styles.dragging : ''].join(' ');
  return (
    <li ref={rowRef} className={styles.item}>
      <div
        className={cls}
        style={dx ? { transform: `translateX(${dx}px)`, opacity: Math.max(0.3, 1 + dx / 200) } : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {onToggle ? <Tick done={!!step.done} label={`${step.title}: ${step.done ? 'done' : 'not done'}`} onChange={onToggle} /> : <span className={styles.num}>{index + 1}</span>}
        <button
          type="button"
          className={styles.text}
          aria-expanded={editing}
          aria-label={`Edit ${v.stepWord} ${index + 1}: ${step.title}`}
          onClick={() => {
            if (moved.current) return;
            onOpen();
          }}
        >
          <span>{step.title}</span>
          {step.est_min && !step.done ? <small>{step.est_min} min</small> : null}
        </button>
        {(editing || dragging) && count > 1 && (
          <span data-grip className={styles.grip} onPointerDown={onGrip} role="img" aria-label={`Drag to reorder ${v.stepWord} ${index + 1}`}>
            <Icon name="grip" size={20} />
          </span>
        )}
      </div>

      {editing && (
        <div className={styles.edit}>
          <input
            className={ui.input}
            value={text}
            autoFocus
            aria-label={`${v.stepWord} ${index + 1} text`}
            onChange={(e) => setText(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                save();
                onOpen();
              }
            }}
          />
          <div className={ui.chips} role="radiogroup" aria-label="Time">
            {RULES.tasks.stepTimes.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={step.est_min === m}
                className={cx(ui.chip, styles.chip, step.est_min === m && ui.chipOn)}
                onClick={() => onEdit({ est_min: step.est_min === m ? null : m })}
              >
                {m} min
              </button>
            ))}
          </div>
          <div className={styles.editActions}>
            <button type="button" className={ui.icon} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${v.stepWord} ${index + 1} up`}>
              <Icon name="up" size={18} />
            </button>
            <button type="button" className={ui.icon} disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${v.stepWord} ${index + 1} down`}>
              <Icon name="down" size={18} />
            </button>
            <span className={ui.grow} />
            <button type="button" className={ui.icon} onClick={onRemove} aria-label={`Remove ${v.stepWord} ${index + 1}`}>
              <Icon name="bin" size={18} />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
