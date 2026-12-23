import { useEffect, useRef } from 'react';
import { useFeedback } from '../app/feedback';
import { achievementPoints, BADGES, STREAK_MILESTONES } from '../rules/achievements';
import { Person } from '../characters/Person';
import { momentLines } from '../content/messages';
import { useThemeStore, useVocab } from '../theme/themeStore';
import type { Vocabulary } from '../theme/vocabulary';
import { Btn, Heading, Plus } from './kit';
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
        <p className={ui.muted}>{v.unlocked}</p>
        <span className={styles.pop}>
          <Person pose="wave" mood="star" height={230} />
        </span>
        <Heading size="hero">{achievementName(code, v)}</Heading>
        <p>{desc ? v.badges[desc.code].desc : line}</p>
        <Plus n={achievementPoints(code)} />
        <Btn ref={btn} block onClick={next}>
          {v.moments.collect}
        </Btn>
      </div>
    </div>
  );
}
