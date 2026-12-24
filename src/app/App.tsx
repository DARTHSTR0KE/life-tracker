import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { HashRouter, Navigate, Route, Routes, useParams, useLocation } from 'react-router-dom';
import { PlanScreen } from './wide/WidePlan';
import { AppShell, FullShell } from '../components/AppShell';
import { watchStillness } from '../scenes/still';
import { BackdropLayer } from '../scenes/BackdropLayer';
import { useLight } from '../theme/light';
import { applyTheme, followThemeAcrossWindows, useThemeStore } from '../theme/themeStore';
import { TodayScreen } from './TodayScreen';
import { useBoot } from './useBoot';
import { isPanelWindow, zoomWindow } from '../platform/desktop';
import { DesktopBridge } from './DesktopBridge';
import { AppIconBridge } from './AppIconBridge';
import { SoundBridge } from './SoundBridge';
import { NativeBridge } from './NativeBridge';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Onboarding } from './Onboarding';

// Today loads with the app; the others when first opened, or quietly a little after the start, so
// that they also open without internet in the browser.
const loaders: (() => Promise<unknown>)[] = [];
function screen(load: () => Promise<{ default: ComponentType }>) {
  loaders.push(load);
  return lazy(load);
}
const PRELOAD_MS = 3000;
function usePreload() {
  useEffect(() => {
    if (isPanelWindow() || window.location.hash.startsWith('#/quick-note')) return;
    const id = setTimeout(() => loaders.forEach((load) => void load().catch(() => {})), PRELOAD_MS);
    return () => clearTimeout(id);
  }, []);
}
const AchievementsScreen = screen(() => import('./AchievementsScreen').then((m) => ({ default: m.AchievementsScreen })));
const DatePlanScreen = screen(() => import('./DatePlanScreen').then((m) => ({ default: m.DatePlanScreen })));
const EveningScreen = screen(() => import('./EveningScreen').then((m) => ({ default: m.EveningScreen })));
const FocusScreen = screen(() => import('./FocusScreen').then((m) => ({ default: m.FocusScreen })));
const GoodnightScreen = screen(() => import('./GoodnightScreen').then((m) => ({ default: m.GoodnightScreen })));
const LiveScreen = screen(() => import('./LiveScreen').then((m) => ({ default: m.LiveScreen })));
const MeScreen = screen(() => import('./MeScreen').then((m) => ({ default: m.MeScreen })));
const PanelScreen = screen(() => import('./panel/PanelScreen').then((m) => ({ default: m.PanelScreen })));
const PartnerScreen = screen(() => import('./PartnerScreen').then((m) => ({ default: m.PartnerScreen })));
const PlansScreen = screen(() => import('./PlansScreen').then((m) => ({ default: m.PlansScreen })));
const QuickNoteScreen = screen(() => import('./QuickNoteScreen').then((m) => ({ default: m.QuickNoteScreen })));
const SecretsScreen = screen(() => import('./SecretsScreen').then((m) => ({ default: m.SecretsScreen })));
const SettingsScreen = screen(() => import('./SettingsScreen').then((m) => ({ default: m.SettingsScreen })));
const ShelfScreen = screen(() => import('./ShelfScreen').then((m) => ({ default: m.ShelfScreen })));
const ShopScreen = screen(() => import('./ShopScreen').then((m) => ({ default: m.ShopScreen })));
const SpecialDaysScreen = screen(() => import('./SpecialDaysScreen').then((m) => ({ default: m.SpecialDaysScreen })));
const TasksScreen = screen(() => import('./TasksScreen').then((m) => ({ default: m.TasksScreen })));
const TimeScreen = screen(() => import('./TimeScreen').then((m) => ({ default: m.TimeScreen })));
const UsScreen = screen(() => import('./UsScreen').then((m) => ({ default: m.UsScreen })));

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
            <Route path="evening" element={<EveningScreen />} />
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
            <Route path="me/settings/:page" element={<SettingsScreen />} />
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
  usePreload();
  return null;
}

export function App() {
  const theme = useThemeStore((s) => s.theme);
  const light = useLight();
  const big = useThemeStore((s) => s.big);
  useEffect(() => {
    applyTheme(theme, light, big);
    void zoomWindow(big ? 1.15 : 1);
  }, [theme, light, big]);
  useEffect(() => followThemeAcrossWindows(), []);
  useEffect(() => watchStillness(), []);
  return (
    <HashRouter>
      <Boot />
      <DesktopBridge />
      <AppIconBridge />
      <SoundBridge />
      <NativeBridge />
      {!isPanelWindow() && <BackdropLayer />}
      <AppRoutes />
      {!isPanelWindow() && !window.location.hash.startsWith('#/quick-note') && <Onboarding />}
    </HashRouter>
  );
}
