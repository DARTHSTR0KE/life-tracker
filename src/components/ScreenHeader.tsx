import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import styles from './ScreenHeader.module.css';

interface Props {
  title: string;
  /** Quiet text on the right, e.g. "6 open". */
  meta?: ReactNode;
  /** Optional controls on the right. */
  aside?: ReactNode;
  backTo?: string;
}

/** Phone in hand title row: big display title, quiet meta on the right. No panel behind it. */
export function ScreenHeader({ title, meta, aside, backTo }: Props) {
  return (
    <header className={styles.header}>
      {backTo && (
        <Link to={backTo} className={styles.back} aria-label="Back">
          <ChevronLeft size={24} strokeWidth={1.8} aria-hidden />
        </Link>
      )}
      <h1 className={styles.title}>{title}</h1>
      {meta && <span className={styles.meta}>{meta}</span>}
      {aside && <div className={styles.aside}>{aside}</div>}
    </header>
  );
}

/** Section heading inside a screen (e.g. "Up next"), with an optional quiet note on the right. */
export function SectionTitle({ title, note, color, as = 'h2' }: { title: string; note?: ReactNode; color?: string; as?: 'h1' | 'h2' }) {
  const H = as;
  return (
    <div className={styles.section}>
      <H className={styles.sectionTitle} style={color ? { color } : undefined}>
        {title}
      </H>
      {note && <span className={styles.sectionNote}>{note}</span>}
    </div>
  );
}
