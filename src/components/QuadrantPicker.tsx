import type { Quadrant } from '../rules/config';
import { useVocab } from '../theme/themeStore';
import styles from './QuadrantPicker.module.css';

const HINTS = ['Important and urgent', 'Important, not urgent', 'Urgent, not important', 'Neither'];
const QUADS: Quadrant[] = [1, 2, 3, 4];

export function QuadrantPicker({ value, onChange }: { value: Quadrant | null; onChange: (q: Quadrant) => void }) {
  const v = useVocab();
  return (
    <div className={styles.grid} role="radiogroup" aria-label="Which box?">
      {QUADS.map((q) => (
        <button
          key={q}
          type="button"
          role="radio"
          aria-checked={value === q}
          className={`${styles.cell} ${styles[`q${q}`]} ${value === q ? styles.on : ''}`}
          onClick={() => onChange(q)}
        >
          <span className={styles.name}>{v.boxes[q - 1]}</span>
          <span className={styles.hint}>{HINTS[q - 1]}</span>
        </button>
      ))}
    </div>
  );
}
