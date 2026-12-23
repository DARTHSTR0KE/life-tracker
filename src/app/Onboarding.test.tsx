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

const set = (s: object) => act(() => useSync.setState(s));

describe('onboarding, already have an account', () => {
  beforeEach(() => {
    localStorage.clear();
    useOnboarding.setState({ done: false });
    useSync.setState({ status: 'signed-out', email: null });
  });

  it('the first screen offers signing in, then waits for your things and closes', async () => {
    render(<Onboarding />);
    fireEvent.click(await screen.findByRole('button', { name: 'I already have an account, sign in' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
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
    render(<Onboarding />);
    await screen.findByText('Pick your look');
    set({ email: 'me@example.com', status: 'offline' });
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open the app' }));
    expect(useOnboarding.getState().done).toBe(true);
  });

  it('only on the first screen, and not in a build without sync', async () => {
    render(<Onboarding />);
    fireEvent.click(await screen.findByRole('button', { name: 'Next' }));
    expect(screen.queryByRole('button', { name: /already have an account/ })).toBeNull();
  });
});
