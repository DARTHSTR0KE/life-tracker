// The top of a page: its title in the big letters of the world, a line under it, his points.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useBalances } from '../data/hooks';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { Fit } from './Fit';
import { Icon } from './Icon';
import { cx, IconBtn } from './kit';
import ui from './ui.module.css';
import css from './PageHead.module.css';

/** Under a title: plain, on a yellow label, or behind a small diamond. */
export const SubLine = ({ children }: { children: ReactNode }) => <p className={css.sub}>{children}</p>;

export function PointsPill({ className }: { className?: string }) {
  const v = useVocab();
  const theme = useThemeStore((s) => s.theme);
  const { pts } = useBalances();
  const n = pts.toLocaleString('en-IN');
  return (
    <Link to="/me" className={cx(css.points, className)} aria-label={`${n} ${v.pointsLong}. Open your page`}>
      <span className={ui.glass}>
        <i>
          <Icon name={`points_${theme}`} size={17} />
        </i>
        {n}
      </span>
    </Link>
  );
}

/** back: an arrow at the top right, on every page that is not one of the four places. */
export function PageHead({ title, sub, back, right, points }: { title: ReactNode; sub?: ReactNode; back?: string | (() => void); right?: ReactNode; points?: boolean }) {
  return (
    <header className={css.head} data-page-head>
      <div className={css.top}>
        <h1 className={cx(ui.h, ui.screen, css.title)}>
          <Fit>{title}</Fit>
        </h1>
        {right ?? (points ? <PointsPill /> : null)}
        {back && <IconBtn icon="back" label="Back" className={css.back} {...(typeof back === 'string' ? { to: back } : { onClick: back })} />}
      </div>
      {sub && <SubLine>{sub}</SubLine>}
    </header>
  );
}

/** The same on the laptop: at the left of the menu. */
export function WideHead({ title, sub, back, under }: { title: ReactNode; sub?: ReactNode; /** A quiet choice below the line. */ under?: ReactNode; back?: string | (() => void) }) {
  return (
    <header className={css.wide} data-page-head>
      {back && <IconBtn icon="back" label="Back" className={css.wideBack} {...(typeof back === 'string' ? { to: back } : { onClick: back })} />}
      <div>
        <h1 className={cx(ui.h, ui.screen)}>
          <Fit>{title}</Fit>
        </h1>
        {sub && <SubLine>{sub}</SubLine>}
        {under}
      </div>
    </header>
  );
}
