import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The phone app, on a phone that had already saved the empty range.
vi.hoisted(() =>
  localStorage.setItem(
    'lt-steps-check',
    '{"attemptAt":"2026-12-22T10:00:20.000Z","readAt":null,"raw":null,"range":{"start":"","end":""},"status":"granted","error":"Timed out after 20 s (steps read)","noRecords":false}',
  ),
);
const phone = vi.hoisted(() => ({ health: 'granted', notify: 'granted' }));
const watch = vi.hoisted(() => ({}));
vi.mock('../platform/watch', () => ({ watchStatus: async () => ({ ...watch }), sendToWatch: async () => true, testWatch: async () => null, lastBuzzes: async () => [] }));
vi.mock('../platform/native', () => ({ isAndroid: () => true }));
vi.mock('../platform/health', async (original) => ({ ...(await original<object>()), healthStatus: async () => ({ kind: phone.health, background: true }) }));
vi.mock('../platform/notifications', () => ({ notificationPermission: async () => phone.notify, requestNotificationPermission: async () => 'granted' }));
vi.mock('../data/sync/syncStore', async () => {
  const { create } = await import('zustand');
  return { useSync: create(() => ({ status: 'signed-out', email: null, pending: 0, lastSyncedAt: null, error: null })), syncNow: vi.fn(), signOut: vi.fn(), signInWithPassword: vi.fn(), sendCode: vi.fn(), verifyCode: vi.fn() };
});
const broken = vi.hoisted(() => ({ look: false }));
vi.mock('./settings/LookPage', () => ({
  LookPage: () => {
    if (broken.look) throw new RangeError('Invalid time value');
    return <p>Themes</p>;
  },
}));

import { updateSettings } from '../data/base';
import { useSync } from '../data/sync/syncStore';
import { findIn } from '../rules/find';
import { MY_DAY } from '../rules/myDay';
import { problems } from '../platform/problems';
import { SettingsScreen } from './SettingsScreen';
import { FIND, OLD_GROUPS } from './settings/pages';

const Where = () => <p data-testid="where">{useLocation().pathname}</p>;
const open = (at = '/me/settings') =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <Where />
      <Routes>
        <Route path="/me/settings" element={<SettingsScreen />} />
        <Route path="/me/settings/:page" element={<SettingsScreen />} />
        <Route path="*" element={null} />
      </Routes>
    </MemoryRouter>,
  );
const where = () => screen.getByTestId('where').textContent;

