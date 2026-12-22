import { useEffect, useMemo } from 'react';
import { useNow, useSettings, useSpecialDays, useStreakInfo, useTodayKey } from '../data/hooks';
import { addDays } from '../rules/day';
import { flagsFor } from '../rules/specialDays';
import { iconAsset, iconFor, iconPlan } from '../rules/appIcon';
import { dayStart } from '../rules/day';
import { isPanelWindow } from '../platform/desktop';
import { isAndroid, sendAndroidPlan, setDesktopIcon, setFavicon } from '../platform/appIcon';
import { useThemeStore } from '../theme/themeStore';

/**
 * Keeps the app icon in step with Settings → App icon: the favicon and the Windows window/tray
 * icon change straight away; Android gets a plan and switches when the app is closed.
 * Special days (date day, movie night from 17:00, birthdays) bring occasion icons too.
 */
export function AppIconBridge() {
  const settings = useSettings();
  const theme = useThemeStore((s) => s.theme);
  const day = useTodayKey();
  const { streak } = useStreakInfo(day);
  const now = useNow(60_000);
  const minute = Math.floor(now.getTime() / 60_000);
  const days = useSpecialDays();
  const input = useMemo(
    () => ({
      now: minute * 60_000,
      day,
      theme,
      settings: settings.appIcon,
      streak,
      special: flagsFor(days, day),
      specialTomorrow: flagsFor(days, addDays(day, 1)),
    }),
    [minute, day, theme, settings.appIcon, streak, days],
  );
  const id = iconAsset(iconFor(input), day);

  useEffect(() => {
    if (isPanelWindow()) return;
    setFavicon(id);
    void setDesktopIcon(id).catch(() => {});
  }, [id]);

  const planKey = isAndroid() ? JSON.stringify(iconPlan(input, (d) => dayStart(d, settings.rolloverMin).getTime())) : '';
  useEffect(() => {
    if (planKey) void sendAndroidPlan(JSON.parse(planKey)).catch(() => {});
  }, [planKey]);
  return null;
}
