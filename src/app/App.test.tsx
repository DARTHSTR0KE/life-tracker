import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import { useThemeStore } from '../theme/themeStore';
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

  it('shows the five tabs and switches screens', async () => {
    renderAt('/');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav.querySelectorAll('a')).toHaveLength(5);
    fireEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    // Screens other than Today load on first open (lazy routes).
    expect(await screen.findByRole('heading', { level: 1, name: 'Jobs board' })).toBeTruthy();
  });

  it('theme toggle swaps the words', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: "Today's jobs" })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Switch to First Light' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Objectives' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Desk' })).toBeTruthy();
  });

  it('settings picker changes the theme', async () => {
    renderAt('/settings');
    fireEvent.click(await screen.findByRole('radio', { name: 'First Light' }));
    expect(useThemeStore.getState().theme).toBe('firstlight');
    expect(screen.getByRole('heading', { level: 1, name: 'Configuration' })).toBeTruthy();
  });
});

describe('box layout on screen', () => {
  beforeEach(() => useThemeStore.setState({ theme: 'vice' }));

  it('board and picker use the same order, urgent on the right', async () => {
    const order = ['Plan it', 'Do first', 'Park it', 'Quick hit'];
    const labels = (group: HTMLElement) => [...group.querySelectorAll('[role="radio"]')].map((r) => r.getAttribute('aria-label'));
    renderAt('/tasks');
    expect(labels(await screen.findByRole('radiogroup', { name: 'Boxes' }))).toEqual(order);
    expect(screen.getByText('Top row matters more. Right side is due sooner.')).toBeTruthy();
    cleanup();
    renderAt('/tasks/new');
    expect(labels(await screen.findByRole('radiogroup', { name: 'Which box?' }))).toEqual(order);
  });
});

describe('Phone in hand flows', () => {
  beforeEach(async () => {
    useThemeStore.setState({ theme: 'vice' });
    await db.delete();
    await db.open();
  });

  it('steps typed in the New task sheet are saved in order', async () => {
    renderAt('/tasks/new');
    const dialog = await screen.findByRole('dialog');
    const q = within(dialog);
    fireEvent.change(q.getByLabelText('What is it?'), { target: { value: 'Fix the tap' } });
    fireEvent.click(q.getByRole('radio', { name: 'Do first' }));
    const step = q.getByPlaceholderText('Type the next step');
    for (const title of ['Find the spanner', 'Turn off the water']) {
      fireEvent.change(step, { target: { value: title } });
      fireEvent.keyDown(step, { key: 'Enter' });
    }
    fireEvent.click(q.getByRole('button', { name: 'Add to Do first' }));
    await waitFor(async () => expect(await db.tasks.count()).toBe(1));
    const task = (await db.tasks.toArray())[0];
    const steps = (await db.task_steps.where('task_id').equals(task.id).toArray()).sort((a, b) => a.sort_order - b.sort_order);
    expect(steps.map((s) => s.title)).toEqual(['Find the spanner', 'Turn off the water']);
  });

  it('adds a book by hand and shows it as now reading', async () => {
    renderAt('/books');
    fireEvent.click(await screen.findByRole('button', { name: 'Add a book' }));
    const dialog = await screen.findByRole('dialog');
    const q = within(dialog);
    fireEvent.click(q.getByRole('button', { name: 'Type it in instead' }));
    fireEvent.change(await q.findByLabelText('Title'), { target: { value: 'Malgudi Days' } });
    fireEvent.change(q.getByLabelText('Pages'), { target: { value: '240' } });
    fireEvent.click(q.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Malgudi Days' })).toBeTruthy();
    expect(screen.getByText(/240 pages/)).toBeTruthy();
  });

  it('adds a game by hand with its hours, and shows what finishing pays', async () => {
    renderAt('/games');
    fireEvent.click(await screen.findByRole('button', { name: 'Add a game' }));
    const q = within(await screen.findByRole('dialog'));
    fireEvent.click(q.getByRole('button', { name: 'Type it in instead' }));
    fireEvent.change(await q.findByLabelText('Title'), { target: { value: 'Harbour Lights' } });
    fireEvent.change(q.getByLabelText('Hours to beat (main story)'), { target: { value: '25' } });
    fireEvent.click(q.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Harbour Lights' })).toBeTruthy();
    expect(screen.getByText(/finish pays 1,000/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Plus 1 hour' })).toBeTruthy();
  });
});
