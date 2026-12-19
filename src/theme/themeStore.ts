import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { THEMES, vocabulary, type ThemeId, type Vocabulary } from './vocabulary';

interface ThemeState {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'vice',
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'vice' ? 'firstlight' : 'vice' }),
    }),
    {
      name: 'lt-theme',
      storage: createJSONStorage(() => localStorage),
      merge: (persisted, current) => {
        const theme = (persisted as Partial<ThemeState> | undefined)?.theme;
        return THEMES.includes(theme as ThemeId) ? { ...current, theme: theme as ThemeId } : current;
      },
    },
  ),
);

/** Words for the current theme. */
export function useVocab(): Vocabulary {
  return vocabulary[useThemeStore((s) => s.theme)];
}

const THEME_COLOUR: Record<ThemeId, string> = { vice: '#111222', firstlight: '#0B0B0C' };

/** Writes the theme onto <html> so the CSS tokens switch. */
export function applyTheme(theme: ThemeId): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOUR[theme]);
}

/**
 * Keep every window of this device on the same theme: the Windows app's main window and floating
 * panel share localStorage, so a switch in one fires a storage event in the other.
 */
export function followThemeAcrossWindows(): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === 'lt-theme') void useThemeStore.persist.rehydrate();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
