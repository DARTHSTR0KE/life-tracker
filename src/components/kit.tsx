// The small shared parts every screen is made of. One look per theme comes from tokens.css.
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import ui from './ui.module.css';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Size = 'hero' | 'screen' | 'say' | 'title' | 'section';
/** hero, screen and say are in the big letters of the world; a card's title and a section in its plain ones. */
export function Heading({ as: As = 'h2', size = 'section', className, children, id }: { as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'; size?: Size; className?: string; children: ReactNode; id?: string }) {
  return (
    <As id={id} className={cx(ui.h, ui[size], className)}>
      {children}
    </As>
  );
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: IconName;
  /** Quiet: a soft field instead of the one big button of the page. */
  ghost?: boolean;
  /** Only an outline. */
  line?: boolean;
  block?: boolean;
  size?: 'mid' | 'lg';
  /** Makes it a link. */
  to?: string;
  ref?: Ref<HTMLButtonElement>;
}
export function Btn({ icon, ghost, line, block, size, to, className, children, ...rest }: BtnProps) {
  const cls = cx(ui.btn, !ghost && !line && ui.primary, line && ui.line, block && ui.block, size && ui[size], className);
  const inner = (
    <>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </>
  );
  return to ? (
    <Link to={to} className={cls} aria-label={rest['aria-label']} onClick={rest.onClick as never}>
      {inner}
    </Link>
  ) : (
    <button type="button" className={cls} {...rest}>
      {inner}
    </button>
  );
}

export function TextLink({ to, onClick, quiet, icon, className, children: words, label, pressed }: { to?: string; onClick?: () => void; quiet?: boolean; icon?: IconName; className?: string; children: ReactNode; label?: string; pressed?: boolean }) {
  const cls = cx(ui.link, quiet && ui.quiet, className);
  const children = icon ? (
    <>
      <Icon name={icon} size={20} />
      {words}
    </>
  ) : (
    words
  );
  return to ? (
    <Link to={to} className={cls} aria-label={label}>
      {children}
    </Link>
  ) : (
    <button type="button" className={cls} onClick={onClick} aria-label={label} aria-pressed={pressed}>
      {children}
    </button>
  );
}

export function IconBtn({ icon, label, onClick, to, size = 24, className }: { icon: IconName; label: string; onClick?: () => void; to?: string; size?: number; className?: string }) {
  return to ? (
    <Link to={to} className={cx(ui.icon, className)} aria-label={label}>
      <Icon name={icon} size={size} />
    </Link>
  ) : (
    <button type="button" className={cx(ui.icon, className)} onClick={onClick} aria-label={label}>
      <Icon name={icon} size={size} />
    </button>
  );
}

/** The tick box on tasks, steps and habits. */
export function Tick({ done, label, onChange, size = 30, disabled }: { done: boolean; label: string; onChange: () => void; size?: number; disabled?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={done} aria-label={label} className={ui.check} onClick={onChange} disabled={disabled}>
      <span className={cx(ui.box, done && ui.boxOn)} style={size === 30 ? undefined : ({ '--box': `${size}px` } as React.CSSProperties)} />
    </button>
  );
}

/** How far something is: a plain bar. (The task on now has its own line: TaskLine.) */
export function Bar({ value, label }: { value: number; label?: string }) {
  const f = Math.max(0, Math.min(1, value || 0));
  const a11y = label ? { role: 'progressbar', 'aria-label': label, 'aria-valuenow': Math.round(f * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 } : { 'aria-hidden': true };
  return (
    <span className={ui.bar} style={{ display: 'block' }} {...a11y}>
      <span style={{ width: `${f * 100}%` }} />
    </span>
  );
}

export function SectionHead({ title, note, action, id }: { title: ReactNode; note?: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className={ui.sectionHead}>
      <Heading id={id}>{title}</Heading>
      {note && <span className={ui.sectionNote}>{note}</span>}
      {action}
    </div>
  );
}

export const Plus = ({ n }: { n: number }) => <span className={ui.points}>+{n.toLocaleString('en-IN')}</span>;
