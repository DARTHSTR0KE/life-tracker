import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { switchOnlyMine } from '../app/onlyMine';
import { useHoldLink } from '../app/useHold';
import { useVocab } from '../theme/themeStore';
import { Icon, type IconName } from './Icon';
import { PointsPill } from './PageHead';
import { cx } from './kit';
import ui from './ui.module.css';
import css from './BottomNav.module.css';

const PLACES = [
  { to: '/', key: 'today' },
  { to: '/tasks', key: 'tasks' },
  { to: '/us', key: 'us', icon: 'cal' },
  { to: '/shelf', key: 'shelf' },
] as const satisfies readonly { to: string; key: string; icon?: IconName }[];
/** Holding Plans this long hides or shows what is about the two of them. */
const HOLD_PLANS = 1000;
const usePlansHold = () => useHoldLink(() => void switchOnlyMine(), HOLD_PLANS);

/** The pages with the bar: the four places, and everything ahead. */
export const hasBar = (pathname: string): boolean => PLACES.some((p) => p.to === pathname) || pathname === '/us/plans' || (/^\/tasks\/./.test(pathname) && pathname !== '/tasks/new' && pathname !== '/tasks/sort');

/** A page longer than the screen passes under the bar: then it is solid, so no words shine through. */
function useLong(): boolean {
  const [long, setLong] = useState(false);
  useEffect(() => {
    const look = () => setLong(document.documentElement.scrollHeight > window.innerHeight + 4);
    look();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(look);
    watch.observe(document.body);
    return () => watch.disconnect();
  }, []);
  return long;
}

/** The four places and the one button that adds something. */
export function BottomNav() {
  const long = useLong();
  const v = useVocab();
  const navigate = useNavigate();
  const hold = usePlansHold();
  const tab = ({ to, key }: (typeof PLACES)[number]) => (
    <NavLink key={to} to={to} end={to === '/'} {...(key === 'us' ? hold : null)} className={({ isActive }) => cx(css.tab, isActive && css.on)}>
      {({ isActive }) => (
        <>
          <Icon name={key === 'us' ? 'cal' : key} size={25} filled={isActive} />
          <span>{v.nav[key]}</span>
        </>
      )}
    </NavLink>
  );
  return (
    <nav className={cx(ui.glass, css.bar, long && css.long)} aria-label="Main" data-bar data-under>
      {PLACES.slice(0, 2).map(tab)}
      <button type="button" className={cx(ui.btn, ui.primary, css.plus)} onClick={() => navigate('/tasks/new')} aria-label={v.newTask}>
        <Icon name="plus" size={24} />
      </button>
      {PLACES.slice(2).map(tab)}
    </nav>
  );
}

/** On the laptop: the same four at the top in the middle, his points and "Add a task" at the right. */
export function TopNav() {
  const v = useVocab();
  const navigate = useNavigate();
  const hold = usePlansHold();
  return (
    <div className={css.top} data-menu>
      <nav className={cx(ui.glass, css.places)} aria-label="Main">
        {PLACES.map(({ to, key }) => (
          <NavLink key={to} to={to} end={to === '/'} {...(key === 'us' ? hold : null)} className={({ isActive }) => cx(ui.btn, css.place, isActive && ui.primary)}>
            {v.nav[key]}
          </NavLink>
        ))}
      </nav>
      <div className={css.right}>
        <PointsPill className={css.points} />
        <button type="button" className={cx(ui.btn, ui.primary, css.add)} onClick={() => navigate('/tasks/new')}>
          <Icon name="plus" size={20} />
          <span>Add a task</span>
        </button>
      </div>
    </div>
  );
}
