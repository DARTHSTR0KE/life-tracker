import type { LightMode } from '../rules/sun';
import { useThemeStore } from '../theme/themeStore';
import type { ThemeId } from '../theme/vocabulary';
import { getSettings, SEED_TS, updateSettings } from './base';
import { db, ME } from './db';
import type { Settings } from './settings';

/** You picked a look: show it now and save it, so it reaches your other devices. */
export async function chooseTheme(theme: ThemeId): Promise<void> {
  useThemeStore.getState().setTheme(theme);
  if ((await getSettings()).theme !== theme) await updateSettings({ theme });
}
/** The same for day and night, movement and bigger words. */
export async function chooseLook(look: { light?: LightMode; picturesMove?: boolean; bigWords?: boolean }): Promise<void> {
  showLook({ ...(await getSettings()), ...look });
  await updateSettings(look);
}
/** Shows a look that was saved here, or on another device. */
export const showLook = ({ theme, light, picturesMove: moves, bigWords: big }: Pick<Settings, 'theme' | 'light' | 'picturesMove' | 'bigWords'>) => {
  const st = useThemeStore.getState();
  if (theme !== st.theme || light !== st.light || moves !== st.moves || big !== st.big) useThemeStore.setState({ theme, light, moves, big });
};

/** At start: settings you really saved decide, in case the app closed between saving and showing. */
export async function followSavedTheme(): Promise<void> {
  const profile = await db.profiles.get(ME);
  if (!profile || profile.updated_at <= SEED_TS) return;
  showLook(await getSettings());
}
