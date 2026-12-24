import { beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, money, nextTheme, THEME_BG, useThemeStore } from './themeStore';
import { THEMES, vocabulary } from './vocabulary';
import { themeTokens } from './widgetPalette';

describe('theme store', () => {
  beforeEach(() => useThemeStore.setState({ theme: 'vice' }));

  it('starts on Vice Nights and the quick switch cycles through all three', () => {
    expect(useThemeStore.getState().theme).toBe('vice');
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      useThemeStore.getState().toggleTheme();
      seen.push(useThemeStore.getState().theme);
    }
    expect(seen).toEqual(['skyline', 'firstlight', 'vice']);
  });

  it('wraps round from the last theme to the first', () => {
    expect(nextTheme('firstlight')).toBe('vice');
  });

  it('remembers the choice in localStorage', () => {
    useThemeStore.getState().setTheme('firstlight');
    expect(localStorage.getItem('lt-theme')).toContain('firstlight');
  });

  it('opens in Vice Nights when the phone was on Frontier', async () => {
    localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: 'frontier' }, version: 0 }));
    await useThemeStore.persist.rehydrate();
    expect(useThemeStore.getState().theme).toBe('vice');
  });

  it('writes the theme onto <html>', () => {
    applyTheme('firstlight', 'night');
    expect(document.documentElement.dataset).toMatchObject({ theme: 'firstlight', light: 'night' });
  });

  it('keeps day and night, and whether pictures move', async () => {
    localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: 'skyline', light: 'night', moves: false }, version: 0 }));
    await useThemeStore.persist.rehydrate();
    expect(useThemeStore.getState()).toMatchObject({ theme: 'skyline', light: 'night', moves: false });
    localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: 'skyline' }, version: 0 }));
    await useThemeStore.persist.rehydrate();
    expect(useThemeStore.getState()).toMatchObject({ light: 'sun', moves: true });
  });

  it('gives the browser the page colour of the tokens', () => {
    for (const t of THEMES) for (const l of ['day', 'night'] as const) expect(themeTokens(t, l).get('--pg')).toBe(THEME_BG[t][l]);
  });

  it('formats money the theme’s way', () => {
    expect(money(vocabulary.vice, 1840)).toBe('1,840 pts');
    expect(money(vocabulary.skyline, 1840)).toBe('1,840 tokens');
  });
});
