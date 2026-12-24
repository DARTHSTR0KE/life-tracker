import { beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, money, nextTheme, useThemeStore } from './themeStore';
import { vocabulary } from './vocabulary';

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
    applyTheme('firstlight');
    expect(document.documentElement.dataset.theme).toBe('firstlight');
  });

  it('formats money the theme’s way', () => {
    expect(money(vocabulary.vice, 1840)).toBe('1,840 pts');
    expect(money(vocabulary.skyline, 1840)).toBe('1,840 tokens');
  });
});
