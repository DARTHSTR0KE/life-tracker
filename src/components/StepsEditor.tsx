import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowDown, ArrowUp, Check, GripVertical, Plus, Trash2 } from 'lucide-react';
import { firstStepLine } from '../content/messages';
import { RULES } from '../rules/config';
import { moveItem } from '../rules/steps';
import { useThemeStore, useVocab } from '../theme/themeStore';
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
  /** Task detail only: tick a step (+5 XP through the ledger). */
  onToggle?: (id: string) => void;
}

const SWIPE_REMOVE_PX = 90;

/**
 * Break it up: the steps editor. Steps are typed by hand (no AI). Enter adds a step and opens a
 * new row; tap a step to edit its text, time, order or remove it; drag the grip to reorder;
 * swipe a step left to remove it. The first open step is highlighted.
 */
export function StepsEditor({ steps, onAdd, onEdit, onRemove, onReorder, onToggle }: Props) {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; order: string[] } | null>(null);
  const newRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());

  const byId = new Map(steps.map((s) => [s.id, s]));
  const shown = drag ? drag.order.map((id) => byId.get(id)).filter((s): s is EditableStep => !!s) : steps;
  const firstOpen = shown.find((s) => !s.done)?.id;

  const add = () => {
    const t = draft.trim();
    if (!t) return newRef.current?.focus();
    onAdd(t);
    setDraft('');
    newRef.current?.focus();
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
      <div className={styles.head}>
        <span className={styles.label}>{v.stepsLabel}</span>
        <button type="button" className={styles.addBtn} onClick={add}>
          <Plus size={16} strokeWidth={2.2} aria-hidden className={styles.addIcon} />
          {v.addStep}
        </button>
      </div>

      <div className={styles.bubble}>
        {steps.length === 0 && <p className={styles.prompt}>{firstStepLine(theme)}</p>}
        <ol className={styles.list} aria-label={v.stepsLabel}>
          {shown.map((st, i) => (
            <StepRow
              key={st.id}
              step={st}
              index={i}
              count={shown.length}
              highlight={st.id === firstOpen}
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
          <li className={styles.newRow}>
            <span className={styles.num}>{steps.length + 1}</span>
            <input
              ref={newRef}
              className={styles.newInput}
              value={draft}
              placeholder={v.nextStepPlaceholder}
              aria-label={v.nextStepPlaceholder}
              enterKeyHint="enter"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  add();
                }
              }}
            />
          </li>
        </ol>
        <p className={styles.help}>{v.stepsHelp}</p>
      </div>
    </div>
  );
}

interface RowProps {
  step: EditableStep;
  index: number;
  count: number;
  highlight: boolean;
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

function StepRow({ step, index, count, highlight, dragging, editing, rowRef, onOpen, onEdit, onRemove, onMove, onGrip, onToggle }: RowProps) {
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
    if ((e.target as HTMLElement).closest('input,[data-grip],[data-noswipe]')) return;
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

  const cls = [styles.row, highlight ? styles.on : '', step.done ? styles.done : '', dragging ? styles.dragging : ''].join(' ');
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
        {onToggle ? (
          <button
            type="button"
            data-noswipe
            className={styles.tick}
            role="checkbox"
            aria-checked={!!step.done}
            aria-label={`${step.title}: ${step.done ? 'done' : 'not done'}`}
            onClick={onToggle}
          >
            <span className={styles.tickBox}>{step.done ? <Check size={14} strokeWidth={3} aria-hidden /> : index + 1}</span>
          </button>
        ) : (
          <span className={styles.num}>{index + 1}</span>
        )}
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
          <span className={styles.title}>{step.title}</span>
          {step.est_min ? <span className={styles.time}>{step.est_min} min</span> : null}
        </button>
        <span
          data-grip
          className={styles.grip}
          onPointerDown={onGrip}
          role="img"
          aria-label={`Drag to reorder ${v.stepWord} ${index + 1}`}
        >
          <GripVertical size={18} aria-hidden />
        </span>
      </div>

      {editing && (
        <div className={styles.edit}>
          <input
            className={styles.editInput}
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
          <div className={styles.chips} role="radiogroup" aria-label="Time">
            {RULES.tasks.stepTimes.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={step.est_min === m}
                className={step.est_min === m ? `${styles.chip} ${styles.chipOn}` : styles.chip}
                onClick={() => onEdit({ est_min: step.est_min === m ? null : m })}
              >
                {m} min
              </button>
            ))}
          </div>
          <div className={styles.editActions}>
            <button type="button" className={styles.iconBtn} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${v.stepWord} ${index + 1} up`}>
              <ArrowUp size={18} aria-hidden />
            </button>
            <button type="button" className={styles.iconBtn} disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${v.stepWord} ${index + 1} down`}>
              <ArrowDown size={18} aria-hidden />
            </button>
            <span className={styles.grow} />
            <button type="button" className={styles.iconBtn} onClick={onRemove} aria-label={`Remove ${v.stepWord} ${index + 1}`}>
              <Trash2 size={18} aria-hidden />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
