import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useCover } from '../scenes/still';
import { Heading, IconBtn } from './kit';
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
  /** What is in it has its own title and its own way out. */
  bare?: boolean;
}

/** Bottom sheet with a handle bar; a centred dialog on the laptop. */
export function Sheet({ open, title, onClose, children, variant = 'default', closeLabel, bare }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  useCover(open);
  if (!open) return null;
  // Not inside the glass card that opened it: a blurred card would hold it in.
  return createPortal(
    <div className={styles.backdrop} onClick={onClose} data-sheet>
      <div
        className={variant === 'tall' ? `${styles.sheet} ${styles.tall}` : styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <span className={styles.handle} aria-hidden />
        {!bare && (
        <div className={styles.head}>
          <Heading size="say" className={styles.title}>
            {title}
          </Heading>
          {closeLabel ? (
            <button type="button" className={styles.textClose} onClick={onClose}>
              {closeLabel}
            </button>
          ) : (
            <IconBtn icon="close" label="Close" onClick={onClose} className={styles.close} />
          )}
        </div>
        )}
        <div className={styles.body}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}
