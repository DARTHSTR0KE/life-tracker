import 'fake-indexeddb/auto';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The phone app, on a phone that had already saved the empty range.
vi.hoisted(() =>
  localStorage.setItem(
    'lt-steps-check',
    '{"attemptAt":"2026-12-22T10:00:20.000Z","readAt":null,"raw":null,"range":{"start":"","end":""},"status":"granted","error":"Timed out after 20 s (steps read)","noRecords":false}',
  ),
);
vi.mock('../platform/native', () => ({ isAndroid: () => true }));
vi.mock('../platform/health', async (original) => ({ ...(await original<object>()), healthStatus: async () => ({ kind: 'granted', background: true }) }));
vi.mock('../platform/notifications', () => ({ notificationPermission: async () => 'granted', requestNotificationPermission: async () => 'granted' }));
vi.mock('../data/sync/syncStore', async () => {
  const { create } = await import('zustand');
  return { useSync: create(() => ({ status: 'signed-out', email: null, pending: 0, lastSyncedAt: null, error: null })), syncNow: vi.fn(), signOut: vi.fn(), signInWithPassword: vi.fn(), sendCode: vi.fn(), verifyCode: vi.fn() };
});
const picker = vi.hoisted(() => ({ broken: false }));
vi.mock('../components/ThemePicker', () => ({
  ThemePicker: () => {
    if (picker.broken) throw new RangeError('Invalid time value');
    return <p>Themes</p>;
  },
}));

import { SettingsScreen } from './SettingsScreen';

const open = () =>
  render(
    <MemoryRouter>
      <SettingsScreen />
    </MemoryRouter>,
  );

describe('Settings', () => {
  beforeEach(() => {
    picker.broken = false;
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('opens on a phone that saved an empty range after a timeout, Details included', async () => {
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Details' }));
    expect(screen.getByLabelText('Steps check details').textContent).toContain('Range read—');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('one broken group shows its error and leaves the rest, Sign in included', async () => {
    picker.broken = true;
    open();
    const card = await screen.findByRole('alert');
    expect(card.textContent).toContain('Look hit a snag');
    expect(card.textContent).toContain('RangeError: Invalid time value');
    for (const g of ['Focus & nudges', 'People & time', 'Account', 'Testing']) expect(screen.getByRole('region', { name: g })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('dialog', { name: 'Sign in to sync' })).toBeTruthy();
    picker.broken = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Themes')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
