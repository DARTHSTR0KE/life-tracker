import { X } from 'lucide-react';
import { CAST } from '../characters/cast';
import { MOMENT_POSE, type CharacterMoment } from '../rules/moments';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { Character } from './Character';
import styles from './MomentCard.module.css';

interface Props {
  kind: Extract<CharacterMoment, 'greeting' | 'welcome_back' | 'quiet'>;
  title?: string;
  line: string;
  note?: string;
  action?: { label: string; onClick: () => void };
  onDismiss?: () => void;
}

/** The companion on Today: waving good morning, welcoming you back, or asleep in quiet hours. */
export function MomentCard({ kind, title, line, note, action, onDismiss }: Props) {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const { pose } = MOMENT_POSE[kind];
  return (
    <section className={`${styles.card} ${kind === 'quiet' ? styles.quiet : ''}`} aria-label={`${v.characterName}: ${title ? `${title}. ` : ''}${line}`}>
      <span className={styles.char}>
        <Character id={CAST[theme].companion} pose={pose} size={150} />
        {kind === 'quiet' && (
          <span className={styles.zs} aria-hidden>
            <i>z</i>
            <i>z</i>
            <i>Z</i>
          </span>
        )}
      </span>
      <div className={styles.body}>
        {title && <h2 className={styles.title}>{title}</h2>}
        <p className={styles.bubble}>{line}</p>
        {note && <p className={styles.note}>{note}</p>}
        {action && (
          <button type="button" className={styles.action} onClick={action.onClick}>
            {action.label}
          </button>
        )}
      </div>
      {onDismiss && (
        <button type="button" className={styles.dismiss} onClick={onDismiss} aria-label="Dismiss">
          <X size={16} strokeWidth={2} aria-hidden />
        </button>
      )}
    </section>
  );
}
