// The rows every card is made of: a name on the left, its value, a switch or a stepper on the right.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { cx } from './kit';
import ui from './ui.module.css';
import css from './rows.module.css';

/** A row that opens something: icon, name, what it is now, an arrow. */
export function GoRow({ icon, title, small, note, to, onClick, tall, plain, line, current }: { /** Looks like the other rows of a card, with a line under it. */ line?: boolean; icon?: IconName; title: ReactNode; small?: ReactNode; note?: ReactNode; to?: string; onClick?: () => void; tall?: boolean; /** No arrow. */ plain?: boolean; current?: boolean }) {
  const cls = cx(css.go, line && css.lined, tall && css.tall, current && css.current);
  const inner = (
    <>
      {icon && (
        <span className={css.icon}>
          <Icon name={icon} size={24} />
        </span>
      )}
      <Words title={title} small={small} />
      {note && <span className={css.note}>{note}</span>}
      {!plain && (
        <span className={css.chev}>
          <Icon name="chev" size={17} />
        </span>
      )}
    </>
  );
  return to ? (
    <Link to={to} className={cls} aria-current={current ? 'page' : undefined}>
      {inner}
    </Link>
  ) : (
    <button type="button" className={cls} onClick={onClick}>
      {inner}
    </button>
  );
}

const Words = ({ title, small, strong }: { title: ReactNode; small?: ReactNode; strong?: boolean }) => (
  <span className={cx(css.words, strong && css.strong)}>
    {title}
    {small && <small>{small}</small>}
  </span>
);

/** A row with something at its right end. */
export function Row({ icon, title, small, children, className }: { icon?: IconName; title: ReactNode; small?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cx(css.row, className)}>
      {icon && (
        <span className={css.icon}>
          <Icon name={icon} size={24} />
        </span>
      )}
      <Words title={title} small={small} />
      {children}
    </div>
  );
}
/** Quiet words at the end of a row. */
export const End = ({ children, strong }: { children: ReactNode; strong?: boolean }) => <span className={cx(css.note, strong && css.endOn)}>{children}</span>;

export function Switch({ on, label, onChange, disabled }: { on: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={css.switch} onClick={() => onChange(!on)} disabled={disabled}>
      <span className={cx(ui.sw, on && ui.swOn)} />
    </button>
  );
}

/** Less and more, with the value between them (which can be a field to type in). */
export function Stepper({ label, value, less, more }: { label: string; value: ReactNode; less: (() => void) | null; more: (() => void) | null }) {
  return (
    <span className={css.stepper} role="group" aria-label={label}>
      <button type="button" onClick={less ?? undefined} disabled={!less} aria-label={`${label}: less`}>
        <span>
          <Icon name="minus" size={17} />
        </span>
      </button>
      <span className={css.value}>{value}</span>
      <button type="button" onClick={more ?? undefined} disabled={!more} aria-label={`${label}: more`}>
        <span>
          <Icon name="plus" size={17} />
        </span>
      </button>
    </span>
  );
}

/** A small word to tap at the end of a row ("Add", "Save"). */
export const SmallBtn = ({ children, onClick, label, disabled }: { children: ReactNode; onClick: () => void; label?: string; disabled?: boolean }) => (
  <button type="button" className={css.small} onClick={onClick} aria-label={label} disabled={disabled}>
    {children}
  </button>
);

/** One of a few big answers. */
export function Option({ icon, start, children, small, end, on, onClick }: { icon?: IconName; /** A picture instead of an icon. */ start?: ReactNode; children: ReactNode; small?: ReactNode; end?: ReactNode; on?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={cx(css.option, on && css.optionOn)} onClick={onClick} aria-pressed={on}>
      {icon && (
        <span className={css.icon}>
          <Icon name={icon} size={23} />
        </span>
      )}
      {start}
      <Words title={children} small={small} />
      {end}
    </button>
  );
}
export const Options = ({ children }: { children: ReactNode }) => <div className={css.options}>{children}</div>;

/** A few short answers side by side; one of them is on. */
export function Chips<T extends string | number | null>({ label, value, options, onChange }: { label: string; value: T | undefined; options: readonly { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className={cx(ui.chips, css.chips)} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} className={cx(ui.chip, o.value === value && ui.chipOn)} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
/** The quiet question above chips or a field. */
export const Ask = ({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) =>
  htmlFor ? (
    <label className={css.ask} htmlFor={htmlFor}>
      {children}
    </label>
  ) : (
    <p className={css.ask}>{children}</p>
  );
