import type { Quadrant } from '../rules/config';
import { BOX_DISPLAY_ORDER } from '../rules/tasks';
import { useVocab } from '../theme/themeStore';
import styles from './QuadrantPicker.module.css';

const HINTS = ['Important and urgent', 'Important, not urgent', 'Urgent, not important', 'Neither'];

export function QuadrantPicker({ value, onChange }: { value: Quadrant | null; onChange: (q: Quadrant) => void }) {
  const v = useVocab();
  return (
    <div className={styles.grid} role="radiogroup" aria-label="Which box?">
      {BOX_DISPLAY_ORDER.map((q) => (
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
