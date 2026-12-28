import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded } from '../../data/base';
import { db, type Task } from '../../data/db';
import { factOf } from '../../data/factsRepo';
import { setWait } from '../../data/mentorRepo';
import { saveMyDay } from '../../data/myDayRepo';
import { answerSlip } from '../../data/slipsRepo';
import { addNote, addTask, planTask, startFocus } from '../../data/tasksRepo';
import { MY_DAY } from '../../rules/myDay';
import { AppRoutes } from '../App';

// Tuesday 22 December: a work day from 11 to 23.
const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const tap = async (name: string | RegExp, role = 'button') => {
  const el = await screen.findByRole(role, { name });
  await act(async () => void fireEvent.click(el));
};
const add = (title: string, more: Partial<Parameters<typeof addTask>[0]> = {}) => addTask({ title, list: 'work', quadrant: 1, estimate_min: 60, due_date: null, steps: [], plan_day: '2026-12-22', ...more });
const get = async (title: string): Promise<Task> => (await db.tasks.toArray()).find((t) => t.title === title && !t.deleted_at)!;
const clock = async () => (await db.focus_sessions.toArray()).find((f) => f.actual_min === null);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-22T11:00');
  await ensureSeeded();
  await saveMyDay(MY_DAY);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('the morning: everything out of his head, two minutes first, two questions, one suggestion, the finish line, and the clock runs', { timeout: 15_000 }, async () => {
  await add('Annual report', { estimate_min: 75, due_date: '2026-12-23' });
  await add('Photo drive');
  await add('Archive');
  await addNote('Pay the plumber');
  open('/plan');
  await tap('Put it all down');
  // A guess changes with a tap; what he adds is on the list at once.
  await tap('Photo drive: 1\u00a0h. Tap to change');
  await waitFor(async () => expect((await get('Photo drive')).estimate_min).toBe(75));
  const more = await screen.findByLabelText('Anything else?');
  fireEvent.change(more, { target: { value: 'call the printer 2 min' } });
  await tap('Add');
  await waitFor(async () => expect(await get('Call the printer')).toMatchObject({ estimate_min: 2, plan_day: '2026-12-22' }));
  await tap('That is everything');
  // The note is a task for today now.
  await screen.findByText('Call the printer');
  expect(await get('Pay the plumber')).toMatchObject({ plan_day: '2026-12-22', estimate_min: 30 });
  await tap('Ask when');
  await tap('Start, 2 min');
  await waitFor(async () => expect((await clock())?.planned_min).toBe(2));
  await screen.findByRole('button', { name: 'Pause' });
  expect(screen.getByText('Ask when')).toBeTruthy();
  await tap('Done');
  // On with the morning: at most two questions, never about what is due today.
  await screen.findByText('What happens if this waits till tomorrow?');
  expect(screen.getByText('Annual report')).toBeTruthy();
  await tap('Someone is stuck');
  fireEvent.change(await screen.findByLabelText('A name, if you like'), { target: { value: 'Meera' } });
  await tap('Go on');
  await screen.findByText('Photo drive');
  await tap('Nothing happens');
  expect(await screen.findByText('Meera is waiting, and it is due tomorrow.', { exact: false })).toBeTruthy();
  expect((await get('Annual report')).wait_who).toBe('Meera');
  await tap('Yes, this one');
  await tap('A rough version, only for me');
  // The end of the morning is his day, with the one he took up running in it.
  expect(await screen.findByRole('heading', { name: 'Your day' })).toBeTruthy();
  expect(await screen.findByRole('button', { name: /^Annual report, 11:00 to/ })).toBeTruthy();
  const report = await get('Annual report');
  expect(report).toMatchObject({ enough: 'rough', plan_day: '2026-12-22' });
  expect(report.plan_time).toBeTruthy();
  expect(await clock()).toMatchObject({ task_id: report.id, planned_min: 20 });
  expect(await db.slips.count()).toBe(0);
});

it('a full day: what has no room is on tomorrow, and that is no slip', async () => {
  for (const t of ['A', 'B', 'C', 'D', 'E']) await add(`Big ${t}`, { estimate_min: 90 });
  open('/plan');
  await tap('Put it all down');
  await screen.findByText('Big E');
  await tap('That is everything');
  await screen.findByText('Big A');
  await tap('Nothing happens');
  await screen.findByText('Big B');
  await tap('Nothing happens');
  await tap('Yes, this one');
  await screen.findByText('Ready to send');
  const days = (await db.tasks.toArray()).map((t) => t.plan_day).sort();
  expect(days).toEqual(['2026-12-22', '2026-12-22', '2026-12-22', '2026-12-23', '2026-12-23']);
  expect(await db.slips.count()).toBe(0);
});

