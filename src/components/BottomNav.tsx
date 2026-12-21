import { NavLink, useLocation } from 'react-router-dom';
import { BookOpen, Gamepad2, LayoutGrid, Menu, ShoppingBag, Sun, type LucideIcon } from 'lucide-react';
import { useLayout, useVocab } from '../theme/themeStore';
import type { Vocabulary } from '../theme/vocabulary';
import styles from './BottomNav.module.css';

type Tab = { to: string; key: keyof Vocabulary['nav']; Icon: LucideIcon };

const TODAY: Tab = { to: '/', key: 'today', Icon: Sun };
const BOOKS: Tab = { to: '/books', key: 'books', Icon: BookOpen };
const GAMES: Tab = { to: '/games', key: 'games', Icon: Gamepad2 };
const TASKS: Tab = { to: '/tasks', key: 'tasks', Icon: LayoutGrid };
const SHOP: Tab = { to: '/shop', key: 'shop', Icon: ShoppingBag };
const MORE: Tab = { to: '/more', key: 'more', Icon: Menu };

/** Vice keeps its five tabs; the other themes put Shop, Achievements, Settings, Time and partner notes under More. */
const FIVE: readonly Tab[] = [TODAY, BOOKS, GAMES, TASKS, SHOP];
const WITH_MORE: readonly Tab[] = [TODAY, TASKS, BOOKS, GAMES, MORE];

/** Routes that live under More, so the More tab stays lit on them. */
export const MORE_ROUTES = ['/more', '/shop', '/achievements', '/settings', '/time', '/partner'];

export function BottomNav() {
  const v = useVocab();
  const layout = useLayout();
  const { pathname } = useLocation();
  const tabs = layout.nav === 'five' ? FIVE : WITH_MORE;
  return (
    <nav className={styles.nav} aria-label="Main">
      {tabs.map(({ to, key, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => (isActive || (to === '/more' && MORE_ROUTES.includes(pathname)) ? `${styles.tab} ${styles.active}` : styles.tab)}
        >
          <Icon size={22} strokeWidth={1.6} aria-hidden />
          <span className={styles.label}>{v.nav[key]}</span>
        </NavLink>
      ))}
    </nav>
  );
}
