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
import { setPopup, usePopup } from '../../platform/popupPrefs';
import { POPUP, type PopupSize } from '../../rules/popup';
import { useFeedback } from '../feedback';
import { changeTalk, closeTalk, useTalkState } from '../mentor/talk';
import { PanelScreen } from './PanelScreen';

// The app's own window is behind the others, as when he works: so the pop-up asks.
const { opened, desk } = vi.hoisted(() => ({ opened: [] as (string | undefined)[], desk: { front: false, idle: Infinity, hidden: [] as number[] } }));
vi.mock('../../platform/desktop', async (real) => ({
  ...(await real<object>()),
  openInMain: async (to?: string) => void opened.push(to),
  useFront: () => desk.front,
  idleMs: async () => desk.idle,
  hidePanel: async (till: number) => void desk.hidden.push(till),
}));

// Tuesday 22 December: a work day from 11 to 23.
const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const show = (size: PopupSize = 'small') => {
  setPopup({ size });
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

/** The ring glows first; then, five seconds later, the card is there. */
const comes = async (name: string | RegExp) => {
  await waitFor(() => expect(document.querySelector('[data-glow]')).toBeTruthy());
  expect(screen.queryByRole('alertdialog')).toBeNull();
  vi.setSystemTime(Date.now() + 5_000);
  return screen.findByRole('alertdialog', { name }, { timeout: 2_500 });
};

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  opened.length = 0;
  Object.assign(desk, { front: false, idle: Infinity, hidden: [] });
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

it('three sizes, and it stays the one he picked', async () => {
  const t = await add('Site copy');
  await startFocus(t.id, 25);
  show('tiny');
  expect(await screen.findByText('25 min')).toBeTruthy();
  await tap(/Make it bigger/);
  await tap(/Open the pop-up/);
  await tap('Make it small');
  expect(usePopup.getState().size).toBe('small');
  await tap('Size and hiding');
  await tap('Tiny', 'radio');
  expect(await screen.findByRole('button', { name: /Make it bigger/ })).toBeTruthy();
});

it('Done on the strip has an Undo', async () => {
  const t = await add('Site copy');
  await startFocus(t.id, 25);
  show();
  await tap('Done: Site copy');
  await waitFor(async () => expect((await db.tasks.get(t.id))!.status).toBe('done'));
  await tap('Undo');
  await waitFor(async () => expect((await db.tasks.get(t.id))!.status).toBe('open'));
  // The clock stays ended.
  expect(await clock()).toBeUndefined();
});

it('open: its steps, 15 more minutes, pause, and another one of the day with ▷', async () => {
  const t = await add('Site copy', { steps: [{ title: 'Write' }, { title: 'Check the links' }] as never });
  const b = await add('Pay the bill', { quadrant: 3, estimate_min: 5 });
  await startFocus(t.id, 25);
  show('open');
  await tap('Step done');
  expect(await screen.findByText('Step 2 of 2: Check the links')).toBeTruthy();
  await tap('+15 min');
  await waitFor(async () => expect((await clock())?.planned_min).toBe(40));
  await tap('Site copy, its steps');
  expect(await screen.findByText('1 of 2 done')).toBeTruthy();
  await tap('Close');
  await tap('Take it up now: Pay the bill');
  await waitFor(async () => expect((await clock())?.task_id).toBe(b.id));
  // What was on waits, and one tap goes on with it.
  await tap(/^Back to “Site copy”/);
  await waitFor(async () => expect((await clock())?.task_id).toBe(t.id));
  await screen.findByText('Step 2 of 2: Check the links');
  await tap('Pause');
  await waitFor(async () => expect(await clock()).toBeUndefined());
  expect(opened).toEqual([]);
});

it('the add line: Enter puts it on the list, Ctrl Enter takes it up', async () => {
  const t = await add('Site copy');
  await startFocus(t.id, 25);
  show('open');
  const row = async (title: string) => db.tasks.filter((x) => x.title === title && !x.deleted_at).first();
  const line = await screen.findByLabelText('Add a task');
  fireEvent.change(line, { target: { value: 'Call the plumber 15' } });
  await act(async () => void fireEvent.submit(line.closest('form')!));
  await waitFor(async () => expect(await row('Call the plumber')).toMatchObject({ estimate_min: 15 }));
  expect((await clock())?.task_id).toBe(t.id);
  await tap('Undo');
  await waitFor(async () => expect(await row('Call the plumber')).toBeUndefined());
  fireEvent.change(line, { target: { value: 'Order the frames 15' } });
  await act(async () => void fireEvent.keyDown(line, { key: 'Enter', ctrlKey: true }));
  await waitFor(async () => expect(await clock()).toMatchObject({ task_id: (await row('Order the frames'))?.id, planned_min: 15 }));
});

it('hiding: 30 minutes or today; it is told to Windows, and kept for the next start', async () => {
  show();
  await tap('Size and hiding');
  await tap(/^Hide it: 30 min/);
  expect(desk.hidden).toEqual([Date.now() + 30 * 60_000]);
  cleanup();
  show();
  await waitFor(() => expect(desk.hidden).toHaveLength(2));
  await tap('Size and hiding');
  await tap(/^Hide it: Today/);
  expect(desk.hidden[2]).toBeGreaterThan(Date.now() + 10 * 3_600_000);
});

it('the end of a clock: the ring glows, then it asks; +15 goes on', async () => {
  const t = await add('Site copy');
  await ran(t.id, 21, 20);
  show('tiny');
  await comes('How’s it going, Ro?');
  await waitFor(async () => expect(await askedToday()).toMatchObject({ n: 0, open: true, why: 'round', id: t.id }));
  await tap('+15 min');
  await waitFor(async () => expect(await clock()).toMatchObject({ task_id: t.id, planned_min: 15 }));
  await waitFor(async () => expect((await askedToday()).open).toBe(false));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  // Tiny again.
  expect(await screen.findByRole('button', { name: /Make it bigger/ })).toBeTruthy();
});

it('while he types it waits; with the app in front it is not asked here', async () => {
  const t = await add('Site copy');
  await ran(t.id, 21, 20);
  desk.idle = 1_000;
  const { unmount } = show();
  await waitFor(() => expect(document.querySelector('[data-glow]')).toBeTruthy());
  vi.setSystemTime(Date.now() + 20_000);
  await act(async () => void (await new Promise((go) => setTimeout(go, 700))));
  expect(screen.queryByRole('alertdialog')).toBeNull();
  unmount();
  desk.front = true;
  desk.idle = Infinity;
  show();
  await screen.findByRole('button', { name: /Open the pop-up/ });
  await act(async () => void (await new Promise((go) => setTimeout(go, 700))));
  expect(document.querySelector('[data-glow]')).toBeNull();
  expect(screen.queryByRole('alertdialog')).toBeNull();
});

it('Ask in 5 min: it is quiet until then', async () => {
  const t = await add('Site copy');
  await ran(t.id, 21, 20);
  const { unmount } = show();
  await comes(/./);
  await tap('Ask in 5 min');
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  unmount();
  at('2026-12-22T15:07');
  show();
  await comes(/./);
});

it('stuck, its ways out and something came up stay in the pop-up', async () => {
  const t = await add('Annual report', { estimate_min: 120 });
  await startFocus(t.id, 45);
  show();
  await tap('Call the mentor');
  await tap('I’m stuck');
  await tap('It’s boring');
  expect(await screen.findByRole('button', { name: 'Something else' })).toBeTruthy();
  await tap('Never mind');
  await tap('Call the mentor');
  await tap('Something came up');
  fireEvent.change(await screen.findByLabelText('Where you are right now, in one line'), { target: { value: 'page 12' } });
  fireEvent.change(screen.getByLabelText('My own time'), { target: { value: '5:30' } });
  await tap('Hold it, 5:30 pm');
  await waitFor(async () => expect((await db.tasks.get(t.id))!).toMatchObject({ hold_at: '2026-12-22T12:00:00.000Z', hold_line: 'page 12' }));
  expect(await clock()).toBeUndefined();
  expect(opened).toEqual([]);
});

it('today’s part is finished: the task waits for its last look tomorrow', async () => {
  const t = await add('Annual report', { estimate_min: 120 });
  await ran(t.id, 21, 20);
  await setEnough(t.id, 'part');
  show();
  await comes(/./);
  await tap('It’s done');
  await waitFor(async () => expect((await db.tasks.get(t.id))!).toMatchObject({ status: 'open', plan_day: '2026-12-23' }));
});

it('after an hour: water and a stretch, once for this run', async () => {
  const t = await add('Site copy');
  await ran(t.id, 62, 120);
  const { unmount } = show();
  await comes(/straight/);
  await tap('Keep going');
  await waitFor(() => expect(screen.queryByText(/Water, and a stretch/)).toBeNull());
  unmount();
  changeTalk({ kept: null, seen: null });
  show();
  await comes(/straight/);
  await tap('Ten minutes off');
  await waitFor(async () => expect(await clock()).toBeUndefined());
  expect(await factOf('2026-12-22', 'rest')).toBeTruthy();
  expect(await screen.findByText('Ten minutes off')).toBeTruthy();
});

it('what is held comes back at its time, with his line; two minutes is enough', async () => {
  const t = await add('Annual report');
  await holdTask(t.id, new Date('2026-12-22T17:10:00+05:30'), 'page 12');
  at('2026-12-22T17:11');
  show();
  const card = await comes(/Annual report/);
  expect(within(card).getByText('You were at: page 12')).toBeTruthy();
  await tap('Two minutes');
  await waitFor(async () => expect(await clock()).toMatchObject({ planned_min: 2 }));
  // The answer is written down after that: it must not land in the next test.
  await waitFor(async () => expect(await askedToday()).toMatchObject({ n: 0, open: false }));
});

it('after a quiet hour it asks with one thing; Not today is the last one of this day', async () => {
  at('2026-12-22T13:30');
  const t = await add('Site copy');
  await planTask(t.id, '2026-12-22', '21:00');
  at('2026-12-22T15:00');
  const { unmount } = show();
  const card = await comes(/./);
  expect(within(card).getByText('Site copy')).toBeTruthy();
  await tap('Not today');
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  unmount();
  at('2026-12-22T18:00');
  show();
  await screen.findByRole('button', { name: /Open the pop-up/ });
  await act(async () => void (await new Promise((go) => setTimeout(go, 60))));
  expect(document.querySelector('[data-glow]')).toBeNull();
});

it('Pick one thing for me takes it up here; what he opened is kept for the other window', async () => {
  const t = await add('Site copy');
  show();
  await tap('Call the mentor');
  expect(useTalkState.getState()).toMatchObject({ view: 'call', at: 'panel' });
  await tap('Pick one thing for me');
  await tap('Take it up now');
  // A long one: what is enough for today comes first.
  await tap('One part, finished');
  await waitFor(async () => expect((await clock())?.task_id).toBe(t.id));
  await tap('Size and hiding');
  await tap('Open the app');
  expect(opened).toEqual([undefined]);
});
