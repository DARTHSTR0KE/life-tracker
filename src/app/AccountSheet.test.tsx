import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(async () => {}),
  sendCode: vi.fn(async () => {}),
  verifyCode: vi.fn(async () => {}),
}));
vi.mock('../data/sync/syncStore', () => auth);

import { AccountSheet } from './AccountSheet';

beforeEach(() => {
  for (const fn of Object.values(auth)) fn.mockClear();
});

describe('AccountSheet', () => {
  it('signs in with email and password by default, then closes', async () => {
    const onClose = vi.fn();
    render(<AccountSheet open onClose={onClose} />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret-pass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(auth.signInWithPassword).toHaveBeenCalledWith('me@example.com', 'secret-pass');
    expect(auth.sendCode).not.toHaveBeenCalled();
  });

  it('shows a calm message when the password is wrong', async () => {
    auth.signInWithPassword.mockRejectedValueOnce(new Error('That email and password don’t match.'));
    const onClose = vi.fn();
    render(<AccountSheet open onClose={onClose} />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'nope' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect((await screen.findByRole('status')).textContent).toContain('don’t match');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the email code as a fallback', async () => {
    const onClose = vi.fn();
    render(<AccountSheet open onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Send me a code instead' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'me@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send me a code' }));
    await waitFor(() => expect(auth.sendCode).toHaveBeenCalledWith('me@example.com'));
    fireEvent.change(await screen.findByLabelText('Code from the email'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(auth.verifyCode).toHaveBeenCalledWith('me@example.com', '123456'));
    expect(onClose).toHaveBeenCalled();
  });
});
