import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useOnlyMine } from '../../data/onlyMine';

const world = vi.hoisted(() => ({ phone: {} as Record<string, unknown>, watch: {} as Record<string, unknown>, why: null as string | null, opened: [] as string[], both: null as boolean | null, last: [] as object[] }));
vi.mock('../../platform/native', () => ({ isAndroid: () => true }));
vi.mock('../../platform/phone', () => ({ phoneReach: async () => ({ ...world.phone }), openReach: async (w: string) => void world.opened.push(w), openBackground: async () => void world.opened.push('battery') }));
vi.mock('../../platform/watch', () => ({ watchStatus: async () => ({ ...world.watch }), testWatch: async (both: boolean) => ((world.both = both), world.why), lastBuzzes: async () => world.last }));
vi.mock('../../platform/notifications', () => ({ requestNotificationPermission: async () => 'denied' }));
const { ReachPage } = await import('./ReachPage');
const { LastBuzzes } = await import('./LastBuzzes');
const { useReachOnce } = await import('./reach');
const { useOnboarding } = await import('../onboardingState');

const Where = () => <p data-testid="where">{useLocation().pathname}</p>;
const show = () => render(<ReachPage />);
const missing = () => screen.queryByRole('list', { name: 'Missing' })?.textContent ?? '';

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '#/';
  Object.assign(world, { phone: { notes: true, exact: true, free: true, samsung: true, live: true }, watch: { watch: 'W', near: true, app: true, quiet: null }, why: null, opened: [], both: null, last: [] });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('shows only what is missing, with a way to mend it; the rest is behind a word', async () => {
  world.phone.free = false;
  show();
  await screen.findByText('Battery: Unrestricted');
  expect(missing()).toContain('Never sleeping apps');
  expect(missing()).not.toContain('Notifications on this phone');
  fireEvent.click(screen.getByRole('button', { name: 'Fix: Battery: Unrestricted' }));
  fireEvent.click(screen.getByRole('button', { name: 'Open: Never sleeping apps' }));
  await waitFor(() => expect(world.opened).toEqual(['battery', 'samsung']));
  // Nobody can read that one, so he says it.
  fireEvent.click(screen.getByRole('button', { name: 'Done: it is ticked there' }));
  await waitFor(() => expect(missing()).not.toContain('Never sleeping apps'));
  fireEvent.click(screen.getByRole('button', { name: 'What is fine' }));
  expect(screen.getByRole('list', { name: 'Fine' }).textContent).toContain('Notifications on this phone');
});

it('sends a test to both, and says why when the watch could not', async () => {
  localStorage.setItem('lt-never-sleeping', '1');
  show();
  await screen.findByText('All good. Your reminders reach you.');
  fireEvent.click(screen.getByRole('button', { name: 'Send me a test' }));
  await screen.findByText('Both should have buzzed now.');
  expect(world.both).toBe(true);
  world.why = 'theatre';
  fireEvent.click(screen.getByRole('button', { name: 'Send me a test' }));
  await screen.findByText('The phone should ring now. Your watch is in Theatre mode.');
});

it('comes by itself once after the update, and again only when something broke', async () => {
  vi.useFakeTimers();
  act(() => useOnboarding.setState({ done: true }));
  const Once = () => (useReachOnce(), null);
  const start = async () => {
    const v = render(<MemoryRouter><Once /><Where /></MemoryRouter>);
    await act(() => vi.advanceTimersByTimeAsync(4500));
    const at = screen.getByTestId('where').textContent;
    v.unmount();
    return at;
  };
  expect(await start()).toBe('/me/settings/reach');
  // He has seen it (the page writes that down).
  const page = show();
  await act(() => vi.advanceTimersByTimeAsync(10));
  page.unmount();
  expect(await start()).toBe('/');
  world.phone.exact = false;
  // Never in the middle of something.
  window.location.hash = '#/focus/x';
  expect(await start()).toBe('/');
  window.location.hash = '#/';
  expect(await start()).toBe('/me/settings/reach');
});

it('the last five, and no name while only his own things show', async () => {
  const at = Date.parse('2026-12-22T15:00:00+05:30');
  world.last = [{ at: at + 70 * 60_000, name: 'Gym', why: 'charging', phone: true }, { at, name: 'Call the bank', why: null, phone: false }];
  render(<LastBuzzes />);
  await screen.findByText('3:00 pm, Call the bank: buzzed');
  screen.getByText('4:10 pm, Gym: the watch was charging, the phone rang');
  act(() => useOnlyMine.setState({ until: Date.now() + 3_600_000 }));
  screen.getByText('4:10 pm: the watch was charging, the phone rang');
  act(() => useOnlyMine.setState({ until: null }));
});
