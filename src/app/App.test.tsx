import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes, MOVED } from './App';
import { useThemeStore } from '../theme/themeStore';
import { THEMES } from '../theme/vocabulary';
import { db } from '../data/db';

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
    expect([...nav.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['Today', 'Tasks', 'Us', 'Shelf']);
    expect(screen.getByRole('link', { name: /Open your page$/ }).getAttribute('href')).toBe('/me');
    fireEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    // Screens other than Today load on first open (lazy routes).
    expect(await screen.findByRole('heading', { level: 1, name: 'Tasks' })).toBeTruthy();
  });

  it('uses the same words for the places in every theme', async () => {
    for (const theme of THEMES) {
      useThemeStore.setState({ theme });
      renderAt('/me');
      expect(await screen.findByRole('heading', { level: 1, name: 'Your place' })).toBeTruthy();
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
    books: 'Shelf', games: 'Shelf', special: 'Special days', plans: 'Coming up', partner: 'Coony notes', shop: 'Treats',
    achievements: 'Badges', settings: 'Settings', time: 'Time', more: 'Your place', capture: 'Tasks',
  };
  it('covers every moved screen', () => expect(Object.keys(places).sort()).toEqual(Object.keys(MOVED).sort()));
  it.each(Object.entries(places))('/%s opens %s', async (from, title) => {
    renderAt(`/${from}`);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
  });
  it.each(['/live/gone', '/focus/gone'])('%s, for something deleted, opens Today', async (path) => {
    renderAt(path);
    expect(await screen.findByRole('button', { name: /^See the whole day/ })).toBeTruthy();
  });
  it('an unknown link opens Today', () => {
    renderAt('/nowhere');
    expect(screen.getByRole('button', { name: /^See the whole day/ })).toBeTruthy();
  });
});

describe('adding things', () => {
  beforeEach(async () => {
    useThemeStore.setState({ theme: 'vice' });
    await db.delete();
    await db.open();
  });

  it('the four places are in the same order as on the Tasks screen', async () => {
    renderAt('/tasks/new');
    const group = await screen.findByRole('radiogroup', { name: 'Where does it go?' });
    expect([...group.querySelectorAll('[role="radio"]')].map((r) => r.getAttribute('aria-label'))).toEqual(['Matters today', 'Quick ones', 'This week', 'Someday']);
  });

  it('steps typed in the New task sheet are saved in order', async () => {
    renderAt('/tasks/new');
    const dialog = await screen.findByRole('dialog');
    const q = within(dialog);
    fireEvent.change(q.getByLabelText('What is it?'), { target: { value: 'Fix the tap' } });
    fireEvent.click(q.getByRole('radio', { name: 'Matters today' }));
    fireEvent.click(q.getByRole('radio', { name: 'Not sure yet' }));
    const step = q.getByPlaceholderText('Type the next step');
    for (const title of ['Find the spanner', 'Turn off the water']) {
      fireEvent.change(step, { target: { value: title } });
      fireEvent.keyDown(step, { key: 'Enter' });
    }
    fireEvent.submit(dialog.querySelector('form') ?? q.getByRole('button', { name: /^Add/ }));
    await waitFor(async () => expect(await db.tasks.count()).toBe(1));
    const task = (await db.tasks.toArray())[0];
    expect(task.quadrant).toBe(1);
    const steps = (await db.task_steps.where('task_id').equals(task.id).toArray()).sort((a, b) => a.sort_order - b.sort_order);
    expect(steps.map((s) => s.title)).toEqual(['Find the spanner', 'Turn off the water']);
  });

  it('adds a book by hand and shows it on the shelf', async () => {
    renderAt('/shelf');
    fireEvent.click(await screen.findByRole('button', { name: 'Add a book' }));
    const q = within(await screen.findByRole('dialog'));
    fireEvent.click(q.getByRole('button', { name: 'Type it in instead' }));
    fireEvent.change(await q.findByLabelText('Title'), { target: { value: 'Malgudi Days' } });
    fireEvent.change(q.getByLabelText('Pages'), { target: { value: '240' } });
    fireEvent.click(q.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('button', { name: 'Open Malgudi Days' })).toBeTruthy();
    expect(screen.getByText('Page 0 of 240')).toBeTruthy();
  });

  it('adds a game by hand with its hours, and one more hour with a tap', async () => {
    renderAt('/shelf');
    fireEvent.click(await screen.findByRole('button', { name: 'Add a game' }));
    const q = within(await screen.findByRole('dialog'));
    fireEvent.click(q.getByRole('button', { name: 'Type it in instead' }));
    fireEvent.change(await q.findByLabelText('Title'), { target: { value: 'Harbour Lights' } });
    fireEvent.change(q.getByLabelText('Hours to beat (main story)'), { target: { value: '25' } });
    fireEvent.click(q.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Game, 0 of 25 hrs')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 hour to Harbour Lights' }));
    expect(await screen.findByText('Game, 1 of 25 hrs')).toBeTruthy();
  });
});
