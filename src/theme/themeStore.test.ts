import { beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, useThemeStore } from './themeStore';

describe('theme store', () => {
  beforeEach(() => useThemeStore.setState({ theme: 'vice' }));

  it('starts on Vice Nights and toggles both ways', () => {
    expect(useThemeStore.getState().theme).toBe('vice');
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe('firstlight');
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe('vice');
  });

  it('remembers the choice in localStorage', () => {
    useThemeStore.getState().setTheme('firstlight');
    expect(localStorage.getItem('lt-theme')).toContain('firstlight');
  });

  it('writes the theme onto <html>', () => {
    applyTheme('firstlight');
    expect(document.documentElement.dataset.theme).toBe('firstlight');
  });
});