it('something came up: a time of his own, from the next quarter that is half an hour away', async () => {
  const t = await add('Annual report');
  await startFocus(t.id, 20);
  at('2026-12-22T16:12');
  open(`/focus/${t.id}?v=came`);
  await tap('My own time', 'radio');
  const field = (await screen.findByRole('textbox', { name: 'The time' })) as HTMLInputElement;
  expect(field.value).toBe('4:45 pm');
  expect(screen.getByRole('radio', { name: 'Today' }).getAttribute('aria-checked')).toBe('true');
  // It has passed today: tomorrow, and the page says so.
  fireEvent.focus(field);
  fireEvent.change(field, { target: { value: '9.30am' } });
  fireEvent.blur(field);
  expect(screen.getByRole('radio', { name: 'Tomorrow' }).getAttribute('aria-checked')).toBe('true');
  fireEvent.change(screen.getByLabelText('Pick a day'), { target: { value: '2026-12-28' } });
  await tap('Hold it for me');
  await waitFor(async () => expect(await get('Annual report')).toMatchObject({ plan_day: '2026-12-28', plan_time: '09:30', hold_at: '2026-12-28T04:00:00.000Z' }));
});

it('the clock ends: how is it going; something came up, and it comes back at its time', async () => {
  const t = await add('Annual report');
  await startFocus(t.id, 20);
  at('2026-12-22T11:21');
  open(`/focus/${t.id}`);
  await screen.findByText('How’s it going, Ro?');
  await waitFor(async () => expect(await factOf('2026-12-22', 'asks')).toMatch(/^0 .* open round/));
  await screen.findByRole('button', { name: '+15 min' });
  cleanup();
  open(`/focus/${t.id}?v=came`);
  await tap('In 30 minutes, 11:55 am', 'radio');
  fireEvent.change(screen.getByLabelText('Where are you right now?'), { target: { value: 'page 12' } });
  await tap('Hold it for me');
  await screen.findByText('Got it. 11:55 am.');
  expect(await get('Annual report')).toMatchObject({ plan_time: '11:55', hold_line: 'page 12' });
  expect(await clock()).toBeUndefined();
  await waitFor(async () => expect(await factOf('2026-12-22', 'asks')).toMatch(/closed/));
  cleanup();
  at('2026-12-22T11:56');
  open(`/focus/${t.id}`);
  await screen.findByText('You were at: page 12.');
  await tap('Two minutes, just to get in');
  await screen.findByText('Just getting back in');
  expect((await get('Annual report')).hold_at).toBeNull();
});

it('done: a last look when someone waits, then one next thing', async () => {
  const t = await add('Annual report');
  await setWait(t.id, 'stuck', 'Meera');
  await add('Cut list', { estimate_min: 15 });
  await startFocus(t.id, 20);
  open(`/focus/${t.id}`);
  await tap('It’s done');
  await screen.findByText('What is left before Meera can have it?');
  for (const x of ['Read it once', 'Fix one thing', 'Send it to Meera']) await tap(x, 'checkbox');
  expect((await get('Annual report')).status).toBe('open');
  await tap('Gone');
  await screen.findByText('Cut list');
  expect((await get('Annual report')).status).toBe('done');
  await tap('Ten minutes off');
  await screen.findByText(/I’ll ask again at 11:10 am/);
  expect(await factOf('2026-12-22', 'rest')).toBe('2026-12-22T05:40:00.000Z');
});

it('a rough version is enough for today: the rest is on tomorrow, or all of it is done after all', async () => {
  const t = await add('Annual report');
  await startFocus(t.id, 20, 'rough');
  open(`/focus/${t.id}`);
  await tap('It’s done');
  await screen.findByText(/Good enough for today. The rest is tomorrow’s game./);
  expect(await get('Annual report')).toMatchObject({ status: 'open', plan_day: '2026-12-23' });
  expect(await db.slips.count()).toBe(0);
  await tap('All of it is done');
  await waitFor(async () => expect((await get('Annual report')).status).toBe('done'));
});

it('it was too big last time: the smallest part comes before the clock', async () => {
  const t = await add('Annual report');
  await planTask(t.id, '2026-12-23', null);
  await answerSlip((await db.slips.toArray())[0].id, { reason: 'too_big' });
  at('2026-12-23T11:00');
  open('/plan/one');
  await tap('Yes, this one');
  await screen.findByText('What’s the easiest shot on the table?');
  expect(await clock()).toBeUndefined();
  await tap('The first line');
  await screen.findByText('Only: the first line');
  expect((await clock())!.planned_min).toBe(10);
});

it('steps are ticked from the clock, and the whole task can still be finished at once', async () => {
  const t = await add('Annual report', { steps: ['Numbers', 'Text'] });
  await startFocus(t.id, 20);
  open(`/focus/${t.id}`);
  await screen.findByText('Step 1 of 2: Numbers');
  await tap('Step done');
  await screen.findByText('Step 2 of 2: Text');
  await tap('More');
  await tap('The whole task is done');
  await waitFor(async () => expect((await get('Annual report')).status).toBe('done'));
});

it('the day went another way: one small thing, twenty minutes, or nothing', async () => {
  await add('Annual report', { due_date: '2026-12-22' });
  await add('Invoice', { estimate_min: 10 });
  at('2026-12-22T14:40');
  open('/fits');
  await screen.findByText(/It’s 2:40 pm. The old plan is gone./);
  expect(await screen.findByRole('button', { name: /minutes on “Annual report”/ })).toBeTruthy();
  await tap(/“Invoice”/);
  await waitFor(async () => expect((await clock())!.planned_min).toBe(10));
});
