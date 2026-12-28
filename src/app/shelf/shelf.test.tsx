import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded } from '../../data/base';
import { addBook } from '../../data/booksRepo';
import { db } from '../../data/db';
import { addGame, setLengths } from '../../data/gamesRepo';
import { setFelt } from '../../data/likedRepo';
import { AppRoutes } from '../App';
import { useJustFinished } from './HowItWas';

const open = (at: string) =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const tap = async (name: string | RegExp, role = 'button') => {
  const el = await screen.findByRole(role, { name });
  await act(async () => void fireEvent.click(el));
};
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T19:00:00+05:30') });
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  useJustFinished.getState().ask(null);
});
afterEach(() => (cleanup(), vi.useRealTimers()));

it('a game: what he plays it for decides the hours left', async () => {
  const g = await addGame({ title: 'Low Orbit' });
  await setLengths(g.id, { hltb_main_hours: 22, plus_hours: 40, all_hours: 95 });
  open(`/shelf/game/${g.id}`);
  await screen.findByText('The story takes most people 22 hours.');
  await tap(/And extras/, 'radio');
  await screen.findByText('The story with extras takes most people 40 hours.');
  expect((await db.games.get(g.id))!.aim).toBe('plus');
});

it('finished: two taps say how it was, or none', async () => {
  const b = await addBook({ title: 'The Tide House', pages_total: 200 });
  open(`/shelf/book/${b.id}`);
  await tap('Finished it');
  await screen.findByRole('dialog', { name: 'How was The Tide House?' });
  await tap('Warm', 'radio');
  await tap('Slow', 'radio');
  await waitFor(() => expect(screen.queryByRole('dialog', { name: /How was/ })).toBeNull());
  expect(await db.books.get(b.id)).toMatchObject({ status: 'finished', mood: 'warm', pace: 'slow' });
});

it('one for tonight: more like the last one, or something else', async () => {
  const last = await addBook({ title: 'The Tide House', author: 'A. Writer', pages_total: 200 });
  await db.books.update(last.id, { status: 'finished', finished_at: '2026-12-20T10:00:00.000Z' });
  await setFelt('book', last.id, { mood: 'warm' });
  await addBook({ title: 'Glass', pages_total: 200 });
  await addBook({ title: 'The Second Tide', author: 'A. Writer', pages_total: 900 });
  open('/shelf/find');
  await screen.findByText('The Tide House was warm');
  await tap('More like that', 'radio');
  await tap('Find me one');
  await screen.findByText('How about The Second Tide?');
  expect(screen.getByText('Warm, like the last one you finished.')).toBeTruthy();
});
