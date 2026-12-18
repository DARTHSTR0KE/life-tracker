import type { ReactNode } from 'react';
import styles from './LockHero.module.css';

/** Lock-screen hero (Phone in hand rule 2): Vice sunset with palms, First Light black with a light streak. */
export function LockHero({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    <section className={compact ? `${styles.hero} ${styles.compact}` : styles.hero}>
      <span className={styles.sun} aria-hidden />
      <Palm className={styles.palmLeft} />
      <Palm className={`${styles.palmRight}`} flip />
      <span className={styles.ground} aria-hidden />
      <div className={styles.content}>{children}</div>
    </section>
  );
}

/** Original palm silhouette (drawn for this project). */
function Palm({ className, flip = false }: { className: string; flip?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 150 200" aria-hidden focusable="false" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M70 200 C72 150 76 110 84 74 L89 75 C82 112 78 152 78 200 Z" />
      <path d="M86 72 C64 56 36 56 14 72 C36 64 62 66 84 78 Z" />
      <path d="M86 72 C74 48 54 34 28 32 C52 44 70 58 82 78 Z" />
      <path d="M86 72 C94 44 112 28 138 26 C118 42 104 56 92 78 Z" />
      <path d="M86 72 C108 62 132 66 146 82 C128 74 110 74 90 80 Z" />
    </svg>
  );
}
