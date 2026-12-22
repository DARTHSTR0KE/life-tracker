import type { ReactNode } from 'react';
import { Heading, IconBtn, SectionHead } from './kit';
import styles from './ScreenHeader.module.css';

interface Props {
  title: string;
  /** Quiet text on the right, e.g. "6 open". */
  meta?: ReactNode;
  /** Controls on the right. */
  aside?: ReactNode;
  backTo?: string;
}

/** The title row of a screen without a scene. */
export function ScreenHeader({ title, meta, aside, backTo }: Props) {
  return (
    <header className={styles.header} data-screen-header>
      {backTo && <IconBtn icon="back" label="Back" to={backTo} className={styles.back} />}
      <Heading as="h1" size="screen" className={styles.title}>
        {title}
      </Heading>
      {meta && <span className={styles.meta}>{meta}</span>}
      {aside && <div className={styles.aside}>{aside}</div>}
    </header>
  );
}

/** Section heading inside a screen, with an optional quiet note on the right. */
export function SectionTitle({ title, note }: { title: string; note?: ReactNode; color?: string; as?: 'h1' | 'h2' }) {
  return <SectionHead title={title} note={note} />;
}
