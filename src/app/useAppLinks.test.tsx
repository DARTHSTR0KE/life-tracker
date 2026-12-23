import { act, render } from '@testing-library/react';
import { useEffect } from 'react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// A fake Capacitor App: the app was opened from a widget (lifetracker://today).
const listeners: Record<string, (e: { url: string }) => void> = {};
const getLaunchUrl = vi.fn(async () => ({ url: 'lifetracker://today' }));
vi.mock('@capacitor/app', () => ({
  App: {
    getLaunchUrl,
    addListener: vi.fn(async (name: string, fn: (e: { url: string }) => void) => {
      listeners[name] = fn;
      return { remove: async () => void delete listeners[name] };
    }),
    minimizeApp: vi.fn(),
  },
}));
let notificationOpen: ((route: string) => void) | null = null;
vi.mock('../platform/notifications', () => ({
  onNotificationTap: (open: (route: string) => void) => {
    notificationOpen = open;
    return () => {};
  },
}));

const { useAppLinks } = await import('./useAppLinks');

let path = '';
let go: (to: string) => void = () => {};
function Probe() {
  const navigate = useNavigate();
  useAppLinks(navigate);
  const loc = useLocation();
  go = navigate;
  useEffect(() => {
    path = loc.pathname;
  });
  return null;
}

const settle = () => act(async () => new Promise((r) => setTimeout(r, 20)));

describe('app links', () => {
  beforeEach(() => {
    path = '';
    getLaunchUrl.mockClear();
  });

  it('a widget launch opens its screen once; moving on stays put; new taps still work', async () => {
    render(
      <MemoryRouter initialEntries={['/books']}>
        <Probe />
      </MemoryRouter>,
    );
    await settle();
    expect(path).toBe('/');
    act(() => go('/tasks'));
    await settle();
    await settle();
    expect(path).toBe('/tasks');
    act(() => listeners.appUrlOpen({ url: 'lifetracker://books' }));
    await settle();
    expect(path).toBe('/books');
    act(() => notificationOpen?.('/special'));
    await settle();
    expect(path).toBe('/special');
    act(() => go('/tasks'));
    await settle();
    expect(path).toBe('/tasks');
    expect(getLaunchUrl).toHaveBeenCalledTimes(1);
  });
});
