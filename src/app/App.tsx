import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { applyTheme, followThemeAcrossWindows, useThemeStore } from '../theme/themeStore';
import { AchievementsScreen } from './AchievementsScreen';
import { SettingsScreen } from './SettingsScreen';
import { ShopScreen } from './ShopScreen';
import { TasksScreen } from './TasksScreen';
import { TodayScreen } from './TodayScreen';
import { BooksScreen } from './BooksScreen';
import { GamesScreen } from './screens';
import { useBoot } from './useBoot';
import { PanelScreen } from './panel/PanelScreen';
import { DesktopBridge } from './DesktopBridge';
import { AppIconBridge } from './AppIconBridge';
import { NativeBridge } from './NativeBridge';
import { PartnerScreen } from './PartnerScreen';
import { QuickNoteScreen } from './QuickNoteScreen';
import { TimeScreen } from './TimeScreen';
import { MoreScreen } from './MoreScreen';
import { SpecialDaysScreen } from './SpecialDaysScreen';
import { DatePlanScreen } from './DatePlanScreen';

export function AppRoutes() {
  return (
    <Routes>
      {/* Desktop floating panel (Windows app window "panel"; also opens in a browser). */}
      <Route path="panel" element={<PanelScreen />} />
      {/* Android Quick note (launcher entry, shortcut, side button, assistant): full screen. */}
      <Route path="quick-note" element={<QuickNoteScreen />} />
      <Route element={<AppShell />}>
        <Route index element={<TodayScreen />} />
        <Route path="books" element={<BooksScreen />} />
        <Route path="games" element={<GamesScreen />} />
        <Route path="tasks" element={<TasksScreen />} />
        <Route path="tasks/new" element={<TasksScreen />} />
        <Route path="capture" element={<Navigate to="/tasks?capture=1" replace />} />
        <Route path="shop" element={<ShopScreen />} />
        <Route path="achievements" element={<AchievementsScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
        <Route path="time" element={<TimeScreen />} />
        <Route path="more" element={<MoreScreen />} />
        <Route path="partner" element={<PartnerScreen />} />
        <Route path="special" element={<SpecialDaysScreen />} />
        <Route path="special/:id/plan" element={<DatePlanScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function Boot() {
  useBoot();
  return null;
}

export function App() {
  const theme = useThemeStore((s) => s.theme);
  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => followThemeAcrossWindows(), []);
  return (
    <HashRouter>
      <Boot />
      <DesktopBridge />
      <AppIconBridge />
      <NativeBridge />
      <AppRoutes />
    </HashRouter>
  );
}
