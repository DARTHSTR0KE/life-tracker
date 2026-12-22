import { useEffect } from 'react';
import { DEFAULT_ICON } from '../rules/appIcon';
import { isPanelWindow } from '../platform/desktop';
import { setDesktopIcon, setFavicon } from '../platform/appIcon';

/**
 * One fixed app icon for now (src/rules/appIcon.ts APP_ICON_SWITCHING): the favicon and the
 * Windows window/tray icon are set to the Vice Nights everyday ring. Android has the same
 * icon in its manifest and moves phones on an older icon back to it (AppIconSwitcher).
 */
export function AppIconBridge() {
  useEffect(() => {
    if (isPanelWindow()) return;
    setFavicon(DEFAULT_ICON);
    void setDesktopIcon(DEFAULT_ICON).catch(() => {});
  }, []);
  return null;
}
