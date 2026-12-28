import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes, MOVED } from './App';
import { useThemeStore } from '../theme/themeStore';
import { THEMES } from '../theme/vocabulary';
import { getSettings, updateSettings } from '../data/base';
import { addTask } from '../data/tasksRepo';
import { db } from '../data/db';
import { addGame, runningSession } from '../data/gamesRepo';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('app shell', () => {
  beforeEach(() => useThemeStore.setState({ theme: 'vice' }));

  it('shows the four places and the plus, and switches screens', async () => {
    renderAt('/');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect([...nav.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['Today', 'Tasks', 'Plans', 'Shelf']);
    expect(screen.getByRole('link', { name: /Open your page$/ }).getAttribute('href')).toBe('/me');
    fireEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    // Screens other than Today load on first open (lazy routes).
    expect(await screen.findByRole('heading', { level: 1, name: 'Tasks' })).toBeTruthy();
  });

  it('uses the same words for the places in every theme', async () => {
    for (const theme of THEMES) {
      useThemeStore.setState({ theme });
      renderAt('/me');
      expect(await screen.findByRole('heading', { level: 1, name: 'You' })).toBeTruthy();
      cleanup();
    }
  });

  it('settings picker changes the theme', async () => {
    renderAt('/me/settings/look');
    fireEvent.click(await screen.findByRole('radio', { name: 'First Light' }));
    expect(useThemeStore.getState().theme).toBe('firstlight');
  });
});

describe('old links', () => {
  // Widgets, notifications and saved shortcuts from older versions point at these.
  const places: Record<string, string> = {
    books: 'On the shelf', games: 'On the shelf', special: 'Birthdays', plans: 'Everything ahead', partner: 'Things about Ar', shop: 'Treats',
    achievements: 'Badges', settings: 'Settings', time: 'Your week', more: 'You',
  };
  it('covers every moved screen', () => expect([...Object.keys(places), 'capture'].sort()).toEqual(Object.keys(MOVED).sort()));
  it.each(Object.entries(places))('/%s opens %s', async (from, title) => {
    renderAt(`/${from}`);
    expect(await screen.findByRole('heading', { name: title })).toBeTruthy();
  });
  it.each(['/live/gone', '/focus/gone'])('%s, for something deleted, opens Today', async (path) => {
    renderAt(path);
    expect(await screen.findByRole('button', { name: /^Open my day/ })).toBeTruthy();
  });
  it('/capture opens Add a task', async () => {
    renderAt('/capture');
    expect(await screen.findByLabelText('What needs doing?')).toBeTruthy();
  });
  it('an unknown link opens Today', () => {
    renderAt('/nowhere');
    expect(screen.getByRole('button', { name: /^Open my day/ })).toBeTruthy();
  });
});

describe('adding things', () => {
  beforeEach(async () => {
    useThemeStore.setState({ theme: 'vice' });
    await db.delete();
    await db.open();
  });

  it('the four boxes of a task are a graph: up matters more, right comes sooner', async () => {
    const t = await addTask({ title: 'Call the bank', list: 'personal', quadrant: 2, estimate_min: null, due_date: null, steps: [] });
    renderAt(`/tasks/${t.id}`);
    fireEvent.click(await screen.findByRole('button', { name: 'More' }));
    const group = await screen.findByRole('radiogroup', { name: 'Where does it go?' });
    expect([...group.querySelectorAll('[role="radio"]')].map((r) => r.getAttribute('aria-label'))).toEqual(['This week', 'Matters today', 'Someday', 'Also today']);
  });

  it('adds a book by hand and shows it on the shelf', async () => {
    renderAt('/shelf');
    fireEvent.click(await screen.findByRole('link', { name: 'Add a game or a book' }));
    fireEvent.change(await screen.findByLabelText('A game, a book or a comic'), { target: { value: 'Malgudi Days' } });
    fireEvent.click(await screen.findByRole('radio', { name: 'A book' }));
    fireEvent.change(screen.getByLabelText('Pages'), { target: { value: '240' } });
    fireEvent.click(screen.getByRole('button', { name: 'Put it on the shelf' }));
    expect(await screen.findByRole('link', { name: 'Open Malgudi Days' })).toBeTruthy();
    expect(screen.getByText('Page 0 of 240')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '5 more pages of Malgudi Days' }));
    expect(await screen.findByText('Page 5 of 240')).toBeTruthy();
  });

  it('adds a comic by hand: which kind, where he is, its day; then +1 and Undo', async () => {
    renderAt('/shelf/add');
    fireEvent.change(await screen.findByLabelText('A game, a book or a comic'), { target: { value: 'Kite School' } });
    fireEvent.click(await screen.findByRole('radio', { name: 'Manga or comic' }));
    fireEvent.click(await screen.findByRole('radio', { name: 'Comic' }));
    fireEvent.change(screen.getByLabelText('Where are you in it?'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Put it on the shelf' }));
    expect(await screen.findByText('Issue 13 is next')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Issue 13 of Kite School read' }));
    expect(await screen.findByText('Issue 14 is next')).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Issue 13 is next')).toBeTruthy();
  });

  it('adds a game by hand with its hours, and one more hour with a tap', async () => {
    renderAt('/shelf');
    fireEvent.click(await screen.findByRole('link', { name: 'Add a game or a book' }));
    fireEvent.change(await screen.findByLabelText('A game, a book or a comic'), { target: { value: 'Harbour Lights' } });
    fireEvent.click(await screen.findByRole('radio', { name: 'A game' }));
    fireEvent.change(screen.getByLabelText('Hours it takes'), { target: { value: '25' } });
    fireEvent.click(screen.getByRole('button', { name: 'Put it on the shelf' }));
    expect(await screen.findByText('0 of about 25 hours')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Open Harbour Lights' }));
    fireEvent.click(await screen.findByRole('button', { name: 'More' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 hour to Harbour Lights' }));
    expect(await screen.findByText('1 of about 25 hours')).toBeTruthy();
  });

  it('Play starts the clock with his limit, and asks when it is over', async () => {
    const g = await addGame({ title: 'Harbour Lights', est_hours: 25 });
    renderAt(`/shelf/game/${g.id}`);
    fireEvent.click(await screen.findByRole('button', { name: 'How long: less' }));
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(await screen.findByRole('button', { name: 'Stop playing' })).toBeTruthy();
    const s = (await runningSession())!;
    const { playLimit } = await getSettings();
    expect(playLimit).toMatchObject({ session: s.id });
    expect(Date.parse(playLimit!.at) - Date.parse(s.started_at)).toBeGreaterThan(44 * 60_000);
    // Ten minutes over.
    await act(async () => void (await updateSettings({ playLimit: { session: s.id, at: new Date(Date.now() - 600_000).toISOString() } })));
    const ask = within(await screen.findByRole('dialog', { name: 'Time to stop' }));
    fireEvent.click(ask.getByRole('button', { name: 'Stop here' }));
    await waitFor(async () => expect(await runningSession()).toBeUndefined());
  });
});
