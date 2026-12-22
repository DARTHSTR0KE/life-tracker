import { useEffect, useMemo } from 'react';
import { useNow, useSettings, useStreakInfo, useTodayKey } from '../data/hooks';
import { iconAsset, iconFor, iconPlan } from '../rules/appIcon';
import { dayStart } from '../rules/day';
import { isPanelWindow } from '../platform/desktop';
import { isAndroid, sendAndroidPlan, setDesktopIcon, setFavicon } from '../platform/appIcon';
import { useThemeStore } from '../theme/themeStore';

/**
 * Keeps the app icon in step with Settings → App icon: the favicon and the Windows window/tray
 * icon change straight away; Android gets a plan and switches when the app is closed.
 * Special days (date day, movie night, birthdays) arrive with Phase 7; until then only
 * anniversaries, streak milestones and ticked festivals bring occasion icons.
 */
export function AppIconBridge() {
  const settings = useSettings();
  const theme = useThemeStore((s) => s.theme);
  const day = useTodayKey();
  const { streak } = useStreakInfo(day);
  const now = useNow(60_000);
  const minute = Math.floor(now.getTime() / 60_000);
  const input = useMemo(
    () => ({ now: minute * 60_000, day, theme, settings: settings.appIcon, streak, special: {} }),
    [minute, day, theme, settings.appIcon, streak],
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
