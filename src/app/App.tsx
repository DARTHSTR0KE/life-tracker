import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useParams, useLocation } from 'react-router-dom';
import { PlanScreen } from './wide/WidePlan';
import { AppShell, FullShell } from '../components/AppShell';
import { watchStillness } from '../scenes/still';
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
const DatePlanScreen = lazy(() => import('./DatePlanScreen').then((m) => ({ default: m.DatePlanScreen })));
const FocusScreen = lazy(() => import('./FocusScreen').then((m) => ({ default: m.FocusScreen })));
const GoodnightScreen = lazy(() => import('./GoodnightScreen').then((m) => ({ default: m.GoodnightScreen })));
const LiveScreen = lazy(() => import('./LiveScreen').then((m) => ({ default: m.LiveScreen })));
const MeScreen = lazy(() => import('./MeScreen').then((m) => ({ default: m.MeScreen })));
const PanelScreen = lazy(() => import('./panel/PanelScreen').then((m) => ({ default: m.PanelScreen })));
const PartnerScreen = lazy(() => import('./PartnerScreen').then((m) => ({ default: m.PartnerScreen })));
const PlansScreen = lazy(() => import('./PlansScreen').then((m) => ({ default: m.PlansScreen })));
const QuickNoteScreen = lazy(() => import('./QuickNoteScreen').then((m) => ({ default: m.QuickNoteScreen })));
const SecretsScreen = lazy(() => import('./SecretsScreen').then((m) => ({ default: m.SecretsScreen })));
const SettingsScreen = lazy(() => import('./SettingsScreen').then((m) => ({ default: m.SettingsScreen })));
const ShelfScreen = lazy(() => import('./ShelfScreen').then((m) => ({ default: m.ShelfScreen })));
const ShopScreen = lazy(() => import('./ShopScreen').then((m) => ({ default: m.ShopScreen })));
const SpecialDaysScreen = lazy(() => import('./SpecialDaysScreen').then((m) => ({ default: m.SpecialDaysScreen })));
const TasksScreen = lazy(() => import('./TasksScreen').then((m) => ({ default: m.TasksScreen })));
const TimeScreen = lazy(() => import('./TimeScreen').then((m) => ({ default: m.TimeScreen })));
const UsScreen = lazy(() => import('./UsScreen').then((m) => ({ default: m.UsScreen })));

/** Addresses from before Phase 8: widgets, notifications and shortcuts may still use them. */
export const MOVED: Record<string, string> = {
  books: '/shelf?tab=books',
  games: '/shelf?tab=games',
  special: '/us/days',
  plans: '/us/plans',
  partner: '/us/notes',
  shop: '/me/treats',
  achievements: '/me/badges',
  settings: '/me/settings',
  time: '/me/time',
  more: '/me',
  capture: '/tasks?capture=1',
};
/** An old link opens the new place, with what it asked for (?add=1, ?task=…). */
function Moved({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={to.includes('?') ? to + search.replace('?', '&') : to + search} replace />;
}
function OldDatePlan() {
  const { id } = useParams();
  return <Navigate to={`/us/days/${id}/plan`} replace />;
}

export function AppRoutes() {
  return (
    <ErrorBoundary>
      <Suspense fallback={null}>
        <Routes>
          {/* Desktop floating panel (Windows app window "panel"; also opens in a browser). */}
          <Route path="panel" element={<PanelScreen />} />
          {/* Android Quick note (launcher entry, shortcut, side button, assistant): full screen. */}
          <Route path="quick-note" element={<QuickNoteScreen />} />
          <Route element={<FullShell />}>
            <Route path="focus/:taskId" element={<FocusScreen />} />
            <Route path="goodnight" element={<GoodnightScreen />} />
            <Route path="live/:id" element={<LiveScreen />} />
          </Route>
          <Route element={<AppShell />}>
            <Route index element={<TodayScreen />} />
            <Route path="plan" element={<PlanScreen />} />
            <Route path="tasks" element={<TasksScreen />} />
            <Route path="tasks/new" element={<TasksScreen />} />
            <Route path="shelf" element={<ShelfScreen />} />
            <Route path="us" element={<UsScreen />} />
            <Route path="us/days" element={<SpecialDaysScreen />} />
            <Route path="us/days/:id/plan" element={<DatePlanScreen />} />
            <Route path="us/plans" element={<PlansScreen />} />
            <Route path="us/notes" element={<PartnerScreen />} />
            <Route path="me" element={<MeScreen />} />
            <Route path="me/treats" element={<ShopScreen />} />
            <Route path="me/badges" element={<AchievementsScreen />} />
            <Route path="me/settings" element={<SettingsScreen />} />
            <Route path="me/time" element={<TimeScreen />} />
            <Route path="me/secrets" element={<SecretsScreen />} />
            {Object.entries(MOVED).map(([from, to]) => (
              <Route key={from} path={from} element={<Moved to={to} />} />
            ))}
            <Route path="special/:id/plan" element={<OldDatePlan />} />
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
  useEffect(() => watchStillness(), []);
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
