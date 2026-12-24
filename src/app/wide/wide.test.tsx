import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { ensureSeeded, updateSettings } from '../../data/base';
import { addBook } from '../../data/booksRepo';
import { db } from '../../data/db';
import { addNote, addTask } from '../../data/tasksRepo';
import { useCommand } from '../CommandBox';
import { next } from './WideTasks';

const phone = window.matchMedia;
const wide = ((media: string) => ({ media, matches: media.includes('1000px'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const base = { list: 'personal' as const, estimate_min: null, due_date: null, steps: [] };
const key = (k: string, more: object = {}) => fireEvent.keyDown(document.body, { key: k, ...more });

beforeEach(async () => {
  window.matchMedia = wide;
  await Promise.all([db.tasks.clear(), db.brain_dump.clear(), db.books.clear(), db.ledger.clear()]);
  await ensureSeeded();
  await updateSettings({ nowPin: null });
});
afterEach(() => {
  window.matchMedia = phone;
  useCommand.getState().hide();
});

describe('moving around the three cards', () => {
  const c = (...ids: string[]) => ids.map((id) => ({ id }));
  const cards = { today: c('a', 'b', 'c'), week: c(), someday: c('z', 'n1') };
  it('starts on the first thing for today', () => expect(next(cards, null, 'down')).toBe('a'));
  it('goes up and down and stops at the ends', () => {
    expect(next(cards, 'a', 'down')).toBe('b');
    expect(next(cards, 'a', 'up')).toBe('a');
    expect(next(cards, 'c', 'down')).toBe('c');
  });
  it('goes sideways to the same height, past empty columns', () => {
    expect(next(cards, 'c', 'right')).toBe('n1');
    expect(next(cards, 'a', 'right')).toBe('z');
    expect(next(cards, 'n1', 'left')).toBe('b');
    expect(next(cards, 'b', 'left')).toBe('b');
  });
});

describe('Tasks on the laptop', () => {
  it('has the three cards and moves the picked task with W, S and T', async () => {
    const { id } = await addTask({ ...base, title: 'Call the bank', quadrant: 1 });
    renderAt('/tasks');
    const today = await screen.findByRole('region', { name: 'Today' });
    await within(today).findByText('Call the bank');
    key('ArrowDown');
    key('w');
    await waitFor(async () => expect((await db.tasks.get(id))!.quadrant).toBe(2));
    await within(screen.getByRole('region', { name: 'This week' })).findByText('Call the bank');
    key('s');
    await waitFor(async () => expect((await db.tasks.get(id))!.quadrant).toBe(4));
    await within(screen.getByRole('region', { name: 'Someday' })).findByText('Call the bank');
    key('t');
    await waitFor(async () => expect((await db.tasks.get(id))!.quadrant).toBe(1));
  });
  it('Space does it, and gives its points once', async () => {
    const { id } = await addTask({ ...base, title: 'Water the plants', quadrant: 3 });
    renderAt('/tasks');
    await screen.findByText('Water the plants');
    key('ArrowDown');
    key(' ');
    await waitFor(async () => expect((await db.tasks.get(id))!.status).toBe('done'));
    key(' ');
    expect((await db.ledger.toArray()).filter((l) => l.ref_id === id && l.pts_delta > 0)).toHaveLength(1);
  });
  it('sorts a note into this week', async () => {
    await addNote('Fix the lamp');
    renderAt('/tasks');
    await screen.findByText('Fix the lamp');
    key('ArrowDown');
    key('w');
    const ask = within(await screen.findByRole('dialog', { name: 'When will you pick it up?' }));
    fireEvent.click(ask.getByRole('radio', { name: 'Not sure yet' }));
    fireEvent.click(ask.getByRole('button', { name: 'Save' }));
    await waitFor(async () => expect((await db.tasks.toArray()).map((t) => [t.title, t.quadrant])).toEqual([['Fix the lamp', 2]]));
  });
});

describe('Add or find anything', () => {
  const open = async () => {
    key('k', { ctrlKey: true });
    return screen.findByRole('combobox');
  };
  it('adds what you type, with its day and time', async () => {
    renderAt('/');
    const box = await open();
    fireEvent.change(box, { target: { value: 'gym at 7 tomorrow' } });
    expect(await screen.findByText('Add “Gym”')).toBeTruthy();
    fireEvent.keyDown(box, { key: 'Enter' });
    await waitFor(async () => expect((await db.tasks.toArray()).map((t) => [t.title, t.plan_time])).toEqual([['Gym', '07:00']]));
    await waitFor(() => expect(screen.queryByRole('combobox')).toBeNull());
  });
  it('finds a book and opens it', async () => {
    await addBook({ title: 'The Long Tide', pages_total: 320 });
    renderAt('/');
    const box = await open();
    fireEvent.change(box, { target: { value: 'long' } });
    await screen.findByText('The Long Tide', { selector: '[role="option"] *' });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(await screen.findByRole('dialog', { name: 'The Long Tide' })).toBeTruthy();
  });
  it('goes to a setting by name', async () => {
    renderAt('/');
    const box = await open();
    fireEvent.change(box, { target: { value: 'quiet hours' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(await screen.findByRole('region', { name: 'My day' })).toBeTruthy();
    expect(await screen.findByRole('slider', { name: 'I sleep' })).toBeTruthy();
  });
});

describe('Plan the day', () => {
  it('sorts, picks, sets the times, and is not offered again', async () => {
    await addNote('New shoes');
    await addTask({ ...base, title: 'Call the bank', quadrant: 1, estimate_min: 15 });
    renderAt('/plan');
    expect(await screen.findByRole('heading', { name: 'Anything new?' })).toBeTruthy();
    expect(screen.getByText('Step 1 of 3')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Call the bank' }).catch(() => screen.findByRole('button', { name: /Call the bank/ })));
    fireEvent.click(screen.getByRole('button', { name: 'Set the times' }));
    fireEvent.change(await screen.findByLabelText('Call the bank: time'), { target: { value: '16:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'The day is set' }));
    await waitFor(async () => expect((await db.tasks.toArray()).find((t) => t.title === 'Call the bank')!.plan_time).toBe('16:00'));
    expect(localStorage.getItem('lt-planned-day')).toBeTruthy();
  });
});

it('every place has a laptop screen', async () => {
  for (const [path, name] of [['/shelf', 'Shelf'], ['/us', 'Us'], ['/me', 'You'], ['/tasks', 'Tasks']]) {
    const r = renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add a task' })).toBeTruthy();
    r.unmount();
  }
});
