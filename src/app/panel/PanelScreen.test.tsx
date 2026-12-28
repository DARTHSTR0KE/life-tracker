import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded } from '../../data/base';
import { db } from '../../data/db';
import { factOf } from '../../data/factsRepo';
import { askedToday, holdTask, setEnough } from '../../data/mentorRepo';
import { saveMyDay } from '../../data/myDayRepo';
import { addTask, planTask, startFocus } from '../../data/tasksRepo';
import { MY_DAY } from '../../rules/myDay';
import { useFeedback } from '../feedback';
import { PanelScreen } from './PanelScreen';

const opened: string[] = [];
vi.mock('../../platform/desktop', async (real) => ({ ...(await real<object>()), openInMain: async (to: string) => void opened.push(to) }));

// Tuesday 22 December: a work day from 11 to 23.
const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const show = (mode: 'small' | 'open' = 'small') => {
  localStorage.setItem('lt-panel-mode', mode === 'small' ? 'pill' : 'expanded');
  localStorage.setItem('lt-planned', '2026-12-22');
  return render(
    <MemoryRouter>
      <PanelScreen />
    </MemoryRouter>,
  );
};
const tap = async (name: string | RegExp, role = 'button') => {
  const el = await screen.findByRole(role, { name });
  await act(async () => void fireEvent.click(el));
};
const add = (title: string, more: Partial<Parameters<typeof addTask>[0]> = {}) => addTask({ title, list: 'work', quadrant: 1, estimate_min: 60, due_date: null, steps: [], plan_day: '2026-12-22', ...more });
const clock = async () => (await db.focus_sessions.toArray()).find((f) => f.actual_min === null);
/** The clock ran for so long already. */
const ran = async (id: string, ago: number, planned: number) => {
  const s = await startFocus(id, planned);
  await db.focus_sessions.update(s, { started_at: new Date(Date.now() - ago * 60_000).toISOString() });
};

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  opened.length = 0;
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

it('the strip: what is on with its button; a tap opens the whole pop-up, and it becomes small again', async () => {
  const t = await add('Site copy');
  await startFocus(t.id, 25);
  show();
  expect(await screen.findByRole('button', { name: 'Site copy. 25 min left. Open the pop-up' })).toBeTruthy();
  await tap(/Open the pop-up/);
  expect(await screen.findByText('Now, 25 min left')).toBeTruthy();
  await tap('Make it small');
  await tap('Done: Site copy');
  await waitFor(async () => expect((await db.tasks.get(t.id))!.status).toBe('done'));
});

it('Done on the strip has an Undo, and an Undo of that', async () => {
  const t = await add('Site copy');
  await startFocus(t.id, 25);
  show();
  await tap('Done: Site copy');
  await waitFor(async () => expect((await db.tasks.get(t.id))!.status).toBe('done'));
  await tap('Undo: Site copy');
  await waitFor(async () => expect((await db.tasks.get(t.id))!.status).toBe('open'));
  expect(await screen.findByText('Open again.')).toBeTruthy();
  // The clock stays ended.
  expect(await clock()).toBeUndefined();
  await tap(/^Undo/);
  await waitFor(async () => expect((await db.tasks.get(t.id))!.status).toBe('done'));
});

it('open: steps, pause, ten more minutes, a task with its steps, something else', async () => {
  const t = await add('Site copy', { steps: [{ title: 'Write' }, { title: 'Check the links' }] as never });
  const b = await add('Pay the bill', { quadrant: 3, estimate_min: 5 });
  await startFocus(t.id, 25);
  show('open');
  await tap('Step done');
  expect(await screen.findByText('Step 2 of 2: Check the links')).toBeTruthy();
  await tap('+10 min');
  await waitFor(async () => expect((await clock())?.planned_min).toBe(35));
  await tap('Pause');
  await waitFor(async () => expect(await clock()).toBeUndefined());
  await tap('Site copy, its steps');
  await tap('Start the clock, 45 minutes');
  await waitFor(async () => expect((await clock())?.planned_min).toBe(45));
  await tap(/^Then/);
  await tap('Do now: Pay the bill');
  await waitFor(async () => expect((await db.profiles.toArray())[0].settings?.nowPin?.taskId).toBe(b.id));
});

