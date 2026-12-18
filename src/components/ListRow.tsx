import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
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

/** A plain list row: icon or avatar on the left, value on the right. No box around it (rule 5). */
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
            <span className={styles.fill} style={{ width: `${Math.round(Math.max(0, Math.min(1, progress)) * 100)}%` }} />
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

/** Wraps ListRows: space between rows (Vice) or 1 px rules (First Light). */
export function List({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul className={styles.list} aria-label={label}>
      {children}
    </ul>
  );
}

/** Square/round tile for the left of a row. */
export function RowIcon({ children, tone = 'accent', shape = 'rounded' }: { children: ReactNode; tone?: 'accent' | 'warm' | 'cool' | 'muted' | 'q1' | 'q2' | 'q3' | 'q4'; shape?: 'rounded' | 'round' }) {
  return <span className={`${styles.icon} ${styles[tone]} ${shape === 'round' ? styles.round : ''}`}>{children}</span>;
}
