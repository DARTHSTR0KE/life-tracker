import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme/fonts.css';
import './theme/tokens.css';
import './theme/base.css';
import { App } from './app/App';
import { lightAt } from './rules/sun';
import { applyTheme, useThemeStore } from './theme/themeStore';
import { warmUp } from './data/reads';
import { bootSync, relayLocalWrites } from './data/sync/syncStore';
import { isDesktop, isPanelWindow } from './platform/desktop';
import { watchProblems } from './platform/problems';

// Set the theme before first paint so there is no flash of the wrong one.
const look = useThemeStore.getState();
applyTheme(look.theme, lightAt(Date.now(), look.light), look.big);

// Restore the sign-in and keep data syncing (no-op if Supabase isn't configured). In the Windows
// app only the main window syncs; the floating panel hands its writes to it.
if (isDesktop() && isPanelWindow()) relayLocalWrites();
else bootSync();

watchProblems();

const root = createRoot(document.getElementById('root')!);
void warmUp().then(() =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);

if (import.meta.env.DEV) {
  // Dev-only hook used by the screenshot checks (e2e/) to fill the app with demo data.
  void Promise.all([import('./data/demo'), import('./data/specialDaysRepo'), import('./data/db'), import('./data/tasksRepo')]).then(([{ seedCalendar, seedDemo, seedPlans }, { addSpecialDay }, { db }, { addTask }]) => {
    (window as unknown as { __lt: unknown }).__lt = { seedCalendar, seedDemo, seedPlans, addSpecialDay, addTask, db };
  });
}
