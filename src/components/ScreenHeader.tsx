import type { ReactNode } from 'react';
import styles from './ScreenHeader.module.css';

interface Props {
  eyebrow?: string;
  title: string;
  /** Optional controls on the right (e.g. theme toggle, back link). */
  aside?: ReactNode;
  children?: ReactNode;
}

/** Vice: sunset panel with slanted edge. First Light: dark band with a light streak. */
export function ScreenHeader({ eyebrow, title, aside, children }: Props) {
  return (
    <header className={styles.header}>
      <div className={styles.row}>
        <div>
          {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
          <h1 className={styles.title}>{title}</h1>
        </div>
        {aside && <div className={styles.aside}>{aside}</div>}
      </div>
      {children}
    </header>
  );
}
