import type { Quadrant } from '../rules/config';
import { useVocab } from '../theme/themeStore';
import { Icon } from './Icon';
import { cx } from './kit';
import css from './BoxPicker.module.css';

/** The four boxes like a graph: up is what matters more, right is what comes sooner. */
export const BOXES_AS_GRAPH: readonly Quadrant[] = [2, 1, 4, 3];

/** Which box a task goes in: today (matters or quick), this week, or someday. */
export function BoxPicker({ value, onChange, label, detail }: { value: Quadrant | null; onChange: (q: Quadrant) => void; label: string; /** Instead of what the box is for: "Full, 5 of 5". */ detail?: (q: Quadrant) => string | null }) {
  const v = useVocab();
  return (
    <div className={css.grid} role="radiogroup" aria-label={label}>
      {BOXES_AS_GRAPH.map((q) => {
        const extra = detail?.(q) ?? v.boxWhy[q - 1];
        return (
          <button key={q} type="button" role="radio" aria-checked={value === q} aria-label={v.boxes[q - 1]} className={cx(css.tile, q === 1 && css.top, value === q && css.on)} onClick={() => onChange(q)}>
            <span>
              {v.boxes[q - 1]}
              <span className={css.extra}>{extra}</span>
            </span>
            {value === q && <Icon name="tick" size={18} />}
          </button>
        );
      })}
    </div>
  );
}
