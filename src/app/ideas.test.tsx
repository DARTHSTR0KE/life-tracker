// The ideas of rules/tries.ts, as he meets them in the app: each changes something while it is on.
import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded } from '../data/base';
import { db } from '../data/db';
import { saveMyDay } from '../data/myDayRepo';
import { addTask, completeTask } from '../data/tasksRepo';
import { startTry, stopTry } from '../data/triesRepo';
import { MY_DAY } from '../rules/myDay';
import type { IdeaCode } from '../rules/tries';
import { AppRoutes } from './App';
import { offerTreat, useTreat } from './TreatAsk';

const TUE = '2026-12-22';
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
const type = async (label: string | RegExp, value: string) => fireEvent.change(await screen.findByLabelText(label), { target: { value } });
const start = (idea: IdeaCode, own: string | null = null) => startTry({ idea, reason: 'too_big', own, day: '2026-12-20', before: 5 });
const add = (title: string, estimate_min = 90) => addTask({ title, list: 'work', quadrant: 1, estimate_min, due_date: null, steps: [], plan_day: TUE });

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${TUE}T11:00:00+05:30`));
  localStorage.clear();
  useTreat.setState({ treat: null });
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  await saveMyDay(MY_DAY);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('"Cut anything over an hour": a long task has no day before its first step', async () => {
  const id = await start('cut');
  open('/tasks/new?text=Annual report tomorrow 2h');
  await screen.findByLabelText('The first thing I do is…');
  await tap('Add tomorrow');
  expect(await db.tasks.count()).toBe(0);
  await type('The first thing I do is…', 'Open last year’s');
  await tap('Add tomorrow');
  await waitFor(async () => expect((await db.task_steps.toArray()).map((s) => s.title)).toEqual(['Open last year’s']));
  cleanup();
  await stopTry(id);
  open('/tasks/new?text=Another report tomorrow 2h');
  await screen.findByRole('button', { name: 'Add tomorrow' });
  expect(screen.queryByLabelText('The first thing I do is…')).toBeNull();
  await tap('Add tomorrow');
  await waitFor(async () => expect(await db.tasks.count()).toBe(2));
});

it('"Ask someone first": a name makes a small task of its own', async () => {
  await start('ask_who');
  open('/tasks/new?text=Annual report tomorrow 2h');
  await type('Who could you ask first?', 'Meera');
  await tap('Add tomorrow');
  await waitFor(async () => expect((await db.tasks.toArray()).map((t) => [t.title, t.estimate_min, t.plan_day]).sort()).toEqual([['Annual report', 120, '2026-12-23'], ['Ask Meera about Annual report', 2, '2026-12-23']]));
});

it('"One hour nobody gets" stands in his day like something of his calendar', async () => {
  const id = await start('own_hour', '16:00');
  await add('Annual report');
  open('/plan/one');
  await screen.findByRole('button', { name: 'Yes, this one' });
  cleanup();
  open('/');
  expect((await screen.findAllByText(/Your hour/)).length).toBeGreaterThan(0);
  await act(async () => void (await stopTry(id)));
  await waitFor(() => expect(screen.queryByText(/Your hour/)).toBeNull());
});

it('"A treat after it" offers the one he picked, at its price, and takes nothing by itself', async () => {
  const [treat] = await db.rewards.toArray();
  await db.rewards.update(treat.id, { cost: 5 });
  await start('treat', treat.id);
  const t = await add('Annual report');
  open('/');
  await screen.findAllByText('Annual report');
  // Out of reach: not a word about it.
  await act(async () => offerTreat(t.id));
  expect(useTreat.getState().treat).toBeNull();
  await act(async () => void (await completeTask(t.id), await offerTreat(t.id)));
  expect(await screen.findByText(`And now: ${treat.name}`)).toBeTruthy();
  const paid = async () => (await db.ledger.toArray()).filter((l) => l.pts_delta < 0).length;
  expect(await paid()).toBe(0);
  await tap('Get it');
  await waitFor(async () => expect(await paid()).toBe(1));
});

it('"Two big things a day": the third big one waits for tomorrow', async () => {
  const id = await start('two_big');
  for (const x of ['One', 'Two']) await completeTask((await add(`${x} long thing`)).id);
  await add('A third long thing');
  open('/plan/one');
  expect(await screen.findByRole('heading', { name: /Two big ones/ })).toBeTruthy();
  await act(async () => void (await stopTry(id)));
  expect(await screen.findByRole('button', { name: 'Yes, this one' })).toBeTruthy();
});

it('his own words are there in the morning', async () => {
  await start('own', 'phone in the other room');
  open('/plan');
  expect(await screen.findByText(/And you wanted to try this: Phone in the other room\./)).toBeTruthy();
});
