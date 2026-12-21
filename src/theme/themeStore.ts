import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { LAYOUT, type ThemeLayout } from './layout';
import { THEMES, fill, vocabulary, type ThemeId, type Vocabulary } from './vocabulary';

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
      toggleTheme: () => set({ theme: nextTheme(get().theme) }),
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

/** The theme after this one, in picker order (the Today header's quick switch). */
export function nextTheme(theme: ThemeId): ThemeId {
  return THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
}

/** Layout choices for the current theme. */
export function useLayout(): ThemeLayout {
  return LAYOUT[useThemeStore((s) => s.theme)];
}

/** Format an amount of points in the theme's way ("1,840 pts", "$1,840"). */
export function money(v: Vocabulary, n: number): string {
  return fill(v.pointsAmount, { n: n.toLocaleString('en-IN') });
}

/** A short amount for small badges: just the number ("500"), or with the sign where the theme puts it first ("$500"). */
export function moneyShort(v: Vocabulary, n: number): string {
  return v.pointsAmount.startsWith('{n}') ? n.toLocaleString('en-IN') : money(v, n);
}

/** Writes the theme onto <html> so the CSS tokens switch. */
export function applyTheme(theme: ThemeId): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.look = LAYOUT[theme].look;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', LAYOUT[theme].colour);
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
