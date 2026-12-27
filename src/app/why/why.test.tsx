import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded, updateSettings } from '../../data/base';
import { db, type Slip } from '../../data/db';
import { factOf } from '../../data/factsRepo';
import { saveMyDay } from '../../data/myDayRepo';
import { startTry } from '../../data/triesRepo';
import { addDays } from '../../rules/day';
import { MY_DAY } from '../../rules/myDay';
import { readSaid } from '../../rules/slipWeeks';
import { SLIP_REASONS, type SlipReason } from '../../rules/slips';
import { AppRoutes } from '../App';
import { useFeedback } from '../feedback';

const SUN = '2026-12-27';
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
let n = 0;
/** So many slips in the week before `sunday`. */
const slips = (of: Partial<Record<SlipReason | 'none', number>>, sunday = SUN, over: Partial<Slip> = {}) =>
  db.slips.bulkPut(
    Object.entries(of).flatMap(([r, k]) =>
      Array.from({ length: k! }, (_, i): Slip => {
        const day = addDays(sunday, -1 - (i % 5));
        const iso = `${day}T16:30:00.000Z`;
        n++;
        return { id: `s${n}`, user_id: null, created_at: iso, updated_at: iso, deleted_at: null, dirty: 0, task_id: `t${n}`, title: `${r} ${i + 1}`, day, moved_to: null, reason: r === 'none' ? null : (r as SlipReason), easier: null, nth: 1, list: 'work', est_min: 60, had_steps: true, plan_time: null, ...over } as Slip;
      }),
    ),
  );
const rows = () => screen.getAllByRole('button').map((b) => b.textContent!).filter((t) => SLIP_REASONS.some((r) => t.startsWith(r.words)));

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  useFeedback.setState({ toast: null });
  await Promise.all(db.tables.map((t) => t.clear()));
  at(`${SUN}T19:00`);
  await ensureSeeded();
  await saveMyDay(MY_DAY);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('eleven things: he looks, says what they have in common, picks one, and it is on; Undo takes it back', async () => {
  await slips({ too_big: 5, came_up: 3, forgot: 2, no_mood: 1 });
  open('/');
  expect(await screen.findByText('Eleven things slipped this week')).toBeTruthy();
  await tap(/^Look/);
  await tap('Five minutes');
  await screen.findByRole('heading', { name: 'Mostly, they were too big' });
  expect(rows()).toEqual(['It was too big5', 'Something came up3', 'I forgot about it2', 'I didn’t feel like it1']);
  await tap('Look at those five');
  await screen.findByRole('heading', { name: 'What do these five have in common?' });
  await tap('Over two hours', 'radio');
  await tap('Next');
  await screen.findByRole('heading', { name: 'Pick one thing to try until next Sunday' });
  expect((screen.getByRole('button', { name: 'Try it for a week' }) as HTMLButtonElement).disabled).toBe(true);
  await tap(/^Cut anything over an hour/);
  await tap('Try it for a week');
  await waitFor(async () => expect(await db.tries.toArray()).toEqual([expect.objectContaining({ idea: 'cut', reason: 'too_big', before: 5, ends_on: '2027-01-03', verdict: null })]));
  await waitFor(async () => expect(readSaid(await factOf(SUN, 'talk'))).toMatchObject({ reason: 'too_big', over: true }));
  // Back on Today, and it doesn't ask again.
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Look/ })).toBeNull());
  expect(useFeedback.getState().toast?.text).toBe('Until next Sunday: Cut anything over an hour');
  await act(async () => void (await useFeedback.getState().toast!.undo!()));
  expect((await db.tries.toArray()).filter((t) => !t.deleted_at)).toEqual([]);
  expect(await db.ledger.count()).toBe(0);
});

it('"Not today" is the end of it for this week', async () => {
  await slips({ came_up: 3 });
  open('/why');
  await tap('Not today');
  await waitFor(async () => expect(readSaid(await factOf(SUN, 'talk')).over).toBe(true));
  cleanup();
  open('/why');
  expect(await screen.findByRole('heading', { name: 'Why things slip' })).toBeTruthy();
});

it('one reason only, and sixty of them', async () => {
  await slips({ came_up: 60 });
  open('/why/stones');
  await screen.findByRole('heading', { name: 'Every time, something came up' });
  await tap('Look at those sixty');
  await screen.findByRole('heading', { name: 'What do these sixty have in common?' });
  expect(screen.getAllByText(/^came_up \d+$/)).toHaveLength(5);
  await tap('And 55 more');
  expect(screen.getAllByText(/^came_up \d+$/)).toHaveLength(60);
});

