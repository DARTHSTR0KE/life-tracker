import { NavLink } from 'react-router-dom';
import { Face } from '../characters/Person';
import { useVocab } from '../theme/themeStore';
import { Icon, type IconName } from './Icon';
import { cx } from './kit';
import css from './BottomNav.module.css';

const TABS = [
  { to: '/', key: 'today' },
  { to: '/tasks', key: 'tasks' },
  { to: '/shelf', key: 'shelf' },
  { to: '/us', key: 'us' },
  { to: '/me', key: 'me' },
] as const satisfies readonly { to: string; key: IconName }[];

/** The five places: along the bottom on the phone, down the left side on the laptop. */
export function BottomNav({ side = false }: { side?: boolean }) {
  const v = useVocab();
  return (
    <nav className={side ? css.side : css.nav} aria-label="Main">
      {side && (
        <span className={css.face}>
          <Face size={44} />
        </span>
      )}
      {TABS.map(({ to, key }) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx(css.tab, isActive && css.on)}>
          {({ isActive }) => (
            <>
              <Icon name={key} weight={isActive ? 2.3 : 2} />
              <span className={css.label}>{v.nav[key]}</span>
            </>
          )}
        </NavLink>
      ))}
      {side && (
        <NavLink to="/me/settings" className={css.gear} aria-label="Settings">
          <Icon name="gear" />
        </NavLink>
      )}
    </nav>
  );
}
