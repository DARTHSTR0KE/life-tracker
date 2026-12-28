import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded } from '../data/base';
import { db } from '../data/db';
import { addNote, addTask, placeTask, planTask } from '../data/tasksRepo';
import { useFeedback } from './feedback';
import { AddTask } from './tasks/AddTask';
import { SortScreen } from './tasks/SortScreen';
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

const addPage = async (title: string) => {
  show(<AddTask onClose={() => {}} />);
  const q = within(await screen.findByRole('dialog', { name: 'Add a task' }));
  type(title);
  return q;
};
const type = (title: string) => fireEvent.change(screen.getByLabelText('What needs doing?'), { target: { value: title } });
const button = (name: string | RegExp) => screen.findByRole('button', { name });

it('Add a task: today gets the first free time, and the arrows move it', async () => {
  await add('Something at two', { plan_day: '2026-12-22', plan_time: '14:00', estimate_min: 60 });
  const q = await addPage('Edit the film');
  await click(q.getByRole('radio', { name: '30 min' }));
  await click(await button('Find me a time'));
  expect(await screen.findByRole('heading', { name: 'It fits at 1:30 pm' })).toBeTruthy();
  await screen.findByText('Something at two');
  const mine = screen.getByRole('slider');
  fireEvent.keyDown(mine, { key: 'ArrowDown' });
  fireEvent.keyDown(mine, { key: 'PageDown' });
  expect(mine.getAttribute('aria-valuetext')).toBe('2:35 pm');
  expect(screen.getByRole('dialog').textContent).toContain('At the same time as Something at two');
  await click(await button('Add at 2:35 pm'));
  await waitFor(async () => expect(await saved('Edit the film')).toMatchObject({ plan_day: '2026-12-22', plan_time: '14:35', due_date: null, estimate_min: 30, quadrant: 3 }));
});

it('a time he types: read when he leaves the field; the row and the button follow; what has passed is tomorrow', async () => {
  await addPage('Call the framer');
  await click(await button('Find me a time'));
  const field = (await screen.findByRole('textbox', { name: 'The time' })) as HTMLInputElement;
  expect(field.inputMode).toBe('numeric');
  const type = async (text: string) => {
    await act(async () => void (field.focus(), fireEvent.change(field, { target: { value: text } })));
    await act(async () => void fireEvent.blur(field));
  };
  await type('2115');
  expect(await button('Add at 9:15 pm')).toBeTruthy();
  expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toBe('9:15 pm');
  await type('soon');
  expect(field.value).toBe('9:15 pm');
  await click(await button('Five minutes later'));
  expect(await button('Add at 9:20 pm')).toBeTruthy();
  await type('9 am');
  expect(await screen.findByRole('heading', { name: 'Tomorrow at 9:00 am' })).toBeTruthy();
  expect(screen.getByRole('dialog').textContent).toContain('That time has passed today.');
  await click(await button('Add tomorrow at 9:00 am'));
  await waitFor(async () => expect(await saved('Call the framer')).toMatchObject({ plan_day: '2026-12-23', plan_time: '09:00' }));
});

it('“Pick another day”: this week, someday, a day, or today without a time', async () => {
  await addPage('File the tax papers');
  await click(await button('Find me a time'));
  await click(await button('Pick another day'));
  await click(await button('This week'));
  await waitFor(async () => expect(await saved('File the tax papers')).toMatchObject({ plan_day: null, plan_time: null, quadrant: 2 }));
  cleanup();
  await addPage('Water the plants');
  await click(await button('Find me a time'));
  await click(await button('Pick another day'));
  await click(await button('Today, any time'));
  await waitFor(async () => expect(await saved('Water the plants')).toMatchObject({ plan_day: '2026-12-22', plan_time: null }));
});

it('under More: the day it has to be done by is its own field, and small steps', async () => {
  const q = await addPage('File the papers');
  await click(q.getByRole('radio', { name: 'Someday' }));
  await click(await button('More'));
  fireEvent.change(q.getByLabelText('Has to be done by'), { target: { value: '2026-12-31' } });
  fireEvent.change(q.getByLabelText(/step/i, { selector: 'input' }), { target: { value: 'Find the folder' } });
  fireEvent.keyDown(q.getByLabelText(/step/i, { selector: 'input' }), { key: 'Enter' });
  await click(await button('Keep it for someday'));
  await waitFor(async () => expect(await saved('File the papers')).toMatchObject({ plan_day: null, plan_time: null, due_date: '2026-12-31', quadrant: 4 }));
  expect((await db.task_steps.toArray()).map((s) => s.title)).toEqual(['Find the folder']);
});

it('what is typed in the line is not asked again', async () => {
  const q = await addPage('gym at 7 tomorrow');
  expect(q.queryByRole('radiogroup', { name: 'When?' })).toBeNull();
  await click(await button('Add it'));
  await waitFor(async () => expect(await saved('Gym')).toMatchObject({ plan_day: '2026-12-23', plan_time: '07:00', due_date: null }));
  cleanup();
  await addPage('send the form by friday');
  await click(await button('Add it'));
  await waitFor(async () => expect(await saved('Send the form')).toMatchObject({ plan_day: null, due_date: '2026-12-25' }));
});

it('sorting a note for today asks for its time; going back leaves the note', async () => {
  await addNote('Fix the lamp');
  show(<SortScreen />);
  await click(await button('Today'));
  await click(await button('Back'));
  expect(await db.tasks.count()).toBe(0);
  await click(await button('Today'));
  await click(await button('Find me a time'));
  await click(await button(/^Add at/));
  await waitFor(async () => expect((await saved('Fix the lamp')).plan_day).toBe('2026-12-22'));
  expect((await saved('Fix the lamp')).plan_time).toBeTruthy();
  expect((await db.brain_dump.toArray())[0].sorted_at).toBeTruthy();
});

it('a note can be about Ar, or go away; both come back with Undo', async () => {
  await addNote('She loves the blue lamp');
  show(<SortScreen />);
  await click(await button('Something about Ar'));
  await click(await button('Loves'));
  await waitFor(async () => expect((await db.partner_notes.toArray()).map((n) => [n.category, n.text])).toEqual([['loves', 'She loves the blue lamp']]));
  await waitFor(() => expect(useFeedback.getState().toast?.undo).toBeTruthy());
  await act(async () => void (await useFeedback.getState().toast!.undo!()));
  expect((await db.partner_notes.toArray())[0].deleted_at).toBeTruthy();
  await click(await button('Throw it away'));
  await waitFor(async () => expect((await db.brain_dump.toArray())[0].deleted_at).toBeTruthy());
});

it('tap the time on the route to change it; when it passes nothing looks late', async () => {
  await add('First', { plan_day: '2026-12-22', plan_time: '09:00' });
  await add('Call Asha', { plan_day: '2026-12-22', plan_time: '16:00' });
  show(<TodayScreen />);
  await click(await screen.findByRole('button', { name: /^See the whole day/ }));
  await click(await screen.findByRole('button', { name: 'Call Asha: 4:00 pm, change the time' }));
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