it('all six equally often: he picks one himself', async () => {
  await slips(Object.fromEntries(SLIP_REASONS.map((r) => [r.code, 2])));
  open('/why/stones');
  await screen.findByRole('heading', { name: 'A bit of everything' });
  expect(rows()).toHaveLength(6);
  expect(screen.queryByRole('button', { name: /^Look at/ })).toBeNull();
  await tap(/^It took longer/);
  await screen.findByRole('heading', { name: 'What do these two have in common?' });
});

it('no reason ever given: he can say it now, one by one', async () => {
  await slips({ none: 4 });
  open('/why/stones');
  await screen.findByRole('heading', { name: 'What was it, with these?' });
  await tap(/^none 1/);
  await tap('It was too big');
  await tap('Smaller steps').catch(() => {});
  await tap('Go on');
  await screen.findByRole('heading', { name: 'Every time, it was too big' });
  expect(screen.getByRole('button', { name: 'And 3 without a reason.' })).toBeTruthy();
});

it('his own hour, his own words', async () => {
  await slips({ came_up: 4 });
  open('/why/try?of=came_up');
  await tap('Something of my own');
  fireEvent.change(await screen.findByLabelText('In your own words'), { target: { value: 'Phone in the other room' } });
  await tap('Try it for a week');
  await waitFor(async () => expect(await db.tries.toArray()).toEqual([expect.objectContaining({ idea: 'own', own_words: 'Phone in the other room' })]));
});

it('the Sunday after, over New Year: both weeks with the right numbers, and all three answers', { timeout: 15_000 }, async () => {
  for (const [answer, verdict, next] of [['Yes, keep it', 'keep', 'Mostly, something came up'], ['A bit, try something else', 'else', 'Pick one thing to try until next Sunday'], ['No, stop it', 'stop', 'Mostly, something came up']] as const) {
    await Promise.all([db.slips.clear(), db.tries.clear(), db.day_facts.clear()]);
    await slips({ too_big: 5 }, SUN);
    await startTry({ idea: 'cut', reason: 'too_big', own: null, day: SUN, before: 5 });
    await slips({ too_big: 2, came_up: 3 }, '2027-01-03');
    at('2027-01-03T19:00');
    open('/why');
    await screen.findByRole('heading', { name: 'Did cutting things up help?' });
    expect(screen.getByText('Last week').parentElement!.textContent).toBe('Last week5');
    expect(screen.getByText('This week').parentElement!.textContent).toBe('This week2');
    expect(screen.getByText('Slipped because it was too big')).toBeTruthy();
    await tap(answer);
    await screen.findByRole('heading', { name: next });
    expect(await db.tries.toArray()).toEqual([expect.objectContaining({ verdict, before: 5, after: 2 })]);
    cleanup();
  }
});

it('with a talk on another weekday, or never', async () => {
  await slips({ too_big: 5 });
  await updateSettings({ talkDay: 3 });
  open('/');
  await screen.findByRole('heading', { name: /Sunday 27/ });
  expect(screen.queryByText(/slipped this week/)).toBeNull();
  await updateSettings({ talkDay: 0 });
  expect(await screen.findByText('Five things slipped this week')).toBeTruthy();
  await updateSettings({ talkDay: null });
  await waitFor(() => expect(screen.queryByText(/slipped this week/)).toBeNull());
});

it('the page: twelve weeks, a week opened, what he tried, and stopping it', async () => {
  at(`${SUN}T12:00`);
  await slips({ too_big: 3, forgot: 1, none: 2 });
  await slips({ too_big: 5 }, '2026-12-20');
  const id = await startTry({ idea: 'cut', reason: 'too_big', own: null, day: '2026-12-20', before: 5 });
  open('/me/why');
  await tap(/^This week: 6 things\. Too big 3, Forgot 1/);
  const sheet = await screen.findByRole('dialog');
  expect(within(sheet).getByText('Without a reason')).toBeTruthy();
  await tap('Close');
  expect(screen.getByText('And 2 without a reason.')).toBeTruthy();
  await tap(/^Cut anything over an hour/);
  expect(await screen.findByText(/5 in the week before/)).toBeTruthy();
  await tap('Stop it');
  await waitFor(async () => expect((await db.tries.get(id))!.verdict).toBe('stop'));
});

it('as text it names no task, unless he wants it', async () => {
  const text = vi.fn(async (_: string) => {});
  Object.assign(navigator, { clipboard: { writeText: text } });
  await slips({ too_big: 3 });
  open('/me/why');
  await screen.findByRole('button', { name: /: 3 things/ });
  await tap('Copy as text');
  expect(text.mock.calls[0][0]).toContain('It was too big: 3');
  expect(text.mock.calls[0][0]).not.toContain('too_big 1');
  await tap('With the names of tasks', 'switch');
  await tap('Copy as text');
  expect(text.mock.calls[1][0]).toContain('too_big 1');
});
