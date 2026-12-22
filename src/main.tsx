import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/anton/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/rajdhani/700.css';
import '@fontsource/saira/700.css';
import './theme/tokens.css';
import './theme/base.css';
import { App } from './app/App';
import { applyTheme, useThemeStore } from './theme/themeStore';
import { warmUp } from './data/reads';
import { bootSync, relayLocalWrites } from './data/sync/syncStore';
import { isDesktop, isPanelWindow } from './platform/desktop';
import { watchProblems } from './platform/problems';

// Set the theme before first paint so there is no flash of the wrong one.
applyTheme(useThemeStore.getState().theme);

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
  void Promise.all([import('./data/demo'), import('./data/specialDaysRepo'), import('./data/db')]).then(([{ seedCalendar, seedDemo, seedPlans }, { addSpecialDay }, { db }]) => {
    (window as unknown as { __lt: unknown }).__lt = { seedCalendar, seedDemo, seedPlans, addSpecialDay, db };
  });
}
