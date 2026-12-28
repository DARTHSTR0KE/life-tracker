import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { OneTaskSheet } from '../app/tasks/OneTask';
import { PlayAsk } from '../app/shelf/GamePage';
import { WhenAsk } from '../app/WhenSheet';
import { TreatAsk } from '../app/TreatAsk';
import { WhyAsk } from '../app/WhySlipped';
import { AskCorner } from '../app/mentor/AppAsk';
import { CommandBox } from '../app/CommandBox';
import { useWide } from '../theme/useWide';
import { BottomNav, hasBar, TopNav } from './BottomNav';
import { ErrorBoundary } from './ErrorBoundary';
import { cx } from './kit';
import { LiveChips } from './LiveChips';
import { SecretCard } from './SecretCard';
import { Toast } from './Toast';
import { UnlockMoment } from './UnlockMoment';
import css from './AppShell.module.css';

/** The four places with their bar (phone) or their menu at the top (laptop). */
export function AppShell() {
  const { pathname } = useLocation();
  const wide = useWide();
  return (
    <div className={cx(css.shell, wide && css.wide)}>
      <main className={css.main} data-under>
        {/* Keyed by route so a broken screen recovers when you go elsewhere. */}
        <ErrorBoundary key={pathname}>
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <LiveChips />
      {wide ? <TopNav /> : hasBar(pathname) && <BottomNav />}
      <Overlays />
      {wide && <OneTaskSheet />}
      {wide && <AskCorner path={pathname} />}
      {wide && <CommandBox />}
    </div>
  );
}

/** Full-screen moments without tabs: the clock, a date day, movie night. */
export function FullShell() {
  const { pathname } = useLocation();
  const wide = useWide();
  return (
    <main className={cx(css.full, wide && css.fullWide)}>
      <ErrorBoundary key={pathname}>
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </ErrorBoundary>
      <Overlays />
    </main>
  );
}

const Overlays = () => (
  <>
    <PlayAsk />
    <WhenAsk />
    <WhyAsk />
    <TreatAsk />
    <Toast />
    <SecretCard />
    <UnlockMoment />
  </>
);
