import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useLevel } from '../data/hooks';
import { levelLabel } from '../theme/layout';
import { useLayout, useThemeStore, useVocab } from '../theme/themeStore';
import styles from './ScreenHeader.module.css';

const nf = (n: number) => n.toLocaleString('en-IN');

/** Skyline's red top bar: "Rank 12 · 1,500 / 2,650 XP" with a thin cyan XP line. */
function RankLine() {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const level = useLevel();
  const pct = Math.max(0, Math.min(1, level.into / level.needed));
  return (
    <span className={styles.rank}>
      <span className={styles.rankText}>
        {v.level} {levelLabel(theme, level.level)} · {nf(level.into)} / {nf(level.needed)} XP
      </span>
      <span className={styles.rankLine} aria-hidden>
        <span style={{ width: `${pct * 100}%` }} />
      </span>
    </span>
  );
}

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
  const v = useVocab();
  const style = useLayout().title;
  const bar = style === 'bar';
  return (
    <>
    {bar && (
      <div className={styles.topBar}>
        {backTo && (
          <Link to={backTo} className={styles.back} aria-label="Back">
            <ChevronLeft size={24} strokeWidth={1.8} aria-hidden />
          </Link>
        )}
        <h1 className={styles.title}>{title}</h1>
        <RankLine />
      </div>
    )}
    <header className={bar ? `${styles.header} ${styles.afterBar}` : styles.header} hidden={bar && !meta && !aside}>
      {backTo && !bar && (
        <Link to={backTo} className={styles.back} aria-label="Back">
          <ChevronLeft size={24} strokeWidth={1.8} aria-hidden />
        </Link>
      )}
      {!bar && (
        <h1 className={styles.title}>
          {style === 'eyebrow' && (
            <span className={styles.eyebrow} aria-hidden>
              {v.sectionEyebrow}
            </span>
          )}
          {title}
        </h1>
      )}
      {bar && <span className={styles.grow} />}
      {meta && <span className={styles.meta}>{meta}</span>}
      {aside && <div className={styles.aside}>{aside}</div>}
    </header>
    </>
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
