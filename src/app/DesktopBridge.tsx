import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCardOpen } from '../components/Page';
import { isDesktop, isPanelWindow, onDesktopEvent, setAutostart, setTitleBar } from '../platform/desktop';
import { useBackdrop, usePageLight } from '../scenes/backdrop';
import { useLight } from '../theme/light';
import { useThemeStore } from '../theme/themeStore';
import { titleBarOf } from '../theme/titleBar';
import { useWide } from '../theme/useWide';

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

/** The title bar melts into the page: with every world, light and picture. */
function useTitleBar() {
  const theme = useThemeStore((s) => s.theme);
  const light = usePageLight(useLight());
  const seen = useBackdrop();
  const wide = useWide();
  const card = useCardOpen();
  const { bg, ink } = titleBarOf(theme, light, wide && seen ? { name: seen.name, blur: seen.blur, card } : null);
  useEffect(() => void setTitleBar({ bg, ink, night: light === 'night' }), [bg, ink, light]);
}

/** Main window of the Windows app: its title bar, and follow navigation requests from the panel (e.g. "Break it up"). */
export function DesktopBridge() {
  const navigate = useNavigate();
  useTitleBar();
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
