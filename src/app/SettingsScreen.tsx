import { useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PartBoundary } from '../components/ErrorBoundary';
import type { IconName } from '../components/Icon';
import { cx } from '../components/kit';
import { Card, ListPage } from '../components/Page';
import { WideHead } from '../components/PageHead';
import { GoRow } from '../components/rows';
import ui from '../components/ui.module.css';
import { useCalendars, useSettings } from '../data/hooks';
import { DEFAULT_SETTINGS } from '../data/settings';
import { useSync } from '../data/sync/syncStore';
import { isDesktop } from '../platform/desktop';
import { requestHealthAccess } from '../platform/health';
import { isAndroid } from '../platform/native';
import { requestNotificationPermission } from '../platform/notifications';
import { isShown } from '../rules/calendar';
import { HABITS } from '../rules/habits';
import { inWords } from '../rules/words';
import { usePicture } from '../scenes/backdrop';
import { useThemeStore, useVocab } from '../theme/themeStore';
import { useWide } from '../theme/useWide';
import { vocabulary } from '../theme/vocabulary';
import { AccountSheet } from './AccountSheet';
import { AccountPage } from './settings/AccountPage';
import { AboutPage, BackupPage, ProblemPage } from './settings/BottomPages';
import { CalendarPage, useCalendarAccess } from './settings/CalendarPage';
import { DevicePage } from './settings/DevicePage';
import { FreshPage } from './settings/FreshPage';
import { HabitsPage } from './settings/HabitsPage';
import { LookPage } from './settings/LookPage';
import { MyDayPage } from './settings/MyDayPage';
import { BEHIND, MENU, OLD_GROUPS, pageTo, type PageId } from './settings/pages';
import { ReachPage } from './settings/ReachPage';
import { RemindersPage } from './settings/RemindersPage';
import { usePhoneState } from './settings/usePhoneState';
import { useWatchStatus, WatchPage } from './settings/WatchPage';
import { PickRow } from './settings/parts';
import { switchOnlyMine } from './onlyMine';
import { useOnlyMine } from '../data/onlyMine';
import { now } from '../data/base';
import { untilWords, type OnlyMine } from '../rules/onlyMine';
import css from './settings/settings.module.css';
import { time12 } from '../rules/clock12';

const PAGES: Record<PageId, () => ReactNode> = { account: AccountPage, look: LookPage, day: MyDayPage, habits: HabitsPage, reminders: RemindersPage, calendar: CalendarPage, device: DevicePage, watch: WatchPage, reach: ReachPage, backup: BackupPage, problem: ProblemPage, about: AboutPage, fresh: FreshPage };
const isPage = (id: string | undefined): id is PageId => !!id && Object.hasOwn(PAGES, id);
const behind = (id: PageId) => BEHIND.some((b) => b.id === id);

const deviceName = () => (isAndroid() ? 'This phone' : isDesktop() ? 'This laptop' : 'This browser');
const menuName = (id: PageId) => (id === 'device' ? deviceName() : MENU.find((m) => m.id === id)!.title);
const titleOf = (id: PageId) => (id === 'reminders' ? 'Reminders' : id === 'fresh' ? 'Start fresh' : (BEHIND.find((p) => p.id === id)?.title ?? menuName(id)));

/** What each page is set to now, in a few words. */
function useValues(): Partial<Record<PageId, string>> {
  const st = useSettings();
  const theme = useThemeStore((s) => s.theme);
  const calendars = useCalendars()?.calendars.filter((c) => isShown(c, st.calendar.show)).length;
  const { st: watch } = useWatchStatus();
  return {
    look: vocabulary[theme].themeName,
    day: st.myDay ? `${time12(st.myDay.wake)} to ${time12(st.myDay.sleep)}` : 'Not said yet',
    habits: `${HABITS.length} habits`,
    reminders: st.asks.on ? `${inWords(st.asks.max)} a day` : 'Off',
    calendar: calendars === undefined ? '' : calendars ? `${calendars} on` : 'None on',
    watch: watch?.watch ? (watch.near ? 'Connected' : 'Not near') : '',
  };
}
/** The line under a page's title. */
function useSub(id: PageId): string {
  const values = useValues();
  const { asks } = useSettings();
  const { email } = useSync();
  const { access } = useCalendarAccess();
  const v = useVocab();
  switch (id) {
    case 'look':
      return v.themeName;
    case 'day':
      return 'Everything follows these hours';
    case 'habits':
      return values.habits!;
    case 'reminders':
      return asks.on ? `${inWords(asks.max)} a day at most` : 'Quiet';
    case 'calendar':
      return access?.write ? 'Shows your events, adds your plans' : 'Read only';
    case 'device':
      return email ? 'Signed in' : 'Not signed in';
    case 'watch':
      return values.watch || 'On your wrist';
    default:
      return 'Settings';
  }
}

