import { useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PartBoundary } from '../components/ErrorBoundary';
import { Icon, type IconName } from '../components/Icon';
import { cx, Heading, TextLink } from '../components/kit';
import { ScreenHeader } from '../components/ScreenHeader';
import ui from '../components/ui.module.css';
import { useCalendars, useSettings } from '../data/hooks';
import { isShown } from '../rules/calendar';
import { useSync } from '../data/sync/syncStore';
import { isDesktop } from '../platform/desktop';
import { requestHealthAccess } from '../platform/health';
import { isAndroid } from '../platform/native';
import { requestNotificationPermission } from '../platform/notifications';
import { plainTime } from '../rules/myDay';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { useWide } from '../theme/useWide';
import { vocabulary } from '../theme/vocabulary';
import { AccountSheet } from './AccountSheet';
import { AccountPage, AccountStrip } from './settings/AccountPage';
import { AboutPage, BackupPage, ProblemPage } from './settings/BottomPages';
import { CalendarPage } from './settings/CalendarPage';
import { DevicePage } from './settings/DevicePage';
import { FreshPage } from './settings/FreshPage';
import { HabitsPage } from './settings/HabitsPage';
import { LookPage } from './settings/LookPage';
import { MyDayPage } from './settings/MyDayPage';
import { BOTTOM, MENU, OLD_GROUPS, pageTo, type PageId } from './settings/pages';
import { NUDGES, RemindersPage } from './settings/RemindersPage';
import { usePhoneState } from './settings/usePhoneState';
import { useWorld } from './useWorld';
import { WorldScene } from './WorldScene';
import { WatchPage } from './settings/WatchPage';
import css from './settings/settings.module.css';

const PAGES: Partial<Record<PageId, () => ReactNode>> = { account: AccountPage, look: LookPage, day: MyDayPage, habits: HabitsPage, reminders: RemindersPage, calendar: CalendarPage, device: DevicePage, watch: WatchPage, backup: BackupPage, problem: ProblemPage, about: AboutPage, fresh: FreshPage };
/** The watch hangs on the phone, so the laptop doesn't show it. */
const here = (id: PageId) => isAndroid() || !MENU.some((m) => m.id === id && m.on === 'phone');
const isPage = (id: string | undefined): id is PageId => !!id && Object.hasOwn(PAGES, id) && here(id as PageId);

const deviceName = () => (isAndroid() ? 'This phone' : isDesktop() ? 'This laptop' : 'This browser');
const titleOf = (id: PageId) => (id === 'account' ? 'Account' : id === 'device' ? deviceName() : id === 'fresh' ? 'Start fresh' : [...MENU, ...BOTTOM].find((p) => p.id === id)!.title);

/** What each page is set to now, in a few words. */
function useValues(): Partial<Record<PageId, string>> {
  const st = useSettings();
  const theme = useThemeStore((s) => s.theme);
  const calendars = useCalendars()?.calendars.filter((c) => isShown(c, st.calendar.show)).length;
  return {
    look: vocabulary[theme].themeName,
    day: st.myDay ? `${plainTime(st.myDay.wake)} to ${plainTime(st.myDay.sleep)}` : 'Wake, work and sleep',
    habits: `${st.targets.steps.toLocaleString('en-IN')} steps, ${st.targets.pages} pages`,
    reminders: `${NUDGES[st.nudgeStyle]}${st.quietAsleep ? `, quiet after ${plainTime(st.quietHours.start)}` : ''}`,
    calendar: calendars === undefined ? 'Google Calendar' : calendars ? `${calendars} shown` : 'None shown',
    device: isAndroid() ? 'Widgets, app icon, permissions' : isDesktop() ? 'Starts with Windows, floating panel' : 'Quick note',
    watch: 'Round trip face, plans',
  };
}

function Menu({ on }: { on: PageId | null }) {
  const values = useValues();
  return (
    <nav className={css.menu} aria-label="Settings">
      {MENU.filter((m) => here(m.id)).map((m) => (
        <Link key={m.id} to={pageTo(m.id)} className={cx(ui.big, css.menuRow, on === m.id && css.menuOn)} aria-current={on === m.id ? 'page' : undefined}>
          <span className={cx(ui.small, css.menuIcon)}>
            <Icon name={m.id === 'device' && !isAndroid() ? 'laptop' : m.icon} size={22} />
          </span>
          <span className={ui.grow}>
            <span className={css.menuName}>{titleOf(m.id)}</span>
            <span className={cx(ui.cut, css.menuValue)}>{values[m.id]}</span>
          </span>
          <Icon name="chev" size={18} />
        </Link>
      ))}
    </nav>
  );
}

