import { useFeedback } from '../app/feedback';
import { achievementPoints, BADGES, STREAK_MILESTONES } from '../rules/achievements';
import { momentLines } from '../content/messages';
import { useThemeStore, useVocab } from '../theme/themeStore';
import type { Vocabulary } from '../theme/vocabulary';
import { badgeIcon } from './badgeIcons';
import { HabitDial } from './HabitDial';
import { Btn, Plus } from './kit';
import { Sheet } from './Sheet';
import styles from './Overlays.module.css';

export function achievementName(code: string, v: Vocabulary): string {
  const m = STREAK_MILESTONES.find((x) => x.code === code);
  if (m) return `${m.days}-day ${v.streak}`;
  const b = BADGES.find((x) => x.code === code);
  return b ? v.badges[b.code].name : code;
}

/** A new badge. */
export function UnlockMoment() {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const code = useFeedback((s) => s.unlockQueue[0]);
  const next = useFeedback((s) => s.nextUnlock);
  if (!code) return null;
  const desc = BADGES.find((b) => b.code === code);
  const line = momentLines(theme, 'achievement')[code.length % Math.max(1, momentLines(theme, 'achievement').length)] ?? '';
  return (
    <Sheet open title={achievementName(code, v)} onClose={next}>
      <div className={styles.unlock}>
        <span className={styles.pop}>
          <HabitDial icon={badgeIcon(code)} f={1} size={112} />
        </span>
        <p>{desc ? v.badges[desc.code].desc : line}</p>
        <Plus n={achievementPoints(code)} />
        <Btn block size="lg" onClick={next}>
          {v.moments.collect}
        </Btn>
      </div>
    </Sheet>
  );
}
