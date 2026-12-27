import { useEffect } from 'react';
import { useNow, useSettings, useSpecialDays, useSpecialDaysLoading, useStreakInfo, useTodayKey } from '../data/hooks';
import { isAndroid, sendIconPlan } from '../platform/appIcon';
import { useHidden } from '../data/onlyMine';
import { iconPlan } from '../rules/appIcon';
import { addDays, dayStart } from '../rules/day';
import { flagsFor } from '../rules/specialDays';
import { useThemeStore } from '../theme/themeStore';
import { ruleOf } from '../data/settings';

/** Android only: keeps the app icon's plan for today and tomorrow up to date. */
export const AppIconBridge = () => (isAndroid() ? <Planner /> : null);

function Planner() {
  const day = useTodayKey();
  const now = useNow(300_000);
  const theme = useThemeStore((s) => s.theme);
  const settings = useSettings();
  const days = useSpecialDays();
  const loading = useSpecialDaysLoading();
  const { streak } = useStreakInfo(day);
  const onlyMine = useHidden();
  const plan = JSON.stringify(
    iconPlan({ now, day, theme, settings: settings.appIcon, streak, special: flagsFor(days, day), specialTomorrow: flagsFor(days, addDays(day, 1)), onlyMine }, (d) => dayStart(d, ruleOf(settings)).getTime()),
  );
  useEffect(() => {
    if (!loading) void sendIconPlan(JSON.parse(plan)).catch(() => {});
  }, [plan, loading]);
  return null;
}