/** One line, only when something needs him. The most important one. */
function NeedsYou() {
  const { status } = useSync();
  const { health, setHealth, notify, setNotify } = usePhoneState();
  const navigate = useNavigate();
  const [signingIn, setSigningIn] = useState(false);
  const need: { icon: IconName; text: string; action: string; go: () => void } | null =
    status === 'signed-out'
      ? { icon: 'lock', text: 'Sign in to sync your things', action: 'Sign in', go: () => setSigningIn(true) }
      : status === 'error'
        ? { icon: 'clock', text: 'Syncing isn’t working right now', action: 'Look', go: () => navigate(pageTo('account')) }
        : notify === 'prompt'
          ? { icon: 'bell', text: 'Reminders need your permission', action: 'Allow', go: async () => setNotify(await requestNotificationPermission()) }
          : notify === 'denied'
            ? { icon: 'bell', text: 'Reminders are turned off', action: 'Look', go: () => navigate(pageTo('device')) }
            : health?.kind === 'denied'
              ? { icon: 'steps', text: 'Steps need your permission', action: 'Allow', go: async () => setHealth(await requestHealthAccess()) }
              : null;
  return (
    <>
      {need && (
        <button type="button" className={cx(ui.big, css.need)} onClick={need.go}>
          <Icon name={need.icon} size={20} />
          <span className={ui.grow}>{need.text}</span>
          <b>{need.action}</b>
        </button>
      )}
      <AccountSheet open={signingIn} onClose={() => setSigningIn(false)} />
    </>
  );
}

/** Every part has its own error boundary, so a broken one never hides the rest (Account above all). */
function FrontPage({ on }: { on: PageId | null }) {
  return (
    <>
      <PartBoundary label="Account">
        <AccountStrip on={on === 'account'} />
      </PartBoundary>
      <PartBoundary label="What needs you">
        <NeedsYou />
      </PartBoundary>
      <PartBoundary label="Settings">
        <Menu on={on} />
      </PartBoundary>
      <div className={css.bottom}>
        {BOTTOM.map((b) => (
          <TextLink key={b.id} to={pageTo(b.id)}>
            {b.title}
          </TextLink>
        ))}
      </div>
    </>
  );
}

const Page = ({ id }: { id: PageId }) => {
  const Part = PAGES[id]!;
  return (
    <PartBoundary key={id} label={titleOf(id)}>
      <Part />
    </PartBoundary>
  );
};

/** Settings: a short front page and small pages. On the laptop the list stays on the left. */
export function SettingsScreen() {
  const v = useVocab();
  const wide = useWide();
  const { page } = useParams();
  const [params] = useSearchParams();
  // Links from before Phase 9: ?go=focus.
  const old = OLD_GROUPS[params.get('go') ?? ''];
  if (old) return <Navigate to={old} replace />;
  if (page && !isPage(page)) return <Navigate to="/me/settings" replace />;
  if (wide) return <WideSettings id={isPage(page) ? page : 'look'} title={v.titles.settings} />;
  return isPage(page) ? (
    <div className={css.sub}>
      <ScreenHeader title={titleOf(page)} backTo={page === 'fresh' ? pageTo('about') : '/me/settings'} />
      <div className={css.page}>
        <Page id={page} />
      </div>
    </div>
  ) : (
    <div className={css.front}>
      <ScreenHeader title={v.titles.settings} />
      <div className={css.frontList}>
        <FrontPage on={null} />
      </div>
    </div>
  );
}

function WideSettings({ id, title }: { id: PageId; title: string }) {
  const world = useWorld();
  return (
    <div className={css.wide}>
      <aside className={css.list}>
        <Heading as="h1" size="screen" className={css.listTitle}>
          {title}
        </Heading>
        <FrontPage on={id} />
      </aside>
      <section className={css.pane} aria-label={titleOf(id)}>
        <Heading size="screen" className={css.paneTitle}>
          {titleOf(id)}
        </Heading>
        <div className={css.paneBody}>
          <Page id={id} />
        </div>
        {/* The long page has no room for it. */}
        {id !== 'fresh' && (
          <PartBoundary label="Picture">
            <div className={css.paneScene} aria-hidden>
              <WorldScene world={world} activity={world.activity === 'read' ? 'read' : world.activity === 'sleep' ? 'sleep' : 'game'} quiet />
            </div>
          </PartBoundary>
        )}
      </section>
    </div>
  );
}
