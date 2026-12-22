import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/anton/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/rajdhani/500.css';
import '@fontsource/rajdhani/600.css';
import '@fontsource/rajdhani/700.css';
import '@fontsource/saira/500.css';
import '@fontsource/saira/700.css';
import '@fontsource/zilla-slab/600.css';
import '@fontsource/zilla-slab/700.css';
import '@fontsource/lora/400.css';
import '@fontsource/lora/600.css';
import '@fontsource/lora/400-italic.css';
import './theme/base.css';
import './theme/vice.css';
import './theme/firstlight.css';
import './theme/skyline.css';
import './theme/frontier.css';
import './theme/variants.css';
import { App } from './app/App';
import { applyTheme, useThemeStore } from './theme/themeStore';
import { bootSync, relayLocalWrites } from './data/sync/syncStore';
import { isDesktop, isPanelWindow } from './platform/desktop';

// Set the theme before first paint so there is no flash of the wrong one.
applyTheme(useThemeStore.getState().theme);

// Restore the sign-in and keep data syncing (no-op if Supabase isn't configured). In the Windows
// app only the main window syncs; the floating panel hands its writes to it.
if (isDesktop() && isPanelWindow()) relayLocalWrites();
else bootSync();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.DEV) {
  // Dev-only hook used by the screenshot checks (e2e/) to fill the app with demo data.
  void Promise.all([import('./data/demo'), import('./data/specialDaysRepo')]).then(([{ seedDemo }, { addSpecialDay }]) => {
    (window as unknown as { __lt: unknown }).__lt = { seedDemo, addSpecialDay };
  });
}
