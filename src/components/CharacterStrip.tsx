import { useMemo } from 'react';
import { X } from 'lucide-react';
import { useFeedback } from '../app/feedback';
import { linesFor, pickLine } from '../content/messages';
import { useThemeStore } from '../theme/themeStore';
import { Silhouette } from './Silhouette';
import styles from './Overlays.module.css';

const RECENT_KEY = 'lt-recent-lines';

function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
}

function remember(line: string): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([...readRecent(), line].slice(-5)));
  } catch {
    /* storage unavailable: repeats are fine */
  }
}

/** Character line for the latest moment (morning, win, full day, miss, comeback...). Dismissible. */
export function CharacterStrip() {
  const theme = useThemeStore((s) => s.theme);
  const moment = useFeedback((s) => s.moment);
  const dismiss = useFeedback((s) => s.dismissMoment);
  const line = useMemo(() => {
    if (!moment) return null;
    const picked = pickLine(linesFor(theme, moment.moment), readRecent(), moment.vars);
    if (picked) remember(picked.template);
    return picked?.line ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment?.id, theme]);
  if (!moment || !line) return null;
  return (
    <div className={styles.strip} role="status">
      <Silhouette size={48} />
      <p className={styles.speech}>{line}</p>
      <button type="button" className={styles.stripClose} onClick={dismiss} aria-label="Dismiss">
        <X size={18} strokeWidth={1.6} aria-hidden />
      </button>
    </div>
  );
}