/** Only when something needs him: one line, the most important one. */
function NeedsYou() {
  const { status } = useSync();
  const settings = useSettings();
  const { health, setHealth, notify, setNotify } = usePhoneState();
  const navigate = useNavigate();
  const [signingIn, setSigningIn] = useState(false);
  const need: { icon: IconName; text: string; action: string; go: () => void } | null =
    status === 'signed-out'
      ? { icon: 'lock', text: 'Sign in, so your phone, laptop and watch show the same day', action: 'Sign in', go: () => setSigningIn(true) }
      : status === 'error'
        ? { icon: 'cloud', text: 'Syncing isn’t working right now', action: 'Look', go: () => navigate(pageTo('account')) }
        : notify === 'prompt'
          ? { icon: 'bell', text: 'Reminders need your permission', action: 'Allow', go: async () => setNotify(await requestNotificationPermission()) }
          : notify === 'denied'
            ? { icon: 'bell', text: 'Reminders are turned off', action: 'Look', go: () => navigate(pageTo('device')) }
            : health?.kind === 'denied'
              ? { icon: 'steps', text: 'Steps need your permission', action: 'Allow', go: async () => setHealth(await requestHealthAccess()) }
              : settings.myDay === null && settings !== DEFAULT_SETTINGS
                ? { icon: 'sun', text: 'When are you up, at work and asleep?', action: 'Say', go: () => navigate(pageTo('day')) }
                : null;
  return (
    <>
      {need && (
        <Card label="This needs you">
          <GoRow icon={need.icon} title={need.text} note={<b className={css.act}>{need.action}</b>} onClick={need.go} plain />
        </Card>
      )}
      <AccountSheet open={signingIn} onClose={() => setSigningIn(false)} />
    </>
  );
}

const Fresh = ({ current }: { current?: boolean }) => <GoRow icon="again" title="Start fresh" to={pageTo('fresh')} current={current} />;

const MINE: { value: OnlyMine; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'half', label: 'For 30 minutes' },
  { value: 'hour', label: 'For 1 hour' },
  { value: 'tomorrow', label: 'Until tomorrow' },
];
/** For showing the app to someone: everything about the two of them is out of sight, on this device. */
function Mine() {
  const until = useOnlyMine((s) => s.until);
  const words = until === null ? '' : untilWords(until, now().getTime());
  const options: { value: OnlyMine | 'on'; label: string }[] = until === null ? MINE : [{ value: 'on', label: `U${words.slice(1)}` }, ...MINE];
  return (
    <PickRow label="Only my own things" hint={until === null ? 'For when you show the app to someone. Quick way: hold Plans for a second.' : undefined} value={until === null ? 'off' : 'on'} options={options} onChange={(m) => m !== 'on' && void switchOnlyMine(m)} />
  );
}

/** The eight pages, each with what it is set to now. */
function Menu() {
  const values = useValues();
  return (
    <Card label="Settings">
      <nav aria-label="Settings">
        {MENU.map((m) => (
          <GoRow key={m.id} tall icon={m.id === 'device' && !isAndroid() ? 'laptop' : m.icon} title={menuName(m.id)} note={values[m.id]} to={pageTo(m.id)} />
        ))}
        <hr className={css.rule} />
        <Mine />
        <Fresh />
        <p className={css.under}>Keeps your books, games and special days. Asks twice.</p>
      </nav>
    </Card>
  );
}

/** Every page has its own error boundary, so a broken one never hides the rest. */
const Page = ({ id }: { id: PageId }) => {
  const Part = PAGES[id];
  return (
    <PartBoundary key={id} label={titleOf(id)}>
      <Part />
    </PartBoundary>
  );
};

/** Settings: the list, and eight short pages. On the laptop the list stays on the left. */
export function SettingsScreen() {
  const wide = useWide();
  const { page } = useParams();
  const [params] = useSearchParams();
  // Links from before Phase 9: ?go=focus.
  const old = OLD_GROUPS[params.get('go') ?? ''];
  if (old) return <Navigate to={old} replace />;
  if (page && !isPage(page)) return <Navigate to="/me/settings" replace />;
  if (page === 'fresh') return <FreshPage />;
  if (wide) return <WideSettings id={isPage(page) ? page : 'look'} />;
  return isPage(page) ? <PhonePage id={page} /> : (
    <ListPage title="Settings" back="/me" picture="home" blur>
      <PartBoundary label="What needs you">
        <NeedsYou />
      </PartBoundary>
      <PartBoundary label="Settings">
        <Menu />
      </PartBoundary>
    </ListPage>
  );
}
const PhonePage = ({ id }: { id: PageId }) => (
  <ListPage key={id} title={titleOf(id)} sub={useSub(id)} back={behind(id) ? pageTo('device') : '/me/settings'} picture="home" blur>
    <Page id={id} />
  </ListPage>
);

function WideSettings({ id }: { id: PageId }) {
  usePicture('home', { blur: true });
  return (
    <div className={css.wide}>
      <WideHead title="Settings" sub="Same settings on every device" />
      <div className={css.cols}>
        <nav className={cx(ui.glass, css.menu)} aria-label="Settings">
          {MENU.map((m) => (
            <GoRow key={m.id} plain icon={m.id === 'device' && !isAndroid() ? 'laptop' : m.icon} title={menuName(m.id)} to={pageTo(m.id)} current={m.id === id || (m.id === 'device' && behind(id))} />
          ))}
          <hr className={css.rule} />
          <Mine />
          <GoRow plain icon="again" title="Start fresh" to={pageTo('fresh')} />
        </nav>
        <section key={id} className={css.pane} aria-label={titleOf(id)}>
          <NeedsYou />
          {behind(id) && <h2 className={css.paneTitle}>{titleOf(id)}</h2>}
          <Page id={id} />
        </section>
      </div>
    </div>
  );
}
