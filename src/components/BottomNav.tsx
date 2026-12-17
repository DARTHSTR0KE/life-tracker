import { NavLink } from 'react-router-dom';
import { BookOpen, Gamepad2, LayoutGrid, ShoppingBag, Sun, type LucideIcon } from 'lucide-react';
import { useVocab } from '../theme/themeStore';
import type { Vocabulary } from '../theme/vocabulary';
import styles from './BottomNav.module.css';

const TABS: { to: string; key: keyof Vocabulary['nav']; Icon: LucideIcon }[] = [
  { to: '/', key: 'today', Icon: Sun },
  { to: '/books', key: 'books', Icon: BookOpen },
  { to: '/games', key: 'games', Icon: Gamepad2 },
  { to: '/tasks', key: 'tasks', Icon: LayoutGrid },
  { to: '/shop', key: 'shop', Icon: ShoppingBag },
];

export function BottomNav() {
  const v = useVocab();
  return (
    <nav className={styles.nav} aria-label="Main">
      {TABS.map(({ to, key, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => (isActive ? `${styles.tab} ${styles.active}` : styles.tab)}
        >
          <Icon size={22} strokeWidth={1.6} aria-hidden />
          <span className={styles.label}>{v.nav[key]}</span>
        </NavLink>
      ))}
    </nav>
  );
}
