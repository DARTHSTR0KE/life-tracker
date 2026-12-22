import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './ErrorBoundary';
import { BottomNav } from './BottomNav';
import { FocusBar } from './FocusBar';
import { RewardToast } from './RewardToast';
import { UnlockMoment } from './UnlockMoment';
import { MomentScene } from './MomentScene';
import styles from './AppShell.module.css';

export function AppShell() {
  const { pathname } = useLocation();
  return (
    <div className={styles.shell}>
      <main className={styles.main}>
        {/* Keyed by route so a broken screen recovers when you go elsewhere. */}
        <ErrorBoundary key={pathname}>
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <FocusBar />
      <RewardToast />
      <MomentScene />
      <UnlockMoment />
      <BottomNav />
    </div>
  );
}
