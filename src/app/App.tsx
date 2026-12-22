import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { applyTheme, followThemeAcrossWindows, useThemeStore } from '../theme/themeStore';
import { TodayScreen } from './TodayScreen';
import { useBoot } from './useBoot';
import { isPanelWindow } from '../platform/desktop';
import { DesktopBridge } from './DesktopBridge';
import { AppIconBridge } from './AppIconBridge';
import { SoundBridge } from './SoundBridge';
import { NativeBridge } from './NativeBridge';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Onboarding } from './Onboarding';

// Today loads with the app; the other screens load when first opened (Phase 7 performance pass).
const AchievementsScreen = lazy(() => import('./AchievementsScreen').then((m) => ({ default: m.AchievementsScreen })));
const SettingsScreen = lazy(() => import('./SettingsScreen').then((m) => ({ default: m.SettingsScreen })));
const ShopScreen = lazy(() => import('./ShopScreen').then((m) => ({ default: m.ShopScreen })));
const TasksScreen = lazy(() => import('./TasksScreen').then((m) => ({ default: m.TasksScreen })));
const BooksScreen = lazy(() => import('./BooksScreen').then((m) => ({ default: m.BooksScreen })));
const GamesScreen = lazy(() => import('./screens').then((m) => ({ default: m.GamesScreen })));
const PanelScreen = lazy(() => import('./panel/PanelScreen').then((m) => ({ default: m.PanelScreen })));
const PartnerScreen = lazy(() => import('./PartnerScreen').then((m) => ({ default: m.PartnerScreen })));
const QuickNoteScreen = lazy(() => import('./QuickNoteScreen').then((m) => ({ default: m.QuickNoteScreen })));
const TimeScreen = lazy(() => import('./TimeScreen').then((m) => ({ default: m.TimeScreen })));
const MoreScreen = lazy(() => import('./MoreScreen').then((m) => ({ default: m.MoreScreen })));
const SpecialDaysScreen = lazy(() => import('./SpecialDaysScreen').then((m) => ({ default: m.SpecialDaysScreen })));
const PlansScreen = lazy(() => import('./PlansScreen').then((m) => ({ default: m.PlansScreen })));
const DatePlanScreen = lazy(() => import('./DatePlanScreen').then((m) => ({ default: m.DatePlanScreen })));

export function AppRoutes() {
  return (
    <ErrorBoundary>
    <Suspense fallback={null}>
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
        <Route path="plans" element={<PlansScreen />} />
        <Route path="special/:id/plan" element={<DatePlanScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </Suspense>
    </ErrorBoundary>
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
      <SoundBridge />
      <NativeBridge />
      <AppRoutes />
      {!isPanelWindow() && !window.location.hash.startsWith('#/quick-note') && <Onboarding />}
    </HashRouter>
  );
}
