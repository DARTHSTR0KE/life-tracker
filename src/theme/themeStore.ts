import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Light, LightMode } from '../rules/sun';
import { THEMES, fill, toTheme, vocabulary, type ThemeId, type Vocabulary } from './vocabulary';

interface ThemeState {
  theme: ThemeId;
  /** Day and night in the pictures: with the sun, or always one of them. */
  light: LightMode;
  /** The pictures may move (Settings, How it looks). */
  moves: boolean;
  /** Bigger words. */
  big: boolean;
  setTheme: (theme: ThemeId) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'vice',
      light: 'sun',
      moves: true,
      big: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: nextTheme(get().theme) }),
    }),
    {
      name: 'lt-theme',
      storage: createJSONStorage(() => localStorage),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<ThemeState>;
        return {
          ...current,
          ...(saved.theme === undefined ? {} : { theme: toTheme(saved.theme) }),
          light: saved.light === 'day' || saved.light === 'night' ? saved.light : 'sun',
          moves: saved.moves !== false,
          big: saved.big === true,
        };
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

/** Format an amount of points in the theme's way ("1,840 pts", "$1,840"). */
export function money(v: Vocabulary, n: number): string {
  return fill(v.pointsAmount, { n: n.toLocaleString('en-IN') });
}

/** A short amount for small badges: just the number ("500"), or with the sign where the theme puts it first ("$500"). */
export function moneyShort(v: Vocabulary, n: number): string {
  return v.pointsAmount.startsWith('{n}') ? n.toLocaleString('en-IN') : money(v, n);
}

/** Browser and status-bar colour: each world's --pg. */
export const THEME_BG: Record<ThemeId, Record<Light, string>> = {
  vice: { day: '#fdf6ea', night: '#1c1836' },
  skyline: { day: '#f1f5f6', night: '#111c2f' },
  firstlight: { day: '#f3f5ef', night: '#141a22' },
};

/** Writes the world and the light onto <html> so the CSS tokens switch. */
export function applyTheme(theme: ThemeId, light: Light = 'day', big = false): void {
  const root = document.documentElement;
  root.toggleAttribute('data-big', big);
  root.dataset.theme = theme;
  root.dataset.light = light;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_BG[theme][light]);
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
