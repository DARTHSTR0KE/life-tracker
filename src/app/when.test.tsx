import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded, getSettings } from '../data/base';
import { db } from '../data/db';
import { addNote, addTask, placeTask, planTask, startFocus } from '../data/tasksRepo';
import { startTry } from '../data/triesRepo';
import { useFeedback } from './feedback';
import { AddTask } from './tasks/AddTask';
import { SortScreen } from './tasks/SortScreen';
import { DayScreen } from './day/DayScreen';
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

it('Add a task: one tap for later today, this week or someday; the star is his alone', async () => {
  const q = await addPage('Edit the film');
  await click(q.getByRole('radio', { name: '30 min' }));
  expect(await screen.findByText('Done around 2:00 pm with this one.')).toBeTruthy();
  await click(await button('Later today'));
  await waitFor(async () => expect(await saved('Edit the film')).toMatchObject({ plan_day: '2026-12-22', plan_time: null, due_date: null, estimate_min: 30, quadrant: 3, remind_again: false }));
  expect(useFeedback.getState().toast?.text).toBe('Added to later today');
  await act(async () => void (await useFeedback.getState().toast!.undo!()));
  expect((await saved('Edit the film')).deleted_at).toBeTruthy();
  cleanup();
  await addPage('File the tax papers');
  await click(await button('This week'));
  await waitFor(async () => expect(await saved('File the tax papers')).toMatchObject({ plan_day: null, plan_time: null, quadrant: 2 }));
  cleanup();
  await addPage('Water the plants');
  await click(await button('More'));
  await click(await screen.findByRole('switch', { name: 'Star it' }));
  await click(await screen.findByRole('switch', { name: 'Keep reminding me' }));
  await click(await button('Later today'));
  await waitFor(async () => expect(await saved('Water the plants')).toMatchObject({ plan_day: '2026-12-22', quadrant: 1, remind_again: true }));
});

it('Add a task: "Take it up now" starts its clock at once, and what was on waits', async () => {
  const first = await add('Annual report', { plan_day: '2026-12-22' });
  await startFocus(first.id, 45);
  at('2026-12-22T13:50');
  await addPage('Call the framer 15');
  await click(await button('Take it up now'));
  await waitFor(async () => expect((await db.focus_sessions.filter((f) => f.actual_min === null).toArray()).map((f) => f.planned_min)).toEqual([15]));
  await waitFor(async () => expect((await getSettings()).focusPaused).toMatchObject({ taskId: first.id, leftMin: 25 }));
});

it('no limit: thirty for today, all of them kept', async () => {
  for (let i = 1; i <= 30; i++) await add(`Thing ${i}`, { quadrant: 3, plan_day: '2026-12-22' });
  show(<DayScreen />);
  await screen.findByText('Thing 30');
  expect(screen.getByRole('button', { name: /^No time yet\s*30/ })).toBeTruthy();
});

it('while he tries a time for everything, the first free time is offered, and the arrows move it', async () => {
  await startTry({ idea: 'give_time', reason: 'forgot', own: null, day: '2026-12-22', before: 5 });
  await add('Something at two', { plan_day: '2026-12-22', plan_time: '14:00', estimate_min: 60 });
  const q = await addPage('Edit the film');
  await click(q.getByRole('radio', { name: '30 min' }));
  await click(await button('Later today'));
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

it('under More: the day it has to be done by is its own field, and small steps', async () => {
  const q = await addPage('File the papers');
  await click(await button('More'));
  fireEvent.change(q.getByLabelText('Has to be done by'), { target: { value: '2026-12-31' } });
  fireEvent.change(q.getByLabelText(/step/i, { selector: 'input' }), { target: { value: 'Find the folder' } });
  fireEvent.keyDown(q.getByLabelText(/step/i, { selector: 'input' }), { key: 'Enter' });
  await click(await button('Someday'));
  await waitFor(async () => expect(await saved('File the papers')).toMatchObject({ plan_day: null, plan_time: null, due_date: '2026-12-31', quadrant: 4 }));
  expect((await db.task_steps.toArray()).map((s) => s.title)).toEqual(['Find the folder']);
});

it('what is typed in the line is not asked again', async () => {
  await addPage('gym at 7 pm');
  await click(await button('Add at 7:00 pm'));
  await waitFor(async () => expect(await saved('Gym')).toMatchObject({ plan_day: '2026-12-22', plan_time: '19:00', due_date: null }));
  cleanup();
  await addPage('dentist at 7 tomorrow');
  await click(await button('Add tomorrow at 7:00 am'));
  await waitFor(async () => expect(await saved('Dentist')).toMatchObject({ plan_day: '2026-12-23', plan_time: '07:00', due_date: null }));
  cleanup();
  await addPage('send the form by friday');
  await click(await button('This week'));
  await waitFor(async () => expect(await saved('Send the form')).toMatchObject({ plan_day: null, due_date: '2026-12-25' }));
});

it('sorting a note for today; going back leaves the note, and Undo gives it back', async () => {
  await addNote('Fix the lamp');
  show(<SortScreen />);
  await click(await button('Today'));
  await click(await button('Back'));
  expect(await db.tasks.count()).toBe(0);
  await click(await button('Today'));
  await click(await button('Later today'));
  await waitFor(async () => expect((await saved('Fix the lamp')).plan_day).toBe('2026-12-22'));
  await waitFor(async () => expect((await db.brain_dump.toArray())[0].sorted_at).toBeTruthy());
  await waitFor(() => expect(useFeedback.getState().toast?.undo).toBeTruthy());
  await act(async () => void (await useFeedback.getState().toast!.undo!()));
  expect((await db.brain_dump.toArray())[0].sorted_at).toBeNull();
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

it('Set time in his day, typed any way; when it passes nothing looks late', async () => {
  await add('First', { plan_day: '2026-12-22', plan_time: '09:00' });
  await add('Call Asha', { plan_day: '2026-12-22', estimate_min: 15 });
  show(<DayScreen />);
  const field = (await screen.findByRole('textbox', { name: 'Time for Call Asha' })) as HTMLInputElement;
  fireEvent.change(field, { target: { value: '7' } });
  // What it understood stands above the field.
  expect(screen.getByText('7:00 pm', { selector: 'output' })).toBeTruthy();
  await act(async () => void fireEvent.keyDown(field, { key: 'Enter' }));
  await waitFor(async () => expect((await saved('Call Asha')).plan_time).toBe('19:00'));
  expect(await screen.findByText('was at 9:00 am')).toBeTruthy();
  const block = await screen.findByRole('button', { name: /^Call Asha, 7:00 pm/ });
  await act(async () => void fireEvent.keyDown(block, { key: 'ArrowUp' }));
  await waitFor(async () => expect((await saved('Call Asha')).plan_time).toBe('18:45'));
  await act(async () => void fireEvent.keyDown(await screen.findByRole('button', { name: /^Call Asha, 6:45 pm/ }), { key: 'Delete' }));
  await waitFor(async () => expect((await saved('Call Asha')).plan_time).toBeNull());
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
