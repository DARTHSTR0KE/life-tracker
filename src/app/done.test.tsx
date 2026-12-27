import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Deck } from '../components/Deck';
import { Toast } from '../components/Toast';
import { linesFor } from '../content/messages';
import { ensureSeeded } from '../data/base';
import { db } from '../data/db';
import { addTask, startFocus } from '../data/tasksRepo';
import type { DeckCard } from '../rules/deck';
import { balances } from '../rules/ledger';
import { useThemeStore } from '../theme/themeStore';
import { useFeedback } from './feedback';
import { finishTask } from './moments';
import { TasksScreen } from './tasks/TasksScreen';

const add = (title: string) => addTask({ title, list: 'work', quadrant: 1, estimate_min: 30, due_date: null, steps: [], plan_day: '2026-12-22' });
const sum = async () => balances(await db.ledger.toArray());
const status = async (id: string) => (await db.tasks.get(id))!.status;
const card = () => screen.getByRole('status');
const click = async (el: HTMLElement) => act(async () => void fireEvent.click(el));

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-22T15:00:00+05:30'));
  useThemeStore.setState({ theme: 'firstlight' });
  useFeedback.setState({ toast: null, scene: null });
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('the card says plainly what is done, then one line of the mentor and the points; Undo, and Undo of that', async () => {
  const t = await add('Edit the event reel');
  const before = await sum();
  await startFocus(t.id, 25);
  render(<Toast />);
  await act(() => finishTask(t));
  expect(card().textContent).toContain('Edit the event reel, done');
  expect(linesFor('firstlight', 'task_cleared').some((l) => card().textContent!.includes(l))).toBe(true);
  expect(card().textContent).toMatch(/\+\d+ CR, \+\d+ XP/);
  expect(card().textContent).not.toMatch(/Next up|on this|\?\.|\.\./);
  await click(screen.getByRole('button', { name: 'Undo' }));
  await waitFor(async () => expect(await status(t.id)).toBe('open'));
  await waitFor(() => expect(card().textContent).toContain('Open again.'));
  expect((await sum()).xp).toBe(before.xp);
  // The clock that ended with it stays ended.
  expect((await db.focus_sessions.toArray()).every((f) => f.actual_min !== null)).toBe(true);
  await click(screen.getByRole('button', { name: 'Undo' }));
  await waitFor(async () => expect(await status(t.id)).toBe('done'));
});

it('it stays ten seconds with an Undo, six without', async () => {
  vi.useRealTimers();
  vi.useFakeTimers();
  render(<Toast />);
  act(() => useFeedback.getState().say('Saved.'));
  act(() => void vi.advanceTimersByTime(6100));
  expect(screen.queryByRole('status')).toBeNull();
  act(() => useFeedback.getState().showScene('task_cleared', { task: 'A', pts: 1, xp: 1 }, async () => undefined));
  act(() => void vi.advanceTimersByTime(9900));
  expect(card()).toBeTruthy();
  act(() => void vi.advanceTimersByTime(200));
  expect(screen.queryByRole('status')).toBeNull();
});

it('under Tasks a tap on the tick of something done opens it again', async () => {
  const t = await add('Website copy');
  await finishTask(t);
  useFeedback.setState({ toast: null, scene: null });
  render(
    <MemoryRouter>
      <TasksScreen />
      <Toast />
    </MemoryRouter>,
  );
  await click(await screen.findByRole('checkbox', { name: 'Website copy', checked: true }));
  await waitFor(async () => expect(await status(t.id)).toBe('open'));
  await waitFor(() => expect(card().textContent).toContain('Open again.'));
});

it('Today has one card, with nothing behind it', () => {
  const of = (id: string): DeckCard => ({ id, kind: 'task', sub: 'Next', title: `Task ${id}`, act: 'done', f: null }) as DeckCard;
  const { container } = render(<Deck cards={['a', 'b', 'c'].map(of)} onAct={() => true} onOpen={() => {}} pointsOf={() => 20} />);
  expect(container.querySelectorAll('section')).toHaveLength(1);
  expect(screen.getByRole('region', { name: 'Now' }).textContent).toContain('Task a');
  fireEvent.click(screen.getByRole('button', { name: 'Done: Task a' }));
  // It flies off, and the next one is there.
  expect(container.querySelectorAll('section:not([aria-hidden=true])')).toHaveLength(1);
  expect(screen.getByRole('region', { name: 'Now' }).textContent).toContain('Task b');
});
