import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { parseBackup } from '../../data/backup';
import { ensureSeeded, newRow, updateSettings } from '../../data/base';
import { db } from '../../data/db';
import { addPartnerNote } from '../../data/partnerRepo';
import { addSpecialDay } from '../../data/specialDaysRepo';
import { addTask } from '../../data/tasksRepo';
import { SettingsScreen } from '../SettingsScreen';

const files: string[] = [];
let answer: 'ok' | 'back' | 'broken' = 'ok';
const picker = async () => {
  if (answer === 'back') throw new DOMException('', 'AbortError');
  if (answer === 'broken') throw new DOMException('', 'SecurityError');
  return { createWritable: async () => ({ write: async (t: string) => void files.push(t), close: async () => {} }) };
};
const click = (el: HTMLElement) => act(async () => void fireEvent.click(el));
const button = () => screen.getByRole('button', { name: 'Start fresh' }) as HTMLButtonElement;
const word = () => screen.getByLabelText('Type FRESH') as HTMLInputElement;
const type = (t: string) => fireEvent.change(word(), { target: { value: t } });

beforeEach(async () => {
  files.length = 0;
  answer = 'ok';
  Object.assign(window, { showSaveFilePicker: picker });
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  await updateSettings({ targets: { steps: 8000, pages: 12 } });
  await addTask({ title: 'Old task', list: 'work', quadrant: 1, estimate_min: null, due_date: null, steps: [] });
  await addSpecialDay({ kind: 'birthday', title: 'Birthday', date: '2026-12-30' });
  await addPartnerNote('likes', 'Tea');
  await db.books.add({ ...newRow(), title: 'B', author: null, isbn: null, ol_key: null, cover_url: null, pages_total: 300, status: 'reading', current_page: 40, started_at: null, finished_at: null, mood: null, pace: null });
  render(
    <MemoryRouter initialEntries={['/me/settings/about']}>
      <Routes>
        <Route path="/me/settings/:page" element={<SettingsScreen />} />
        <Route path="/" element={<p>Today</p>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByRole('link', { name: /Start fresh/ }));
  expect(document.body.textContent).toMatch(/Start fresh\?.*Books, games, special days, things about Ar/s);
  fireEvent.click(await screen.findByRole('button', { name: 'Yes, start fresh' }));
});
afterEach(() => {
  cleanup();
  delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
});

it('says what goes and what stays, needs the file and the word, then clears', async () => {
  expect(document.body.textContent).toMatch(/Tasks, steps, notes and plans.*Google Calendar is never touched/s);
  expect(screen.getAllByRole('switch').map((s) => s.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false', 'false', 'true', 'false']);
  expect(button().disabled).toBe(true);
  expect(word().disabled).toBe(true);
  await click(screen.getByRole('button', { name: 'Save the file' }));
  await screen.findByRole('button', { name: 'Saved' });
  expect(parseBackup(files[0]).tables.tasks).toHaveLength(1);
  type('FRES');
  expect(button().disabled).toBe(true);
  type('fresh');
  expect(button().disabled).toBe(false);
  await click(screen.getByRole('switch', { name: 'Special days' }));
  await click(button());
  expect(await screen.findByText('Today')).toBeTruthy();
  expect(await db.tasks.count()).toBe(0);
  expect(await db.special_days.count()).toBe(0);
  expect(await db.partner_notes.count()).toBe(1);
  expect(await db.books.toArray()).toMatchObject([{ status: 'reading', current_page: 40 }]);
  expect((await db.profiles.toArray())[0].settings.targets).toEqual({ steps: 8000, pages: 12 });
});

it('no file, nothing is cleared', async () => {
  answer = 'back';
  await click(screen.getByRole('button', { name: 'Save the file' }));
  expect((await screen.findByRole('status')).textContent).toMatch(/nothing is cleared/);
  expect(word().disabled).toBe(true);
  await waitFor(async () => expect(await db.tasks.count()).toBe(1));
});

it('a browser that only downloads: he says he sees the file', async () => {
  answer = 'broken';
  URL.createObjectURL = () => 'blob:x';
  URL.revokeObjectURL = () => {};
  await click(screen.getByRole('button', { name: 'Save the file' }));
  const see = await screen.findByRole('switch', { name: /I see the file/ });
  expect(word().disabled).toBe(true);
  await click(see);
  type('FRESH');
  expect(button().disabled).toBe(false);
});
