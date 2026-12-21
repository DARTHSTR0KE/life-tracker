import { X } from 'lucide-react';
import { useVocab } from '../theme/themeStore';
import { CAST } from '../characters/cast';
import { useThemeStore } from '../theme/themeStore';
import { Character } from './Character';
import styles from './Notification.module.css';

export interface NotificationAction {
  label: string;
  onClick: () => void;
}

interface Props {
  text: string;
  /** Up to two buttons that do the thing straight away. The first is the main one. */
  actions?: readonly NotificationAction[];
  onDismiss?: () => void;
  time?: string;
}

/** The character speaks through a phone notification: avatar, name, "now", line, action buttons. */
export function Notification({ text, actions = [], onDismiss, time = 'now' }: Props) {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  return (
    <div className={styles.wrap}>
      <div className={styles.stack} aria-hidden />
      <section className={styles.card} role="status" aria-label={`${v.characterName}: ${text}`}>
        <div className={styles.top}>
          <span className={styles.avatar}>
            <Character id={CAST[theme].companion} avatar size={38} />
          </span>
          <div className={styles.body}>
            <div className={styles.head}>
              <span className={styles.name}>{v.characterName}</span>
              <span className={styles.time}>{time}</span>
            </div>
            <p className={styles.text}>{text}</p>
          </div>
          {onDismiss && (
            <button type="button" className={styles.dismiss} onClick={onDismiss} aria-label="Dismiss">
              <X size={16} strokeWidth={2} aria-hidden />
            </button>
          )}
        </div>
        {actions.length > 0 && (
          <div className={styles.actions} style={{ gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))` }}>
            {actions.map((a, i) => (
              <button key={a.label} type="button" className={i === 0 ? styles.primary : styles.secondary} onClick={a.onClick}>
                {a.label}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
