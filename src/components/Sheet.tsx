import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import styles from './Sheet.module.css';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** 'tall' fills the screen below a 30 px gap, for adding things (New task). */
  variant?: 'default' | 'tall';
  /** Text close button (e.g. "Cancel") instead of the × icon. */
  closeLabel?: string;
}

/** Bottom sheet with a handle bar (Phone in hand rule 7). */
export function Sheet({ open, title, onClose, children, variant = 'default', closeLabel }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={variant === 'tall' ? `${styles.sheet} ${styles.tall}` : styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <span className={styles.handle} aria-hidden />
        <div className={styles.head}>
          <h2 className={variant === 'tall' ? `${styles.title} ${styles.bigTitle}` : styles.title}>{title}</h2>
          {closeLabel ? (
            <button type="button" className={styles.textClose} onClick={onClose}>
              {closeLabel}
            </button>
          ) : (
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
              <X size={22} strokeWidth={1.6} aria-hidden />
            </button>
          )}
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}
