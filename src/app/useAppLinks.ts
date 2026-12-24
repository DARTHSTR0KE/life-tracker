import { useEffect, useRef } from 'react';
import { routeFromDeepLink } from '../platform/native';
import { onNotificationTap } from '../platform/notifications';

/** The launch link (the widget or shortcut that opened the app) is used once per app start. */
let launchUsed = false;

/** For tests: as if the app had just started. */
export function resetLaunchLink() {
  launchUsed = false;
}

/**
 * Widget and shortcut links (`lifetracker://…`), notification taps and the back button.
 *
 * `navigate` is kept in a ref and the listeners are set up once: with HashRouter, useNavigate
 * returns a new function on every route change, and re-running this effect used to read the same
 * launch link again and send you back to it (a widget tap trapped you on Today).
 */
export function useAppLinks(navigate: (to: string) => void) {
  const nav = useRef(navigate);
  nav.current = navigate;

  useEffect(() => {
    const offs: (() => void)[] = [];
    let cancelled = false;
    const go = (url: string) => {
      const route = routeFromDeepLink(url);
      if (route) nav.current(route);
    };
    void import('@capacitor/app').then(async ({ App }) => {
      if (!launchUsed) {
        const launch = await App.getLaunchUrl();
        // Marked used only when acted on (a cancelled first mount must not use it up).
        if (!cancelled && !launchUsed) {
          launchUsed = true;
          if (launch?.url) go(launch.url);
        }
      }
      const a = await App.addListener('appUrlOpen', (e) => go(e.url));
      const b = await App.addListener('backButton', (e) => {
        const atHome = location.hash === '' || location.hash === '#/' || location.hash === '#';
        if (e.canGoBack && !atHome) history.back();
        else void App.minimizeApp();
      });
      if (cancelled) {
        void a.remove();
        void b.remove();
      } else offs.push(() => void a.remove(), () => void b.remove());
    });
    offs.push(onNotificationTap((route) => nav.current(route)));
    return () => {
      cancelled = true;
      offs.forEach((off) => off());
    };
  }, []);
}
