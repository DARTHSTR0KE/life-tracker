import { beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, money, nextTheme, useThemeStore } from './themeStore';
import { vocabulary } from './vocabulary';

describe('theme store', () => {
  beforeEach(() => useThemeStore.setState({ theme: 'vice' }));

  it('starts on Vice Nights and the quick switch cycles through all four', () => {
    expect(useThemeStore.getState().theme).toBe('vice');
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      useThemeStore.getState().toggleTheme();
      seen.push(useThemeStore.getState().theme);
    }
    expect(seen).toEqual(['firstlight', 'skyline', 'frontier', 'vice']);
  });

  it('wraps round from the last theme to the first', () => {
    expect(nextTheme('frontier')).toBe('vice');
  });

  it('remembers the choice in localStorage', () => {
    useThemeStore.getState().setTheme('firstlight');
    expect(localStorage.getItem('lt-theme')).toContain('firstlight');
  });

  it('writes the theme and its look onto <html>', () => {
    applyTheme('firstlight');
    expect(document.documentElement.dataset.theme).toBe('firstlight');
    expect(document.documentElement.dataset.look).toBe('sharp');
    applyTheme('vice');
    expect(document.documentElement.dataset.look).toBe('soft');
  });

  it('formats money the theme’s way', () => {
    expect(money(vocabulary.vice, 1840)).toBe('1,840 pts');
    expect(money(vocabulary.frontier, 1840)).toBe('$1,840');
    expect(money(vocabulary.skyline, 1840)).toBe('1,840 tokens');
  });
});
