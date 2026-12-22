import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bar } from './kit';
import styles from './ListRow.module.css';

interface Props {
  title: ReactNode;
  sub?: ReactNode;
  leading?: ReactNode;
  /** Value on the right of the title line (time, "+500", "71%"). */
  value?: ReactNode;
  /** Controls on the far right (buttons, chevron). */
  trailing?: ReactNode;
  /** A thin bar under the title (progress). 0..1 */
  progress?: number;
  to?: string;
  onClick?: () => void;
  label?: string;
}

/** A plain list row: icon or avatar on the left, value on the right. */
export function ListRow({ title, sub, leading, value, trailing, progress, to, onClick, label }: Props) {
  const inner = (
    <>
      {leading && <span className={styles.leading}>{leading}</span>}
      <span className={styles.main}>
        <span className={styles.line}>
          <span className={styles.title}>{title}</span>
          {value !== undefined && <span className={styles.value}>{value}</span>}
        </span>
        {sub && <span className={styles.sub}>{sub}</span>}
        {progress !== undefined && (
          <span className={styles.track}>
            <Bar value={progress} />
          </span>
        )}
      </span>
    </>
  );
  return (
    <li className={styles.row}>
      {to ? (
        <Link to={to} className={styles.hit} aria-label={label}>
          {inner}
        </Link>
      ) : onClick ? (
        <button type="button" className={styles.hit} onClick={onClick} aria-label={label}>
          {inner}
        </button>
      ) : (
        <span className={styles.hit}>{inner}</span>
      )}
      {trailing && <span className={styles.trailing}>{trailing}</span>}
    </li>
  );
}

/** Wraps ListRows. */
export function List({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul className={styles.list} aria-label={label}>
      {children}
    </ul>
  );
}

/** The small tile on the left of a row. */
export function RowIcon({ children }: { children: ReactNode; tone?: string; shape?: string }) {
  return <span className={styles.icon}>{children}</span>;
}
