import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureSeeded, pointsBalance } from '../data/base';
import { db } from '../data/db';
import { settleDays, updateToday } from '../data/habitsRepo';
import { saveMyDay } from '../data/myDayRepo';
import { slippedOnce } from '../data/slipped.fixture';
import { addTask } from '../data/tasksRepo';
import { MY_DAY } from '../rules/myDay';
import { useFeedback } from './feedback';
import { GoodnightScreen } from './GoodnightScreen';
import { TodayScreen } from './TodayScreen';

const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const show = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>);
const click = (name: string | RegExp) => act(async () => void fireEvent.click(screen.getByRole('button', { name })));
const whole = () => act(async () => void fireEvent.click(await screen.findByRole('button', { name: /^See the whole day/ })));
const row = (day: string) => db.habit_days.where('day').equals(day).first();
const task = { list: 'personal' as const, quadrant: 1 as const, estimate_min: null, due_date: null, steps: [] };

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2026-12-23T20:00');
  await ensureSeeded();
  await saveMyDay(MY_DAY);
  await updateToday({ plank_done: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Today around midnight', () => {
  it('in the evening, what comes after midnight is at the end, with its date, and not in the numbers', async () => {
    at('2026-12-23T23:30');
    await addTask({ ...task, title: 'Upload', plan_day: '2026-12-24', plan_time: '00:50' });
    await addTask({ ...task, title: 'Gym', plan_day: '2026-12-24', plan_time: '10:00' });
    show(<TodayScreen />);
    expect(await screen.findByText('Nothing planned yet', { selector: 'p' })).toBeTruthy();
    await whole();
    expect(await screen.findByText('After midnight, Thu 24 Dec')).toBeTruthy();
    expect(screen.getAllByText('Upload').length).toBeGreaterThan(0);
    expect(screen.queryByText('Gym')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Count for yesterday' })).toBeNull();
  });

  it('at 00:43 it is the 24th; one tick can be for yesterday, with Undo, and the next is for today', async () => {
    at('2026-12-24T00:43');
    await settleDays();
    show(<TodayScreen />);
    expect(await screen.findByText('Thursday 24')).toBeTruthy();
    const before = await pointsBalance();
    await click('Count for yesterday');
    // The rings are yesterday's now: the plank is done there.
    await screen.findByRole('button', { name: /plank: done, tap to undo/i });
    await click(/push-ups/i);
    await waitFor(async () => expect((await row('2026-12-23'))?.pushups_done).toBe(true));
    expect((await row('2026-12-24'))?.pushups_done ?? false).toBe(false);
    expect(await pointsBalance()).toBeGreaterThan(before);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Count for yesterday' }).getAttribute('aria-pressed')).toBe('false'));

    await act(async () => void (await useFeedback.getState().toast?.undo?.()));
    expect((await row('2026-12-23'))?.pushups_done).toBe(false);
    expect(await pointsBalance()).toBe(before);

    await click(/push-ups/i);
    await waitFor(async () => expect((await row('2026-12-24'))?.pushups_done).toBe(true));
    expect((await row('2026-12-23'))?.pushups_done).toBe(false);
  });

  it('from 2:00 the choice is gone', async () => {
    at('2026-12-24T02:00');
    show(<TodayScreen />);
    expect(await screen.findByText('Thursday 24')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Count for yesterday' })).toBeNull();
  });
});

it('Closing the day at 1:00 is about the evening of the 23rd, and what is left gets a time on the 24th', async () => {
  await addTask({ ...task, title: 'Call mum', plan_day: '2026-12-23', estimate_min: 30 });
  await slippedOnce(await addTask({ ...task, title: 'Big one', plan_day: '2026-12-23', estimate_min: 90 }), '2026-12-20');
  await addTask({ ...task, title: 'Post', plan_day: '2026-12-23' });
  at('2026-12-24T01:00');
  show(<GoodnightScreen />);
  // Ticked by mistake, and taken back: nothing is written before the button.
  const box = await screen.findByRole('checkbox', { name: 'Call mum' });
  await act(async () => void fireEvent.click(box));
  await act(async () => void fireEvent.click(box));
  await act(async () => void fireEvent.click(screen.getByRole('checkbox', { name: 'Post' })));
  expect((await db.tasks.toArray()).every((t) => t.status === 'open')).toBe(true);
  await click('That was the day');
  // One question, about the biggest one only; Back skips it.
  expect(await screen.findByText('What got in the way of “Big one”?')).toBeTruthy();
  await click('It took longer');
  await click('More time for it');
  await screen.findByText('So I counted wrong, not you.');
  expect(screen.getByText('1/3')).toBeTruthy();
  const of = async (title: string) => (await db.tasks.toArray()).find((t) => t.title === title)!;
  expect((await of('Post')).status).toBe('done');
  expect(await of('Big one')).toMatchObject({ plan_day: '2026-12-24', status: 'open' });
  expect((await of('Big one')).plan_time).toBeTruthy();
  expect((await of('Call mum')).plan_time).toBeTruthy();
  await click('Remember this day');
  await click('Good night');
  await waitFor(async () => expect((await db.profiles.toArray())[0].settings).toMatchObject({ goodnightDay: '2026-12-23' }));
  const slips = (await db.slips.toArray()).filter((x) => !x.deleted_at && x.day === '2026-12-23').sort((x, y) => x.title.localeCompare(y.title));
  expect(slips).toMatchObject([
    { title: 'Big one', day: '2026-12-23', reason: 'longer', moved_to: '2026-12-24' },
    { title: 'Call mum', day: '2026-12-23', reason: null, moved_to: '2026-12-24' },
  ]);
  expect(Object.fromEntries((await db.day_facts.toArray()).map((f) => [`${f.day} ${f.kind}`, f.value]))).toMatchObject({
    '2026-12-23 heart': '1',
    '2026-12-23 why': 'asked',
    '2026-12-23 asleep': '2026-12-23T19:30:00.000Z',
    '2026-12-23 asleep_from': 'goodnight',
  });
});
