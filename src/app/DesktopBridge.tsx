import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isDesktop, isPanelWindow, onDesktopEvent, setAutostart } from '../platform/desktop';

const AUTOSTART_KEY = 'lt-autostart-set';

/** Start with Windows is on by default: switch it on once, on the first run. Settings > Desktop can turn it off. */
async function defaultAutostartOn(): Promise<void> {
  try {
    if (localStorage.getItem(AUTOSTART_KEY)) return;
    await setAutostart(true);
    localStorage.setItem(AUTOSTART_KEY, '1');
  } catch {
    /* try again next start */
  }
}

/** Main window of the Windows app: follow navigation requests from the panel (e.g. "Break it up"). */
export function DesktopBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    if (isDesktop() && !isPanelWindow()) void defaultAutostartOn();
  }, []);
  useEffect(() => {
    if (isPanelWindow()) return;
    return onDesktopEvent<string>('main:navigate', (path) => {
      if (typeof path === 'string' && path.startsWith('/')) navigate(path);
    });
  }, [navigate]);
  return null;
}
