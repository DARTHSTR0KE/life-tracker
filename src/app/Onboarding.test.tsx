import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../data/sync/syncStore', async () => {
  const { create } = await import('zustand');
  return { useSync: create(() => ({ status: 'signed-out', email: null })), syncNow: vi.fn(), signInWithPassword: vi.fn(async () => {}), sendCode: vi.fn(), verifyCode: vi.fn() };
});

import { signInWithPassword, useSync } from '../data/sync/syncStore';
import { Onboarding } from './Onboarding';
import { useOnboarding } from './onboardingState';
import { MemoryRouter } from 'react-router-dom';
import { ensureSeeded, getSettings } from '../data/base';
import { useThemeStore } from '../theme/themeStore';

const tap = async (name: string | RegExp) => {
  const el = await screen.findByRole('button', { name });
  await act(async () => void fireEvent.click(el));
};
const set = (s: object) => act(() => useSync.setState(s));

describe('onboarding, already have an account', () => {
  beforeEach(async () => {
    localStorage.clear();
    await ensureSeeded();
    useOnboarding.setState({ done: false });
    useSync.setState({ status: 'signed-out', email: null });
  });

  it('six screens, and nothing has to be answered', async () => {
    render(<Onboarding />, { wrapper: MemoryRouter });
    await tap('Not now');
    await screen.findByText('Which world feels like you?');
    await tap(/^Skyline/);
    await tap('This one');
    expect(useThemeStore.getState().theme).toBe('skyline');
    await screen.findByText('When is your day?');
    await tap('Next');
    await waitFor(async () => expect((await getSettings()).myDay).toMatchObject({ wake: '09:00', sleep: '02:00' }));
    await screen.findByText('What do you want to do every day?');
    await tap('Push-ups: more');
    await tap('Next');
    // In a browser there is nothing to allow.
    await screen.findByText('What may I use?');
    await tap('Next');
    await screen.findByText('Meet Doc Ila');
    await tap('Back');
    await tap('Next');
    await tap('Start my first day');
    expect(useOnboarding.getState().done).toBe(true);
    await waitFor(async () => expect((await getSettings()).pushupsADay).toBe(25));
  });

  it('the first screen offers signing in, then waits for your things and closes', async () => {
    render(<Onboarding />, { wrapper: MemoryRouter });
    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret-pass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(signInWithPassword).toHaveBeenCalled());
    set({ email: 'me@example.com', status: 'syncing' });
    expect(screen.getByText('Welcome back')).toBeTruthy();
    expect(useOnboarding.getState().done).toBe(false);
    set({ status: 'synced' });
    expect(useOnboarding.getState().done).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('without internet it says so and never traps you', async () => {
    render(<Onboarding />, { wrapper: MemoryRouter });
    await screen.findByText('Keep it safe');
    set({ email: 'me@example.com', status: 'offline' });
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open the app' }));
    expect(useOnboarding.getState().done).toBe(true);
  });

  it('a build without sync starts with the worlds', async () => {
    useSync.setState({ status: 'off' as never });
    render(<Onboarding />, { wrapper: MemoryRouter });
    await screen.findByText('Which world feels like you?');
    expect(screen.queryByLabelText('Email')).toBeNull();
  });
});
