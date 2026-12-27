import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded, updateSettings } from '../../data/base';
import { db } from '../../data/db';
import { setFact } from '../../data/factsRepo';
import { saveMyDay } from '../../data/myDayRepo';
import { addTask, completeTask, startFocus } from '../../data/tasksRepo';
import { noteWrap, wrapNote, wrapWaiting } from '../../data/yearRepo';
import { MY_DAY } from '../../rules/myDay';
import { WRAP_CARDS } from '../../rules/year';
import { AppRoutes } from '../App';
import { useFeedback } from '../feedback';

const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const wrap = () => screen.findByRole('region', { name: 'Your year 2027' });
const card = () => screen.getByRole('region', { name: 'Your year 2027' }).dataset.card;
const tap = async (name: string | RegExp) => {
  const el = await screen.findByRole('button', { name });
  await act(async () => void fireEvent.click(el));
};
const task = (title: string) => addTask({ title, list: 'personal', quadrant: 2, steps: [], estimate_min: 30, due_date: null });
const done = async (day: string, title = 'A thing') => {
  at(`${day}T11:00`);
  await completeTask((await task(title)).id);
};
/** What the open sheet of a day would say: a film night of both. */
const forBoth = (date: string, over: object = {}) =>
  db.special_days.put({ id: `s-${date}`, user_id: null, created_at: '', updated_at: `${date}T00:00:00Z`, deleted_at: null, dirty: 0, kind: 'date_day', title: 'Date day', date, ...over } as never);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  useFeedback.setState({ toast: null });
  await Promise.all(db.tables.map((t) => t.clear()));
  at('2027-06-01T09:00');
  await ensureSeeded();
  await saveMyDay(MY_DAY);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('opens by itself the first time he comes to Today from 18:00 on 31 December, and only once', async () => {
  await done('2027-06-02');
  at('2027-12-31T17:59');
  expect(await wrapWaiting('vice')).toBeNull();
  at('2027-12-31T18:00');
  open('/');
  await wrap();
  expect(card()).toBe('open');
  await waitFor(async () => expect((await wrapNote(2027)).opened).toBeTruthy());
  await tap('Close');
  // Back on Today, and there it stays.
  await screen.findByRole('region', { name: 'What comes next' });
  expect(await wrapWaiting('vice')).toBeNull();
  expect(screen.queryByRole('region', { name: 'Your year 2027' })).toBeNull();
});

it('not while something for both is on, not while a clock runs, not with nothing to look back on, and not in February', async () => {
  at('2027-12-31T20:00');
  expect(await wrapWaiting('vice')).toBeNull();
  const { id } = await task('A long one');
  await done('2027-06-02');
  await forBoth('2027-12-31');
  at('2027-12-31T20:00');
  expect(await wrapWaiting('vice')).toBeNull();
  at('2028-01-01T10:00');
  expect(await wrapWaiting('vice')).toBe(2027);
  await startFocus(id, 25);
  expect(await wrapWaiting('vice')).toBeNull();
  await db.focus_sessions.clear();
  at('2028-01-31T10:00');
  expect(await wrapWaiting('vice')).toBe(2027);
  at('2028-02-01T10:00');
  expect(await wrapWaiting('vice')).toBeNull();
});

it('nothing opens by itself before there is a whole year', async () => {
  await done('2026-12-20');
  for (const d of ['2026-12-31T19:00', '2027-01-01T10:00']) {
    at(d);
    expect(await wrapWaiting('vice')).toBeNull();
  }
});

it('the example: it says so, he goes through all seventeen, his answer goes on by itself, and hers has only their days', async () => {
  at('2026-12-27T12:00');
  open('/me/year');
  expect(await screen.findByRole('heading', { name: 'It starts on 1 January' })).toBeTruthy();
  await act(async () => void fireEvent.click(await screen.findByRole('radio', { name: 'Skyline' })));
  await act(async () => void fireEvent.click(await screen.findByRole('link', { name: 'Watch it' })));
  await wrap();
  expect(screen.getByText('Example')).toBeTruthy();
  const seen = [card()];
  while (card() !== 'next') {
    await tap('The next picture');
    seen.push(card());
  }
  await tap('Early nights');
  expect(screen.getByRole('button', { name: 'Early nights' }).getAttribute('aria-pressed')).toBe('true');
  await waitFor(() => expect(card()).toBe('keep'), { timeout: 2500 });
  expect([...seen, 'keep']).toEqual(WRAP_CARDS.map((c) => c.id));
  expect(await screen.findByRole('img', { name: /^2027\. The one who comes back\. 268 days, 431 done/ })).toBeTruthy();
  await tap('Make one for Ar');
  const hers = await screen.findByRole('img', { name: /^2027\./ });
  expect(hers.getAttribute('aria-label')).not.toMatch(/431|268|2,070|186|done|km|hours/);
  // Nothing of the example is kept.
  expect((await wrapNote(2027)).more).toBeUndefined();
  expect(localStorage.getItem('wrap-place')).toBeNull();
});

it('keys: right, left, Esc', async () => {
  at('2026-12-27T12:00');
  open('/year/example?world=vice&at=books');
  await wrap();
  expect(card()).toBe('books');
  const key = async (k: string) => act(async () => void fireEvent.keyDown(window, { key: k }));
  await key('ArrowRight');
  expect(card()).toBe('out');
  await key('ArrowLeft');
  await key('ArrowLeft');
  expect(card()).toBe('game');
  await key('Escape');
  await screen.findByRole('heading', { name: 'Your year' });
});

it('what he wished for stands on Today on 1 January, and only then', async () => {
  await done('2027-06-02');
  await noteWrap(2027, { opened: '2027-12-31T18:00:00Z' });
  at('2028-01-01T10:00');
  open('/');
  await screen.findByRole('heading', { level: 1 });
  expect(screen.queryByText(/A new year/)).toBeNull();
  await act(() => noteWrap(2027, { more: 'out' }));
  expect(await screen.findByText('A new year. You wanted more days out')).toBeTruthy();
  cleanup();
  at('2028-01-02T10:00');
  open('/');
  await screen.findByRole('heading', { level: 1 });
  expect(screen.queryByText(/A new year/)).toBeNull();
});

it('he stops in the middle and goes on there; every year stays under "Your year"', async () => {
  for (const [d, t] of [['2027-06-02', 'a'], ['2027-06-03', 'b'], ['2027-06-04', 'c']]) await done(d, t);
  at('2028-01-05T10:00');
  await noteWrap(2027, { opened: '2027-12-31T18:00:00Z' });
  open('/year/2027');
  await wrap();
  await tap('The next picture');
  const here = card();
  expect(here).not.toBe('open');
  await tap('Close');
  await act(async () => void fireEvent.click(await screen.findByRole('link', { name: /^2027/ })));
  await wrap();
  expect(card()).toBe(here);
});

it('a year that is not there yet leads to "Your year"', async () => {
  at('2027-05-01T10:00');
  open('/year/2027');
  await screen.findByRole('heading', { name: 'Your year' });
  await setFact('2027-05-01', 'world', 'vice');
  await updateSettings({ partnerName: '' });
});
