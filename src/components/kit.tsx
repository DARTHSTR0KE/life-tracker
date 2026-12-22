// The small shared parts every screen is made of. One look per theme comes from tokens.css.
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Link } from 'react-router-dom';
import { useThemeStore } from '../theme/themeStore';
import { Icon, type IconName } from './Icon';
import ui from './ui.module.css';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Size = 'hero' | 'screen' | 'title' | 'section';
/** A headline in the theme's font. */
export function Heading({ as: As = 'h2', size = 'section', className, children, id }: { as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'; size?: Size; className?: string; children: ReactNode; id?: string }) {
  return (
    <As id={id} className={cx(ui.h, ui[size], className)}>
      {children}
    </As>
  );
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: IconName;
  ghost?: boolean;
  block?: boolean;
  size?: 'mid' | 'lg';
  /** Makes it a link. */
  to?: string;
  ref?: Ref<HTMLButtonElement>;
}
export function Btn({ icon, ghost, block, size, to, className, children, ...rest }: BtnProps) {
  const cls = cx(ui.btn, !ghost && ui.primary, block && ui.block, size && ui[size], className);
  const inner = (
    <>
      {icon && <Icon name={icon} size={20} weight={2.4} />}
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

export function TextLink({ to, onClick, quiet, children, label }: { to?: string; onClick?: () => void; quiet?: boolean; children: ReactNode; label?: string }) {
  const cls = cx(ui.link, quiet && ui.quiet);
  return to ? (
    <Link to={to} className={cls} aria-label={label}>
      {children}
    </Link>
  ) : (
    <button type="button" className={cls} onClick={onClick} aria-label={label}>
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
export function Tick({ done, label, onChange, size = 28, disabled }: { done: boolean; label: string; onChange: () => void; size?: number; disabled?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={done} aria-label={label} className={ui.check} onClick={onChange} disabled={disabled}>
      <span className={cx(ui.box, done && ui.boxOn)} style={{ '--box': `${size}px` } as React.CSSProperties}>
        {done && <Icon name="tick" size={size - 10} weight={3.4} />}
      </span>
    </button>
  );
}

/** Progress: a round bar, ten blocks or a thin line, by theme. */
export function Bar({ value, label }: { value: number; label?: string }) {
  const blocks = useThemeStore((s) => s.theme) === 'skyline';
  const f = Math.max(0, Math.min(1, value || 0));
  const a11y = label ? { role: 'progressbar', 'aria-label': label, 'aria-valuenow': Math.round(f * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 } : { 'aria-hidden': true };
  if (blocks)
    return (
      <span className={ui.blocks} {...a11y}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={i < Math.round(f * 10) || (i === 0 && f > 0) ? ui.on : undefined} />
        ))}
      </span>
    );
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
