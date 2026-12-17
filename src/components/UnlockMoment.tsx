import { useEffect, useRef } from 'react';
import { Award } from 'lucide-react';
import { useFeedback } from '../app/feedback';
import { achievementPoints, BADGES, STREAK_MILESTONES } from '../rules/achievements';
import { useVocab } from '../theme/themeStore';
import type { Vocabulary } from '../theme/vocabulary';
import ui from './ui.module.css';
import styles from './Overlays.module.css';

export function achievementName(code: string, v: Vocabulary): string {
  const m = STREAK_MILESTONES.find((x) => x.code === code);
  if (m) return `${m.days}-day ${v.streak}`;
  const b = BADGES.find((x) => x.code === code);
  return b ? v.badges[b.code].name : code;
}

/** Full-screen unlock moment. Skippable; animation off with Reduce motion. */
export function UnlockMoment() {
  const v = useVocab();
  const code = useFeedback((s) => s.unlockQueue[0]);
  const next = useFeedback((s) => s.nextUnlock);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), [code]);
  if (!code) return null;
  return (
    <div className={styles.unlock} role="dialog" aria-modal="true" aria-label={v.unlocked} onClick={next}>
      <div className={styles.unlockInner}>
        <Award size={64} strokeWidth={1.2} aria-hidden className={styles.pop} />
        <p className={styles.unlockEyebrow}>{v.unlocked}</p>
        <h2 className={styles.unlockTitle}>{achievementName(code, v)}</h2>
        <p className={styles.unlockPts}>
          +{achievementPoints(code).toLocaleString('en-IN')} {v.points}
        </p>
        <button ref={btn} type="button" className={`${ui.btn} ${ui.primary}`} onClick={next}>
          Continue
        </button>
      </div>
    </div>
  );
}
