import { useThemeStore } from '../theme/themeStore';
import type { ThemeId } from '../theme/vocabulary';
import { getSettings, SEED_TS, updateSettings } from './base';
import { db, ME } from './db';

/** You picked a look: show it now and save it, so it reaches your other devices. */
export async function chooseTheme(theme: ThemeId): Promise<void> {
  useThemeStore.getState().setTheme(theme);
  if ((await getSettings()).theme !== theme) await updateSettings({ theme });
}

/** At start: settings you really saved decide, in case the app closed between saving and showing. */
export async function followSavedTheme(): Promise<void> {
  const profile = await db.profiles.get(ME);
  if (!profile || profile.updated_at <= SEED_TS) return;
  const { theme } = await getSettings();
  if (theme !== useThemeStore.getState().theme) useThemeStore.getState().setTheme(theme);
}
