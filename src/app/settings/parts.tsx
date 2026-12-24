// The rows every settings page is made of: a name on the left, its value or a switch on the right.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx, Heading } from '../../components/kit';
import ui from '../../components/ui.module.css';
import { plainTime } from '../../rules/myDay';
import css from './settings.module.css';

export function Row({ label, hint, children }: { label: string; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className={css.row}>
      <div className={ui.grow}>
        <div className={css.name}>{label}</div>
        {hint && <div className={ui.faint}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}
export const Line = () => <hr className={css.line} />;
export const Part = ({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) => (
  <section className={css.part} aria-label={title}>
    <div className={ui.between}>
      <Heading as="h2">{title}</Heading>
      {note}
    </div>
    {children}
  </section>
);

export function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={cx(css.switch, on && css.switchOn)} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}
/** A name with a switch. */
export const SwitchRow = ({ label, hint, on, onChange }: { label: string; hint?: ReactNode; on: boolean; onChange: (v: boolean) => void }) => (
  <Row label={label} hint={hint}>
    <Toggle on={on} label={label} onChange={onChange} />
  </Row>
);

/** A value to tap, in its soft box. */
export const Value = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cx(ui.small, css.value, className)}>{children}</span>;
export const ValueButton = ({ children, onClick, label }: { children: ReactNode; onClick: () => void; label: string }) => (
  <button type="button" className={cx(ui.small, css.value)} onClick={onClick} aria-label={label}>
    {children}
  </button>
);

/** A number with its unit ("10 pages"). Tapping it shows only the number to type. */
export function NumberValue({ value, unit, label, onChange, min = 1, max = 100_000 }: { value: number; unit?: (n: number) => string; label: string; onChange: (n: number) => void; min?: number; max?: number }) {
  const [typed, setTyped] = useState<string | null>(null);
  const save = () => {
    const n = Number(typed);
    if (typed && n >= min && n !== value) onChange(Math.min(max, n));
    setTyped(null);
  };
  const shown = `${value.toLocaleString('en-IN')}${unit ? ` ${unit(value)}` : ''}`;
  return (
    <input
      className={cx(ui.small, css.value, css.typed)}
      style={{ width: `${Math.max(3, (typed ?? shown).length) + 3.4}ch` }}
      inputMode="numeric"
      aria-label={label}
      value={typed ?? shown}
      onFocus={() => setTyped(String(value))}
      onChange={(e) => setTyped(e.target.value.replace(/[^\d]/g, ''))}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
    />
  );
}

/** Writes this long after the last change: typing 1 and 1 on a laptop is one 11:00. */
const SETTLE_MS = 700;
/** A time ("9:00"). Tapping opens the phone's own clock; on a laptop you type it. */
export function TimeValue({ value, label, onChange }: { value: string; label: string; onChange: (t: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const save = useRef(onChange);
  save.current = onChange;
  useEffect(() => () => clearTimeout(wait.current), []);
  const done = (t: string | null) => {
    clearTimeout(wait.current);
    setDraft(null);
    if (t && t !== value) save.current(t);
  };
  return (
    <span className={css.time}>
      <span aria-hidden>{plainTime(draft ?? value)}</span>
      <input
        type="time"
        aria-label={label}
        value={draft ?? value}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {
            /* the field itself still works */
          }
        }}
        onChange={(e) => {
          const t = e.target.value;
          if (!t) return;
          setDraft(t);
          clearTimeout(wait.current);
          wait.current = setTimeout(() => done(t), SETTLE_MS);
        }}
        onBlur={() => done(draft)}
      />
    </span>
  );
}

/** One of a list, in the same soft box. */
export function PickValue<T extends string>({ value, options, label, onChange }: { value: T; options: readonly { value: T; label: string }[]; label: string; onChange: (v: T) => void }) {
  return (
    <span className={cx(ui.small, css.value, css.pick)}>
      <span aria-hidden>{options.find((o) => o.value === value)?.label ?? value}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}
