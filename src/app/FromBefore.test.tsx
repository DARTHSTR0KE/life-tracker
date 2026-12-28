import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded } from '../data/base';
import { db } from '../data/db';
import { addTask } from '../data/tasksRepo';
import { useFeedback } from './feedback';
import { TasksScreen } from './tasks/TasksScreen';
import { DayScreen } from './day/DayScreen';

const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const add = (title: string, p: object = {}) => addTask({ list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [], title, ...p });
const show = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>);
const group = () => screen.findByRole('region', { name: 'From before' });
const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const plan = async (title: string) => (await db.tasks.filter((t) => t.title === title).first())!;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-22T12:00');
  await ensureSeeded();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('Today: a quiet group with its own number, not in "left"; Today, Pick a day and Someday', async () => {
  await add('Old one');
  await add('Old two');
  await add('Old three');
  at('2026-12-24T12:00');
  await add('New');
  show(<DayScreen />);
  const g = within(await group());
  // At the end of the list, closed, until he wants it.
  expect(g.queryByRole('button', { name: 'Old one: today' })).toBeNull();
  await click(g.getByRole('button', { name: /From before/ }));
  expect(g.getByRole('button', { name: /From before/ }).textContent).toContain('3');
  expect(screen.getByText(/^1 to do/)).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/overdue|late\b/i);

  await click(g.getByRole('button', { name: 'Old one: today' }));
  await waitFor(async () => expect((await plan('Old one')).plan_day).toBe('2026-12-24'));
  await waitFor(() => expect(screen.getByText(/^2 to do/)).toBeTruthy());

  await click(g.getByRole('button', { name: 'Old two: pick a day' }));
  const sheet = within(await screen.findByRole('dialog', { name: 'When will you pick it up?' }));
  expect(sheet.queryByRole('radio', { name: 'Not sure yet' })).toBeNull();
  fireEvent.change(sheet.getByLabelText('Pick a day'), { target: { value: '2026-12-28' } });
  await click(sheet.getByRole('button', { name: 'Save' }));
  await waitFor(async () => expect((await plan('Old two')).plan_day).toBe('2026-12-28'));

  await click(g.getByRole('button', { name: 'Old three: someday' }));
  await waitFor(async () => expect((await plan('Old three')).quadrant).toBe(4));
  await waitFor(() => expect(screen.queryByRole('region', { name: 'From before' })).toBeNull());
});

it('closed with more than three; all at once, with one Undo', async () => {
  for (const n of [1, 2, 3, 4]) await add(`Old ${n}`);
  at('2026-12-24T12:00');
  show(<TasksScreen />);
  const g = within(await group());
  expect(g.queryByText('Old 1')).toBeNull();
  await click(g.getByRole('button', { name: /From before/ }));
  expect(g.getByText('Old 1')).toBeTruthy();
  await click(g.getByRole('button', { name: 'Bring all to today' }));
  await waitFor(async () => expect(await db.tasks.filter((t) => t.plan_day === '2026-12-24').count()).toBe(4));
  expect(useFeedback.getState().toast?.text).toBe('4 moved to today.');
  await act(async () => void (await useFeedback.getState().toast!.undo!()));
  expect(await db.tasks.filter((t) => t.plan_day === '2026-12-24').count()).toBe(0);
});
