import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { applyTheme, useThemeStore } from '../theme/themeStore';
import { TodayScreen } from './TodayScreen';
import { TasksScreen } from './TasksScreen';
import { AchievementsScreen, BooksScreen, GamesScreen, SettingsScreen, ShopScreen } from './screens';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<TodayScreen />} />
        <Route path="books" element={<BooksScreen />} />
        <Route path="games" element={<GamesScreen />} />
        <Route path="tasks" element={<TasksScreen />} />
        <Route path="shop" element={<ShopScreen />} />
        <Route path="achievements" element={<AchievementsScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  const theme = useThemeStore((s) => s.theme);
  useEffect(() => applyTheme(theme), [theme]);
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
}
