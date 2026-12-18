import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { applyTheme, useThemeStore } from '../theme/themeStore';
import { AchievementsScreen } from './AchievementsScreen';
import { NewTaskScreen } from './NewTaskScreen';
import { SettingsScreen } from './SettingsScreen';
import { ShopScreen } from './ShopScreen';
import { TasksScreen } from './TasksScreen';
import { TodayScreen } from './TodayScreen';
import { BooksScreen, GamesScreen } from './screens';
import { useBoot } from './useBoot';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<TodayScreen />} />
        <Route path="books" element={<BooksScreen />} />
        <Route path="games" element={<GamesScreen />} />
        <Route path="tasks" element={<TasksScreen />} />
        <Route path="tasks/new" element={<NewTaskScreen />} />
        <Route path="capture" element={<Navigate to="/tasks?capture=1" replace />} />
        <Route path="shop" element={<ShopScreen />} />
        <Route path="achievements" element={<AchievementsScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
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
  return (
    <HashRouter>
      <Boot />
      <AppRoutes />
    </HashRouter>
  );
}
