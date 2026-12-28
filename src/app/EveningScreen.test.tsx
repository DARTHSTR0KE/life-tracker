import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded, getSettings } from '../data/base';
import { db } from '../data/db';
import { slippedOnce } from '../data/slipped.fixture';
import { addTask, planTask } from '../data/tasksRepo';
import { routeFromDeepLink } from '../platform/native';
import { EveningScreen } from './EveningScreen';
import { useAsk, WhyAsk } from './WhySlipped';
import { useFeedback } from './feedback';
import { useEveningToast } from './panel/useEveningToast';
import { RemindersPage } from './settings/RemindersPage';

const said: string[][] = [];
vi.mock('../platform/desktop', async (real) => ({ ...(await real<object>()), isDesktop: () => true, notify: async (...a: string[]) => void said.push(a) }));

const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const add = (title: string, o: object = {}) => addTask({ list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [], title, plan_day: '2026-12-22', ...o });
const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const get = async (title: string) => (await db.tasks.filter((t) => t.title === title).first())!;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  said.length = 0;
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-22T21:30');
  await ensureSeeded();
  // Nothing is left over from the test before.
  useFeedback.setState({ toast: null, scene: null });
  useAsk.setState({ slip: null });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** One that slipped once before, so it is asked about. */
const again = async (title: string, o: object = {}) => {
  const t = await add(title, o);
  await slippedOnce(t, '2026-12-18');
  return t;
};

it('each open task: do it now, tomorrow, or another day; the ones from before are apart', async () => {
  await again('Reel');
  await add('Bank');
  await add('Gym');
  await add('Old', { plan_day: '2026-12-20' });
  render(
    <MemoryRouter initialEntries={[routeFromDeepLink('lifetracker://evening')!]}>
      <Routes>
        <Route path="/evening" element={<EveningScreen />} />
        <Route path="/focus/:id" element={<p>Focus</p>} />
      </Routes>
      <WhyAsk />
    </MemoryRouter>,
  );
  await screen.findByRole('heading', { name: 'Still open today' });
  expect(within(await screen.findByRole('region', { name: 'From before' })).getByText('Old')).toBeTruthy();
  await click(await screen.findByRole('button', { name: 'Gym: in 30 minutes' }));
  await waitFor(async () => expect(await get('Gym')).toMatchObject({ plan_day: '2026-12-22', plan_time: '22:00', status: 'open' }));
  await click(await screen.findByRole('button', { name: 'Reel: tomorrow' }));
  await waitFor(async () => expect(await get('Reel')).toMatchObject({ plan_day: '2026-12-23', status: 'open' }));
  // Asked once; one tap and it is gone.
  await click(await screen.findByRole('button', { name: 'It took longer' }));
  await waitFor(() => expect(screen.queryByText(/Reel/)).toBeNull());
  expect(await db.slips.where('day').equals('2026-12-22').toArray()).toMatchObject([{ title: 'Reel', reason: 'longer', nth: 2 }]);
  await click(screen.getByRole('button', { name: 'Bank: pick a day' }));
  expect(await screen.findByRole('dialog', { name: 'When will you pick it up?' })).toBeTruthy();
  await click(screen.getByRole('button', { name: 'Gym: do it now' }));
  expect(await screen.findByText('Focus')).toBeTruthy();
  expect((await db.focus_sessions.toArray())[0].task_id).toBe((await get('Gym')).id);
});

it('the second time there is one more question', async () => {
  const t = await add('Reel', { plan_day: '2026-12-21' });
  await planTask(t.id, '2026-12-22', null);
  render(<MemoryRouter><EveningScreen /><WhyAsk /></MemoryRouter>);
  await click(await screen.findByRole('button', { name: 'Reel: tomorrow' }));
  await click(await screen.findByRole('button', { name: 'It was too big' }));
  await click(await screen.findByRole('button', { name: 'Smaller steps' }));
  await waitFor(() => expect(screen.queryByText(/Reel/)).toBeNull());
  expect((await db.slips.where('day').equals('2026-12-22').toArray())[0]).toMatchObject({ nth: 2, reason: 'too_big', easier: 'smaller' });
  // One question an evening: the next one is written down without a reason.
  const b = await again('Bank');
  await click(await screen.findByRole('button', { name: 'Bank: tomorrow' }));
  await waitFor(async () => expect((await db.slips.where('task_id').equals(b.id).toArray()).filter((s) => !s.deleted_at && s.nth === 2)).toMatchObject([{ reason: null }]));
  expect(screen.queryByText(/What got in the way/)).toBeNull();
});