it('one line, and four places it can go', async () => {
  const t = await add('Site copy');
  await startFocus(t.id, 25);
  show('open');
  const line = async (value: string) => {
    await tap('Jot something down');
    fireEvent.change(await screen.findByLabelText('What needs doing?'), { target: { value } });
  };
  const row = async (title: string) => (await db.tasks.filter((x) => x.title === title).first())!;
  await line('  Call the plumber ');
  await tap(/^Later today/);
  await waitFor(async () => expect(await row('Call the plumber')).toMatchObject({ quadrant: 3, list: 'work', plan_day: '2026-12-22' }));
  expect((await clock())?.task_id).toBe(t.id);
  // It stays open for the next one.
  fireEvent.change(await screen.findByLabelText('What needs doing?'), { target: { value: 'Order the frames 15 min' } });
  await tap(/^Take it up now/);
  await waitFor(async () => expect((await clock())?.task_id).toBe((await row('Order the frames'))?.id));
  expect(await clock()).toMatchObject({ planned_min: 15 });
  expect((await db.profiles.toArray())[0].settings?.focusPaused?.taskId).toBe(t.id);
});

it('the end of a clock asks once; Keep going starts another round', async () => {
  const t = await add('Site copy');
  await ran(t.id, 21, 20);
  show();
  expect(await screen.findByRole('alertdialog', { name: 'How’s it going, Ro?' })).toBeTruthy();
  await waitFor(async () => expect(await askedToday()).toMatchObject({ n: 0, open: true, why: 'round', id: t.id }));
  await tap('Keep going');
  await waitFor(async () => expect(await clock()).toMatchObject({ task_id: t.id, planned_min: 20 }));
  await waitFor(async () => expect((await askedToday()).open).toBe(false));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
});

it('today’s part is finished: the task waits for its last look tomorrow; stuck and came up open their page', async () => {
  const t = await add('Annual report', { estimate_min: 120 });
  await ran(t.id, 21, 20);
  await setEnough(t.id, 'part');
  show();
  await tap('I’m stuck');
  await waitFor(() => expect(opened).toEqual([`/focus/${t.id}?v=stuck`]));
  await tap('Something came up');
  await waitFor(() => expect(opened.at(-1)).toBe(`/focus/${t.id}?v=came`));
  await tap('It’s done');
  await waitFor(async () => expect((await db.tasks.get(t.id))!).toMatchObject({ status: 'open', plan_day: '2026-12-23' }));
});

it('after an hour: water and a stretch, once for this run', async () => {
  const t = await add('Site copy');
  await ran(t.id, 62, 120);
  show();
  expect(await screen.findByText('You have been at it for an hour. Water, and a stretch?')).toBeTruthy();
  await tap('Keep going');
  await waitFor(() => expect(screen.queryByText(/Water, and a stretch/)).toBeNull());
  cleanup();
  show();
  await tap('Ten minutes off');
  await waitFor(async () => expect(await clock()).toBeUndefined());
  expect(await factOf('2026-12-22', 'rest')).toBe('2026-12-22T09:40:00.000Z');
});

it('what is held comes back at its time, with his line; two minutes is enough', async () => {
  const t = await add('Annual report');
  await holdTask(t.id, new Date('2026-12-22T17:10:00+05:30'), 'page 12');
  show();
  expect(await screen.findByText('I’m holding “Annual report”')).toBeTruthy();
  expect(screen.getByText('5:10 pm')).toBeTruthy();
  cleanup();
  at('2026-12-22T17:11');
  show();
  const card = await screen.findByRole('alertdialog', { name: 'Ready to pick “Annual report” up again?' });
  expect(within(card).getByText('You were at: page 12')).toBeTruthy();
  await tap('Two minutes');
  await waitFor(async () => expect(await clock()).toMatchObject({ planned_min: 2 }));
  expect(await screen.findByText('Just getting back in')).toBeTruthy();
  // The answer is written down after that: it must not land in the next test.
  await waitFor(async () => expect(await askedToday()).toMatchObject({ n: 0, open: false }));
});

it('after a quiet hour it asks; Not today is the last one of this day', async () => {
  at('2026-12-22T13:30');
  const t = await add('Site copy');
  await planTask(t.id, '2026-12-22', '21:00');
  at('2026-12-22T15:00');
  show();
  await tap('Not today');
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  cleanup();
  at('2026-12-22T18:00');
  show();
  await screen.findByRole('button', { name: /Open the pop-up/ });
  await act(async () => void (await new Promise((go) => setTimeout(go, 60))));
  expect(screen.queryByRole('alertdialog')).toBeNull();
});