describe('Settings', () => {
  beforeEach(() => {
    broken.look = false;
    Object.assign(phone, { health: 'granted', notify: 'granted' });
    act(() => useSync.setState({ status: 'signed-out', error: null }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('opens on a phone that saved an empty range after a timeout, the details included', async () => {
    open('/me/settings/habits');
    fireEvent.click(await screen.findByRole('button', { name: 'More' }));
    fireEvent.click(await screen.findByRole('button', { name: 'What is wrong?' }));
    expect(screen.getByLabelText('Steps check details').textContent).toContain('Range read—');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a broken page shows its error, is kept for a report, and the list and Sign in still work', async () => {
    broken.look = true;
    const view = open('/me/settings/look');
    const card = await screen.findByRole('alert');
    expect(card.textContent).toContain('How it looks hit a snag');
    expect(card.textContent).toContain('RangeError: Invalid time value');
    expect(problems()[0]).toMatchObject({ where: 'How it looks', text: 'RangeError: Invalid time value' });
    broken.look = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Themes')).toBeTruthy();
    view.unmount();
    open('/me/settings/account');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('dialog', { name: 'Sign in' })).toBeTruthy();
  });

  it('every row says what it is set to now', async () => {
    open();
    for (const [title, value] of [['How it looks', 'Vice Nights'], ['My day', 'Not said yet'], ['Every day', '4 habits'], ['Reminders and focus', 'Six a day'], ['This phone', ''], ['Watch', '']])
      expect((await screen.findByRole('link', { name: new RegExp(`^${title}`) })).textContent).toContain(value);
  });

  it('one line that needs him, the most important one only', async () => {
    Object.assign(phone, { health: 'denied', notify: 'prompt' });
    open();
    expect(await screen.findByText('Sign in, so your phone, laptop and watch show the same day')).toBeTruthy();
    act(() => useSync.setState({ status: 'error' }));
    expect(screen.getByText('Syncing isn’t working right now')).toBeTruthy();
    act(() => useSync.setState({ status: 'synced' }));
    fireEvent.click(await screen.findByText('Reminders need your permission'));
    await screen.findByText('Steps need your permission');
    expect(screen.queryByText(/Reminders need/)).toBeNull();
  });

  it('nothing to say when all is well', async () => {
    act(() => useSync.setState({ status: 'synced' }));
    open();
    await screen.findByRole('link', { name: /^Every day/ });
    await act(async () => updateSettings({ myDay: MY_DAY }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'This needs you' })).toBeNull());
  });

  it('the watch: none, without its app, and all there', async () => {
    const see = async (s: object) => {
      Object.assign(watch, { watch: null, near: true, app: true, face: null, active: true, problem: null, sentAt: 0, ...s });
      const view = open('/me/settings/watch');
      await waitFor(() => expect(view.container.textContent).not.toContain('Looking'));
      const text = view.container.textContent!;
      const more = screen.queryByRole('button', { name: 'More' });
      if (more) fireEvent.click(more);
      const button = screen.queryByRole('button', { name: 'Send to my watch' });
      const all = view.container.textContent!;
      view.unmount();
      return { text: more ? all : text, button: !!button };
    };
    expect(await see({})).toMatchObject({ text: expect.stringContaining('No watch near'), button: false });
    expect(await see({ watch: 'Galaxy Watch6', app: false })).toMatchObject({ text: expect.stringContaining('goes on once from the laptop'), button: false });
    const all = await see({ watch: 'Galaxy Watch6', face: 'skylinespecial', sentAt: Date.parse('2026-12-22T14:05:00+05:30') });
    expect(all.button).toBe(true);
    expect(all.text).toContain('Skyline, a day for two');
    expect(all.text).toMatch(/, 2:05 pm/);
    expect((await see({ watch: 'Galaxy Watch6', face: 'vice', active: false })).text).toContain('hold your watch face and choose Round trip');
  });

  it('old links land in the right place', () => {
    for (const [old, to] of Object.entries(OLD_GROUPS)) {
      const view = open(`/me/settings?go=${old}`);
      expect(where()).toBe(to);
      view.unmount();
    }
    open('/me/settings/nothing-here');
    expect(where()).toBe('/me/settings');
  });

  it('every setting is found by its old and its new name', () => {
    const go = (typed: string) => findIn(typed, FIND, 3).map((f) => f.to);
    const look = '/me/settings/look', day = '/me/settings/day', habits = '/me/settings/habits', remind = '/me/settings/reminders', device = '/me/settings/device';
    for (const [typed, to] of [
      ['theme', look], ['sounds', look], ['cute moments', look], ['reduce motion', look], ['less motion', look],
      ['quiet hours', day], ['work hours', day], ['day rolls over', day], ['weekends', day], ['my day', day],
      ['steps target', habits], ['reading', habits], ['health connect settings', habits], ['steps check', habits], ['streak', habits],
      ['nudge style', remind], ['persistent', remind], ['quiet while i sleep', remind], ['bedtime', remind], ['special days', remind], ['focus timer', remind], ['break reminder', remind],
      ['phone notifications', device], ['app icon', device], ['widgets', device], ['quick note', device], ['start with windows', device], ['floating panel', device],
      ['sync', '/me/settings/account'], ['sign out', device], ['pictures move', look], ['bigger words', look], ['day and night', look], ['rest day', habits], ['how’s it going', remind], ['never before', remind], ['export', '/me/settings/backup'], ['import', '/me/settings/backup'],
      ['report a problem', '/me/settings/problem'], ['sample days', '/me/settings/about'], ['reset local data', '/me/settings/fresh'], ['start fresh', '/me/settings/fresh'], ['partner', '/me/settings/account'],
    ])
      expect(go(typed), typed).toContain(to);
  });
});