it('Undo takes the question along; Back is the end of it for the day', async () => {
  at('2026-12-22T15:00');
  const [a, b, c] = [await again('Bank'), await again('Post'), await again('Gym')];
  render(<MemoryRouter><EveningScreen /><WhyAsk /></MemoryRouter>);
  await click(await screen.findByRole('button', { name: 'Bank: tomorrow' }));
  await screen.findByText('What got in the way of “Bank”?');
  await act(async () => void (await useFeedback.getState().toast?.undo?.()));
  await waitFor(() => expect(screen.queryByText(/What got in the way/)).toBeNull());
  expect((await db.slips.where('task_id').equals(a.id).toArray()).filter((s) => !s.deleted_at && s.nth === 2)).toEqual([]);
  await click(screen.getByRole('button', { name: 'Post: tomorrow' }));
  await screen.findByText('What got in the way of “Post”?');
  await click(screen.getAllByRole('button', { name: 'Back' }).at(-1)!);
  await waitFor(() => expect(screen.queryByText(/What got in the way/)).toBeNull());
  await click(screen.getByRole('button', { name: 'Gym: tomorrow' }));
  await waitFor(async () => expect((await get('Gym')).plan_day).toBe('2026-12-23'));
  await act(async () => void (await new Promise((go) => setTimeout(go, 60))));
  expect(screen.queryByText(/What got in the way/)).toBeNull();
  expect((await db.slips.where('task_id').anyOf([b.id, c.id]).filter((s) => s.nth === 2).toArray()).map((s) => s.reason)).toEqual([null, null]);
});

it('someone to ask first: a name, and two minutes on the list', async () => {
  const t = await add('Pitch deck', { plan_day: '2026-12-21' });
  await planTask(t.id, '2026-12-22', null);
  render(<MemoryRouter><EveningScreen /><WhyAsk /></MemoryRouter>);
  await click(await screen.findByRole('button', { name: 'Pitch deck: tomorrow' }));
  await click(await screen.findByRole('button', { name: 'I forgot about it' }));
  await click(await screen.findByRole('button', { name: 'Someone to ask first' }));
  fireEvent.change(await screen.findByLabelText('A name'), { target: { value: 'Meera' } });
  await click(screen.getByRole('button', { name: 'Put it on the list' }));
  await waitFor(async () => expect(await get('Ask Meera about Pitch deck')).toMatchObject({ estimate_min: 2, plan_day: '2026-12-23', list: 'work' }));
  expect((await db.slips.where('day').equals('2026-12-22').toArray())[0]).toMatchObject({ reason: 'forgot', easier: 'ask_first' });
});

it('Settings: on at first, with its time', async () => {
  render(<RemindersPage />);
  await click(screen.getByText('More'));
  const s = await screen.findByRole('switch', { name: 'Still open today' });
  expect(s.getAttribute('aria-checked')).toBe('true');
  const time = await screen.findByLabelText('Tell me at', { selector: 'input' });
  fireEvent.change(time, { target: { value: '20:45' } });
  await act(async () => void fireEvent.blur(time));
  await waitFor(async () => expect((await getSettings()).remind).toMatchObject({ evening: true, eveningAt: '20:45', bedtime: true }));
  await click(s);
  await waitFor(() => expect(screen.queryByLabelText('Tell me at', { selector: 'input' })).toBeNull());
});

function Panel({ time }: { time: string }) {
  useEveningToast(new Date(`${time}:00+05:30`), '2026-12-22');
  return null;
}
it('the laptop says it once, and stays quiet when nothing is open', async () => {
  await add('Reel');
  const r = render(<Panel time="2026-12-22T21:29" />);
  await act(async () => void (await new Promise((go) => setTimeout(go, 50))));
  expect(said).toEqual([]);
  r.rerender(<Panel time="2026-12-22T21:30" />);
  await waitFor(() => expect(said).toHaveLength(1));
  expect(said[0][0]).toBe('One task still open');
  expect(said[0][1]).toMatch(/^Reel\. Also /);
  r.rerender(<Panel time="2026-12-22T21:31" />);
  await act(async () => void (await new Promise((go) => setTimeout(go, 50))));
  expect(said).toHaveLength(1);
});
