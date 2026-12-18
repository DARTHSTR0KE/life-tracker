import styles from './Segmented.module.css';

/** Pill switch (Work / Personal / All, Today / Tomorrow…). Radio semantics for screen readers. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  fill = true,
  small = false,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
  /** Equal-width columns across the row (default) or content-width pills. */
  fill?: boolean;
  small?: boolean;
}) {
  return (
    <div
      className={`${fill ? styles.fill : styles.wrap} ${small ? styles.small : ''}`}
      style={fill ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? `${styles.pill} ${styles.on}` : styles.pill}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
