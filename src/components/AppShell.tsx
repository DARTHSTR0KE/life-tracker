import { Outlet } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { FocusBar } from './FocusBar';
import { RewardToast } from './RewardToast';
import { UnlockMoment } from './UnlockMoment';
import styles from './AppShell.module.css';

export function AppShell() {
  return (
    <div className={styles.shell}>
      <main className={styles.main}>
        <Outlet />
      </main>
      <FocusBar />
      <RewardToast />
      <UnlockMoment />
      <BottomNav />
    </div>
  );
}
