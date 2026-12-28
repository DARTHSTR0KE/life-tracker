import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { HashRouter, Navigate, Route, Routes, useParams, useLocation } from 'react-router-dom';
import { AppShell, FullShell } from '../components/AppShell';
import { watchStillness } from '../scenes/still';
import { BackdropLayer } from '../scenes/BackdropLayer';
import { useLight } from '../theme/light';
import { usePageLight } from '../scenes/backdrop';
import { barsOn } from '../platform/systemBars';
import { applyTheme, followThemeAcrossWindows, useThemeStore } from '../theme/themeStore';
import { TodayScreen } from './TodayScreen';
import { DayScreen } from './day/DayScreen';
import { useBoot } from './useBoot';
import { BIGGER, isPanelWindow, zoomWindow } from '../platform/desktop';
import { DesktopBridge } from './DesktopBridge';
import { AppIconBridge } from './AppIconBridge';
import { SoundBridge } from './SoundBridge';
import { LiveBridge } from './LiveBridge';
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
const BadgesScreen = screen(() => import('./me/BadgesScreen').then((m) => ({ default: m.BadgesScreen })));
const AddPlanScreen = screen(() => import('./plans/AddPlanScreen').then((m) => ({ default: m.AddPlanScreen })));
const BagPage = screen(() => import('./plans/BagPage').then((m) => ({ default: m.BagPage })));
const BeenAndDone = screen(() => import('./us/ComingUp').then((m) => ({ default: m.BeenAndDone })));
const ComingUp = screen(() => import('./us/ComingUp').then((m) => ({ default: m.ComingUp })));
const DayPage = screen(() => import('./us/DaysPage').then((m) => ({ default: m.DayPage })));
const DaysPage = screen(() => import('./us/DaysPage').then((m) => ({ default: m.DaysPage })));
const TwoPage = screen(() => import('./us/DaysPage').then((m) => ({ default: m.TwoPage })));
const EditPlanScreen = screen(() => import('./plans/AddPlanScreen').then((m) => ({ default: m.EditPlanScreen })));
const EveningScreen = screen(() => import('./EveningScreen').then((m) => ({ default: m.EveningScreen })));
const BookClock = screen(() => import('./mentor/BookClock').then((m) => ({ default: m.BookClock })));
const ClockScreen = screen(() => import('./mentor/Clock').then((m) => ({ default: m.ClockScreen })));
const FitsScreen = screen(() => import('./mentor/Fits').then((m) => ({ default: m.FitsScreen })));
const PlanScreen = screen(() => import('./mentor/Morning').then((m) => ({ default: m.PlanScreen })));
const GoodnightScreen = screen(() => import('./GoodnightScreen').then((m) => ({ default: m.GoodnightScreen })));
const IdeasPage = screen(() => import('./us/NotesPage').then((m) => ({ default: m.IdeasPage })));
const LivePage = screen(() => import('./plans/LivePage').then((m) => ({ default: m.LivePage })));
const MeScreen = screen(() => import('./me/MeScreen').then((m) => ({ default: m.MeScreen })));
const PanelScreen = screen(() => import('./panel/PanelScreen').then((m) => ({ default: m.PanelScreen })));
const NotesPage = screen(() => import('./us/NotesPage').then((m) => ({ default: m.NotesPage })));
const PlanPage = screen(() => import('./plans/PlanPage').then((m) => ({ default: m.PlanPage })));
const QuickNoteScreen = screen(() => import('./QuickNoteScreen').then((m) => ({ default: m.QuickNoteScreen })));
const SecretsScreen = screen(() => import('./me/SecretsScreen').then((m) => ({ default: m.SecretsScreen })));
const SettingsScreen = screen(() => import('./SettingsScreen').then((m) => ({ default: m.SettingsScreen })));
const ShelfScreen = screen(() => import('./shelf/ShelfScreen').then((m) => ({ default: m.ShelfScreen })));
const AllShelf = screen(() => import('./shelf/AllShelf').then((m) => ({ default: m.AllShelf })));
const AddShelf = screen(() => import('./shelf/AddShelf').then((m) => ({ default: m.AddShelf })));
const FindOne = screen(() => import('./shelf/FindOne').then((m) => ({ default: m.FindOne })));
const BookPage = screen(() => import('./shelf/BookPage').then((m) => ({ default: m.BookPage })));
const ComicPage = screen(() => import('./shelf/ComicPage').then((m) => ({ default: m.ComicPage })));
const GamePage = screen(() => import('./shelf/GamePage').then((m) => ({ default: m.GamePage })));
const TreatsScreen = screen(() => import('./me/TreatsScreen').then((m) => ({ default: m.TreatsScreen })));
const AddTaskScreen = screen(() => import('./tasks/AddTaskScreen').then((m) => ({ default: m.AddTaskScreen })));
const OneTaskPage = screen(() => import('./tasks/OneTask').then((m) => ({ default: m.OneTaskPage })));
const SortScreen = screen(() => import('./tasks/SortScreen').then((m) => ({ default: m.SortScreen })));
const TasksScreen = screen(() => import('./tasks/TasksScreen').then((m) => ({ default: m.TasksScreen })));
const WeekScreen = screen(() => import('./me/WeekScreen').then((m) => ({ default: m.WeekScreen })));
const WhyPage = screen(() => import('./why/WhyPage').then((m) => ({ default: m.WhyPage })));
const WhyScreen = screen(() => import('./why/WhyScreen').then((m) => ({ default: m.WhyScreen })));
const WrapScreen = screen(() => import('./year/WrapScreen').then((m) => ({ default: m.WrapScreen })));
const YearPage = screen(() => import('./year/YearPage').then((m) => ({ default: m.YearPage })));
const SavedPage = screen(() => import('./SavedPage').then((m) => ({ default: m.SavedPage })));
const UsScreen = screen(() => import('./us/UsScreen').then((m) => ({ default: m.UsScreen })));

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
  capture: '/tasks/new',
};
/** An old link opens the new place, with what it asked for (?add=1, ?task=…). */
function Moved({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={to.includes('?') ? to + search.replace('?', '&') : to + search} replace />;
}
/** Plans, date days and movie nights have one page each now. */
function OldPlan({ to = '' }: { to?: string }) {
  const { id } = useParams();
  const { search } = useLocation();
  return <Navigate to={`/us/${to || 'plan'}/${id}${search}`} replace />;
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
            <Route path="us/live/:id" element={<LivePage />} />
            <Route path="year/:which" element={<WrapScreen />} />
          </Route>
          <Route element={<AppShell />}>
            <Route index element={<TodayScreen />} />
            <Route path="day" element={<DayScreen />} />
            <Route path="plan" element={<PlanScreen />} />
            <Route path="plan/:step" element={<PlanScreen />} />
            <Route path="focus/:taskId" element={<ClockScreen />} />
            <Route path="focus/book/:id" element={<BookClock />} />
            <Route path="why/:step?" element={<WhyScreen />} />
            <Route path="fits" element={<FitsScreen />} />
            <Route path="evening" element={<EveningScreen />} />
            <Route path="goodnight" element={<GoodnightScreen />} />
            <Route path="tasks" element={<TasksScreen />} />
            <Route path="tasks/new" element={<AddTaskScreen />} />
            <Route path="tasks/sort" element={<SortScreen />} />
            <Route path="tasks/:id" element={<OneTaskPage />} />
            <Route path="shelf" element={<ShelfScreen />} />
            <Route path="shelf/all" element={<AllShelf />} />
            <Route path="shelf/add" element={<AddShelf />} />
            <Route path="shelf/find" element={<FindOne />} />
            <Route path="shelf/book/:id" element={<BookPage />} />
            <Route path="shelf/comic/:id" element={<ComicPage />} />
            <Route path="shelf/game/:id" element={<GamePage />} />
            <Route path="us" element={<UsScreen />} />
            <Route path="us/plans" element={<ComingUp />} />
            <Route path="us/plans/new" element={<AddPlanScreen />} />
            <Route path="us/been" element={<BeenAndDone />} />
            <Route path="us/plan/:id" element={<PlanPage />} />
            <Route path="us/plan/:id/edit" element={<EditPlanScreen />} />
            <Route path="us/plan/:id/bag" element={<BagPage />} />
            <Route path="saved/:id" element={<SavedPage />} />
            <Route path="us/days" element={<DaysPage />} />
            <Route path="us/two" element={<TwoPage />} />
            <Route path="us/days/:id" element={<DayPage />} />
            <Route path="us/days/:id/plan" element={<OldPlan />} />
            <Route path="us/notes" element={<NotesPage />} />
            <Route path="us/ideas" element={<IdeasPage />} />
            <Route path="me" element={<MeScreen />} />
            <Route path="me/treats" element={<TreatsScreen />} />
            <Route path="me/badges" element={<BadgesScreen />} />
            <Route path="me/settings" element={<SettingsScreen />} />
            <Route path="me/settings/:page" element={<SettingsScreen />} />
            <Route path="me/time" element={<WeekScreen />} />
            <Route path="me/why" element={<WhyPage />} />
            <Route path="me/year" element={<YearPage />} />
            <Route path="me/secrets" element={<SecretsScreen />} />
            {Object.entries(MOVED).map(([from, to]) => (
              <Route key={from} path={from} element={<Moved to={to} />} />
            ))}
            <Route path="special/:id/plan" element={<OldPlan />} />
            <Route path="live/:id" element={<OldPlan to="live" />} />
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
  const light = usePageLight(useLight());
  const big = useThemeStore((s) => s.big);
  useEffect(() => {
    applyTheme(theme, light, big);
    barsOn(light);
    void zoomWindow(big ? BIGGER : 1);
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
      <LiveBridge />
      {!isPanelWindow() && <BackdropLayer />}
      <AppRoutes />
      {!isPanelWindow() && !window.location.hash.startsWith('#/quick-note') && <Onboarding />}
    </HashRouter>
  );
}
