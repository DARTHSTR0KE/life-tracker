import { useEffect } from 'react';
import { useFeedback } from '../app/feedback';
import { useVocab, money } from '../theme/themeStore';
import ui from './ui.module.css';
import styles from './Overlays.module.css';

const SHOW_MS = 6000;

function signed(n: number): string {
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-IN')}`;
}

/** Reward pop with +XP float, and an Undo button for a few seconds. */
export function RewardToast() {
  const v = useVocab();
  const toast = useFeedback((s) => s.toast);
  const dismiss = useFeedback((s) => s.dismissToast);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(dismiss, SHOW_MS);
    return () => clearTimeout(id);
  }, [toast, dismiss]);
  if (!toast) return null;
  const parts = [toast.xp ? `${signed(toast.xp)} XP` : '', toast.pts ? `${toast.pts > 0 ? '+' : '−'}${money(v, Math.abs(toast.pts))}` : ''].filter(Boolean);
  return (
    <div className={styles.toast} role="status" key={toast.id}>
      <span className={toast.xp > 0 || toast.pts > 0 ? `${styles.toastText} ${styles.pop}` : styles.toastText}>{parts.join(' · ') || 'Saved'}</span>
      {toast.undo && (
        <button
          type="button"
          className={`${ui.btn} ${ui.ghost}`}
          onClick={async () => {
            const undo = toast.undo!;
            dismiss();
            await undo();
          }}
        >
          Undo
        </button>
      )}
    </div>
  );
}
