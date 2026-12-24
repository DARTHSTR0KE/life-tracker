import type { Quadrant } from '../rules/config';
import { useVocab } from '../theme/themeStore';
import { Icon } from './Icon';
import { cx } from './kit';
import css from './BoxPicker.module.css';

/** The four boxes in the order of time. */
export const BOXES_BY_TIME: readonly Quadrant[] = [1, 3, 2, 4];

/** Which box a task goes in: today (matters or quick), this week, or someday. */
export function BoxPicker({ value, onChange, label, detail }: { value: Quadrant | null; onChange: (q: Quadrant) => void; label: string; /** A small second line ("2 of 5"). */ detail?: (q: Quadrant) => string | null }) {
  const v = useVocab();
  return (
    <div className={css.grid} role="radiogroup" aria-label={label}>
      {BOXES_BY_TIME.map((q) => {
        const extra = detail?.(q);
        return (
          <button key={q} type="button" role="radio" aria-checked={value === q} aria-label={v.boxes[q - 1]} className={cx(css.tile, value === q && css.on)} onClick={() => onChange(q)}>
            <span>
              {v.boxes[q - 1]}
              {extra && <span className={css.extra}>{extra}</span>}
            </span>
            {value === q && <Icon name="tick" size={18} weight={2.8} />}
          </button>
        );
      })}
    </div>
  );
}
