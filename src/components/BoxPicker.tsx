import { Check } from 'lucide-react';
import type { Quadrant } from '../rules/config';
import { BOX_DISPLAY_ORDER } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import styles from './BoxPicker.module.css';

interface Props {
  value: Quadrant | null;
  onChange: (q: Quadrant) => void;
  label: string;
  /** Number shown on the right of each tile (board) … */
  counts?: Partial<Record<Quadrant, number>>;
  /** … or extra text after the chosen box's name ("2 of 5" on the New task sheet). */
  detail?: (q: Quadrant) => string | null;
  size?: 'board' | 'sheet';
}

/**
 * The four boxes as a small 2×2 (Phone in hand rule 6), always in the box layout:
 * Plan it | Do first on top, Park it | Quick hit below (BOX_DISPLAY_ORDER).
 */
export function BoxPicker({ value, onChange, label, counts, detail, size = 'board' }: Props) {
  const v = useVocab();
  return (
    <div className={`${styles.grid} ${size === 'sheet' ? styles.sheet : ''}`} role="radiogroup" aria-label={label}>
      {BOX_DISPLAY_ORDER.map((q) => {
        const extra = value === q ? detail?.(q) : null;
        return (
          <button
            key={q}
            type="button"
            role="radio"
            aria-checked={value === q}
            aria-label={v.boxes[q - 1]}
            className={`${styles.tile} ${styles[`q${q}`]} ${value === q ? styles.on : ''}`}
            onClick={() => onChange(q)}
          >
            <span className={styles.name}>
              {v.boxes[q - 1]}
              {extra ? `, ${extra}` : ''}
            </span>
            {counts ? (
              <span className={styles.count}>{counts[q] ?? 0}</span>
            ) : (
              value === q && <Check size={18} strokeWidth={2.6} aria-hidden className={styles.tick} />
            )}
          </button>
        );
      })}
    </div>
  );
}
