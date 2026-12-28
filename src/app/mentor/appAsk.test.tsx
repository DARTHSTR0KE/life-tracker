// The app and the pop-up are one (docs/FEATURE-ROUND-4.md § 8): one place asks, and what is open comes along.
import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { create } from 'zustand';
import { ensureSeeded } from '../../data/base';
import { db } from '../../data/db';
import { askedToday } from '../../data/mentorRepo';
import { saveMyDay } from '../../data/myDayRepo';
import { addTask, startFocus } from '../../data/tasksRepo';
import { setPopup } from '../../platform/popupPrefs';
import { MY_DAY } from '../../rules/myDay';
import { POPUP } from '../../rules/popup';
import { AppRoutes } from '../App';
import { useFeedback } from '../feedback';
import { PanelScreen } from '../panel/PanelScreen';
import { changeTalk, closeTalk, useTalkState } from './talk';

const useDesk = create(() => ({ front: true }));
const wide = vi.hoisted(() => ({ is: true }));
vi.mock('../../platform/desktop', async (real) => ({ ...(await real<object>()), useFront: () => useDesk((s) => s.front) }));
vi.mock('../../theme/useWide', () => ({ useWide: () => wide.is }));

const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const open = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const tap = async (name: string | RegExp, role = 'button') => {
  const el = await screen.findByRole(role, { name }, { timeout: 4_000 });
  await act(async () => void fireEvent.click(el));
};
const add = (title: string) => addTask({ title, list: 'work', quadrant: 1, estimate_min: 60, due_date: null, steps: [], plan_day: '2026-12-22' });
const clock = async () => (await db.focus_sessions.toArray()).find((f) => f.actual_min === null);
const over = async (id: string) => {
  const s = await startFocus(id, 20);
  await db.focus_sessions.update(s, { started_at: new Date(Date.now() - 21 * 60_000).toISOString() });
};

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  localStorage.setItem('lt-onboarded', '1');
  localStorage.setItem('lt-planned', '2026-12-22');
  wide.is = true;
  useDesk.setState({ front: true });
  setPopup(POPUP);
  closeTalk();
  changeTalk({ seen: null, away: null, kept: null });
  useFeedback.setState({ toast: null, scene: null });
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-22T15:00');
  await ensureSeeded();
  await saveMyDay(MY_DAY);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('on the laptop’s Today the question stands in place of the Now card', async () => {
  const t = await add('Site copy');
  await over(t.id);
  open();
  expect(await screen.findByRole('alertdialog', { name: 'How’s it going, Ro?' }, { timeout: 4_000 })).toBeTruthy();
  expect(screen.queryByRole('region', { name: 'Now' })).toBeNull();
  await tap('+5 min');
  await waitFor(async () => expect(await clock()).toMatchObject({ planned_min: 5 }));
  expect(await screen.findByRole('region', { name: 'Now' })).toBeTruthy();
});

it('on another page it is the same card; a tap on him calls the mentor', async () => {
  const t = await add('Site copy');
  await over(t.id);
  open('/shelf');
  expect(await screen.findByRole('alertdialog', undefined, { timeout: 4_000 })).toBeTruthy();
  await tap('Something else');
  await waitFor(() => expect(useTalkState.getState().view).toBe('other'));
  cleanup();
  closeTalk();
  await db.focus_sessions.clear();
  open();
  await tap('Call the mentor');
  expect(await screen.findByRole('button', { name: 'Pick one thing for me' })).toBeTruthy();
});

it('what is open goes along to the other window, half filled in; only one of them shows it', async () => {
  const t = await add('Annual report');
  await startFocus(t.id, 45);
  open();
  const pop = render(
    <MemoryRouter>
      <PanelScreen />
    </MemoryRouter>,
  );
  await screen.findAllByText('Annual report');
  await act(async () => void fireEvent.click((await screen.findAllByRole('button', { name: 'Help me' }))[0]));
  await tap('Something came up');
  fireEvent.change(await screen.findByLabelText('My own time'), { target: { value: '5:30' } });
  expect(within(pop.container).queryByRole('alertdialog')).toBeNull();
  act(() => useDesk.setState({ front: false }));
  expect(await within(pop.container).findByRole('alertdialog')).toBeTruthy();
  expect(screen.getAllByRole('alertdialog')).toHaveLength(1);
  expect(within(pop.container).getByLabelText<HTMLInputElement>('My own time').value).toBe('5:30');
});

it('on the phone: a sheet over Today; waved away, his clock asks again later', async () => {
  wide.is = false;
  const t = await add('Site copy');
  await over(t.id);
  open();
  expect(await screen.findByRole('dialog', { name: 'Your mentor' }, { timeout: 4_000 })).toBeTruthy();
  await waitFor(async () => expect((await askedToday()).open).toBe(true));
  await act(async () => void fireEvent.keyDown(window, { key: 'Escape' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 3_000 });
  expect((await clock())?.task_id).toBe(t.id);
  at('2026-12-22T15:06');
  cleanup();
  open();
  expect(await screen.findByRole('alertdialog', undefined, { timeout: 4_000 })).toBeTruthy();
});

it('the page of a clock has the same answers, and Ask in 5 min leaves it alone', async () => {
  wide.is = false;
  const t = await add('Site copy');
  await over(t.id);
  open(`/focus/${t.id}`);
  await tap('Ask in 5 min');
  cleanup();
  open(`/focus/${t.id}`);
  expect(await screen.findByRole('button', { name: 'It’s done' }, { timeout: 4_000 })).toBeTruthy();
  expect(screen.queryByRole('button', { name: '+30 min' })).toBeNull();
  cleanup();
  at('2026-12-22T15:07');
  open(`/focus/${t.id}`);
  await tap('+30 min');
  await waitFor(async () => expect(await clock()).toMatchObject({ planned_min: 30 }));
});
