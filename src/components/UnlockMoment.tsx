import { useEffect, useRef } from 'react';
import { useFeedback } from '../app/feedback';
import { achievementPoints, BADGES, STREAK_MILESTONES } from '../rules/achievements';
import { CAST } from '../characters/cast';
import { momentLines } from '../content/messages';
import { money, useThemeStore, useVocab } from '../theme/themeStore';
import { Character } from './Character';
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
  const theme = useThemeStore((s) => s.theme);
  const code = useFeedback((s) => s.unlockQueue[0]);
  const next = useFeedback((s) => s.nextUnlock);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), [code]);
  if (!code) return null;
  const desc = BADGES.find((b) => b.code === code);
  const line = momentLines(theme, 'achievement')[code.length % Math.max(1, momentLines(theme, 'achievement').length)] ?? '';
  return (
    <div className={styles.unlock} role="dialog" aria-modal="true" aria-label={v.unlocked} onClick={next}>
      <div className={styles.unlockInner} onClick={(e) => e.stopPropagation()}>
        <p className={styles.unlockEyebrow}>
          {v.unlocked} <span className={styles.newTag}>New</span>
        </p>
        <span className={styles.pop}>
          <Character id={CAST[theme].companion} pose="hold" prop="trophy" size={190} />
        </span>
        <h2 className={styles.unlockTitle}>{achievementName(code, v)}</h2>
        <p className={styles.unlockDesc}>{desc ? v.badges[desc.code].desc : line}</p>
        <p className={styles.unlockPts}>+{money(v, achievementPoints(code))}</p>
        <button ref={btn} type="button" className={`${ui.btn} ${ui.primary} ${ui.block}`} onClick={next}>
          {v.moments.collect}
        </button>
      </div>
    </div>
  );
}
