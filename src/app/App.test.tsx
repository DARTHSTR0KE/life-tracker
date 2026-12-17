import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import { useThemeStore } from '../theme/themeStore';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('app shell', () => {
  beforeEach(() => useThemeStore.setState({ theme: 'vice' }));

  it('shows the five tabs and switches screens', () => {
    renderAt('/');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav.querySelectorAll('a')).toHaveLength(5);
    fireEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Jobs board' })).toBeTruthy();
  });

  it('theme toggle swaps the words', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: "Today's jobs" })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Switch to First Light' }));
    expect(screen.getByRole('heading', { level: 1, name: "Today's mission" })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Desk' })).toBeTruthy();
  });

  it('settings picker changes the theme', () => {
    renderAt('/settings');
    fireEvent.click(screen.getByRole('radio', { name: 'First Light' }));
    expect(useThemeStore.getState().theme).toBe('firstlight');
    expect(screen.getByRole('heading', { level: 1, name: 'Configuration' })).toBeTruthy();
  });
});
