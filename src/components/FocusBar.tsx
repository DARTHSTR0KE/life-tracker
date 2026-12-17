import { useEffect } from 'react';
import { Check, Plus, Square } from 'lucide-react';
import { useActiveFocus, useNow } from '../data/hooks';
import { extendFocus, finishFocus } from '../data/tasksRepo';
import styles from './Overlays.module.css';

function mmss(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Running focus timer, shown above the nav on every screen. Time up is neutral, never a fail. */
export function FocusBar() {
  const focus = useActiveFocus();
  const now = useNow(1000);
  const active = !!focus;
  // Lets pinned rows (e.g. the Tasks action row) sit above the bar.
  useEffect(() => {
    if (!active) return;
    document.documentElement.style.setProperty('--focus-offset', '52px');
    return () => {
      document.documentElement.style.removeProperty('--focus-offset');
    };
  }, [active]);
  if (!focus) return null;
  const end = Date.parse(focus.started_at) + focus.planned_min * 60_000;
  const left = end - now.getTime();
  const pct = Math.min(100, Math.max(0, 100 - (left / (focus.planned_min * 60_000)) * 100));
  return (
    <div className={styles.focus} role="timer" aria-label={`Focus on ${focus.title}`}>
      <div className={styles.focusFill} style={{ width: `${pct}%` }} />
      <div className={styles.focusText}>
        <span className={styles.focusTitle}>{focus.title}</span>
        <span className={styles.focusTime}>{left > 0 ? `${mmss(left)} left` : 'Time’s up — wrap up or keep going'}</span>
      </div>
      <button type="button" className={styles.focusBtn} onClick={() => extendFocus(focus.id)} aria-label="Add 10 minutes">
        <Plus size={18} aria-hidden />
        10
      </button>
      <button type="button" className={styles.focusBtn} onClick={() => finishFocus(focus.id, true)} aria-label="Finish focus">
        <Check size={18} aria-hidden />
      </button>
      <button type="button" className={styles.focusBtn} onClick={() => finishFocus(focus.id, false)} aria-label="Stop focus">
        <Square size={16} aria-hidden />
      </button>
    </div>
  );
}
