import { cx } from './kit';
import ui from './ui.module.css';

/** One of a few (Today / This week / Someday). Radio semantics for screen readers. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  fill = true,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
  /** One strip across the row (default), or separate chips that wrap. */
  fill?: boolean;
  small?: boolean;
}) {
  return (
    <div className={fill ? ui.seg : ui.wrapSeg} role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} className={fill ? cx(on && ui.segOn) : cx(ui.chip, on && ui.chipOn)} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
