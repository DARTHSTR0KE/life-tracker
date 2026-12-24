import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded } from '../data/base';
import { db } from '../data/db';
import { addNote, addTask, placeTask, planTask } from '../data/tasksRepo';
import { NewTaskSheet } from './NewTaskSheet';
import { QuickAddBar } from './QuickAdd';
import { TasksScreen } from './TasksScreen';
import { TodayScreen } from './TodayScreen';
import { useWhenAsk, WhenAsk } from './WhenSheet';

const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const add = (title: string, p: object = {}) => addTask({ list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [], title, ...p });
const show = (el: React.ReactNode) => render(<MemoryRouter>{el}<WhenAsk /></MemoryRouter>);
const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const saved = async (title: string) => (await db.tasks.filter((t) => t.title === title).first())!;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  useWhenAsk.getState().hide();
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-22T13:30');
  await ensureSeeded();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const newTask = async (title: string) => {
  show(<NewTaskSheet onClose={() => {}} />);
  const q = within(await screen.findByRole('dialog', { name: 'New task' }));
  fireEvent.change(q.getByLabelText('What is it?'), { target: { value: title } });
  await click(q.getByRole('radio', { name: 'Matters today' }));
  return q;
};
const save = () => click(document.querySelector<HTMLElement>('form button[type="submit"]')!);

it('New task asks, and has to be answered; the first free time is filled in', async () => {
  await add('Something at two', { plan_day: '2026-12-22', plan_time: '14:00', estimate_min: 60 });
  const q = await newTask('Edit the film');
  await save();
  expect(q.getByText(/Say when you will pick it up/)).toBeTruthy();
  expect(await saved('Edit the film')).toBeUndefined();
  await click(q.getByRole('radio', { name: 'Today' }));
  const on = q.getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true' && /\d\d:\d\d/.test(r.textContent!));
  expect(on).toHaveLength(1);
  const time = /\d\d:\d\d/.exec(on[0].textContent!)![0];
  expect(time >= '13:30' && time !== '14:00').toBe(true);
  await save();
  await waitFor(async () => expect(await saved('Edit the film')).toMatchObject({ plan_day: '2026-12-22', plan_time: time, due_date: null }));
});

it('“Not sure yet” is one tap; the day it has to be done by is its own field', async () => {
  const q = await newTask('File the tax papers');
  await click(q.getByRole('radio', { name: 'Not sure yet' }));
  fireEvent.change(q.getByLabelText('Has to be done by'), { target: { value: '2026-12-31' } });
  await save();
  await waitFor(async () => expect(await saved('File the tax papers')).toMatchObject({ plan_day: null, plan_time: null, due_date: '2026-12-31' }));
});

it('Quick add: one line to tap or skip, and a time typed is not asked again', async () => {
  show(<QuickAddBar tab="today" focus={false} onMore={() => {}} />);
  const input = screen.getByLabelText('Quick add');
  fireEvent.change(input, { target: { value: 'call the bank' } });
  const line = within(screen.getByRole('group', { name: 'When will you pick it up?' }));
  await click(line.getByRole('button', { name: /Evening/ }));
  expect(screen.queryByRole('group', { name: 'When will you pick it up?' })).toBeNull();
  await click(screen.getByRole('button', { name: 'Add' }));
  await waitFor(async () => expect(await saved('Call the bank')).toMatchObject({ plan_day: '2026-12-22', plan_time: '19:00', due_date: null }));

  fireEvent.change(input, { target: { value: 'water the plants' } });
  await click(screen.getByRole('button', { name: 'Add' }));
  await waitFor(async () => expect(await saved('Water the plants')).toMatchObject({ plan_day: null, plan_time: null, due_date: null }));

  fireEvent.change(input, { target: { value: 'gym at 7 tomorrow' } });
  expect(screen.queryByRole('group', { name: 'When will you pick it up?' })).toBeNull();
  fireEvent.change(input, { target: { value: 'send the form by friday' } });
  await click(screen.getByRole('button', { name: 'Add' }));
  await waitFor(async () => expect(await saved('Send the form')).toMatchObject({ plan_day: null, due_date: '2026-12-25' }));
});

it('sorting a note asks too, filled in; closing it leaves the note', async () => {
  await addNote('Fix the lamp');
  show(<TasksScreen />);
  const pick = async () => {
    await click(await screen.findByRole('button', { name: 'Today' }));
    await click(screen.getByRole('button', { name: 'It matters' }));
    return within(await screen.findByRole('dialog', { name: 'When will you pick it up?' }));
  };
  await click((await pick()).getByRole('button', { name: /Close/ }));
  expect(await db.tasks.count()).toBe(0);
  const q = await pick();
  await click(q.getByRole('button', { name: 'Save' }));
  await waitFor(async () => expect((await saved('Fix the lamp')).plan_day).toBe('2026-12-22'));
  expect((await saved('Fix the lamp')).plan_time).toBeTruthy();
});

it('tap the time on the route to change it; when it passes nothing looks late', async () => {
  await add('First', { plan_day: '2026-12-22', plan_time: '09:00' });
  await add('Call Asha', { plan_day: '2026-12-22', plan_time: '16:00' });
  show(<TodayScreen />);
  await click(await screen.findByRole('button', { name: /^See the whole day/ }));
  await click(await screen.findByRole('button', { name: 'Call Asha: 16:00, change the time' }));
  const q = within(await screen.findByRole('dialog', { name: 'When will you pick it up?' }));
  await click(q.getByRole('radio', { name: /Evening/ }));
  await click(q.getByRole('button', { name: 'Save' }));
  await waitFor(async () => expect((await saved('Call Asha')).plan_time).toBe('19:00'));
  expect(document.body.textContent).not.toMatch(/overdue|\blate\b|missed/i);
});

it('a “done by” day set apart stays when the day moves; the old pair moves together', async () => {
  const own = await add('Own', { plan_day: '2026-12-21', due_date: '2026-12-22' });
  const pair = await add('Pair', { plan_day: '2026-12-22', due_date: '2026-12-22' });
  await placeTask(own.id, 'tomorrow');
  const undo = await planTask(pair.id, '2026-12-24', '10:00');
  expect(await db.tasks.get(own.id)).toMatchObject({ plan_day: '2026-12-23', due_date: '2026-12-22' });
  expect(await db.tasks.get(pair.id)).toMatchObject({ plan_day: '2026-12-24', due_date: '2026-12-24' });
  await undo();
  expect(await db.tasks.get(pair.id)).toMatchObject({ plan_day: '2026-12-22', plan_time: null, due_date: '2026-12-22' });
});
