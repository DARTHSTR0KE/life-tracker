import type { ReactNode } from 'react';
import styles from './Card.module.css';

interface Props {
  label?: string;
  highlight?: boolean;
  children: ReactNode;
}

export function Card({ label, highlight, children }: Props) {
  return (
    <section className={highlight ? `${styles.card} ${styles.highlight}` : styles.card}>
      {label && <h2 className={styles.label}>{label}</h2>}
      {children}
    </section>
  );
}
