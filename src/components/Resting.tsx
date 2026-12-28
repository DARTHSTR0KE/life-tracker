// An empty list: Ro resting, and one line (docs/FEATURE-ROUND-4.md § 19).
import type { ReactNode } from 'react';
import { roundArt } from '../scenes/pictures';
import { useLight } from '../theme/light';
import { useThemeStore } from '../theme/themeStore';
import { cx } from './kit';
import css from './resting.module.css';

export function Resting({ children, className }: { children: ReactNode; className?: string }) {
  const theme = useThemeStore((s) => s.theme);
  const light = useLight();
  return (
    <div className={cx(css.resting, className)}>
      <img src={roundArt('rest', theme, light)} alt="" draggable={false} />
      <p>{children}</p>
    </div>
  );
}
