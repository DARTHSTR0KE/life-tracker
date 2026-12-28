// For the tests that look at everything: every page the app has, with made-up examples on it, and the
// pop-up, the widgets and the watch (onlyMine.test.tsx, clock12.test.tsx).
import { act, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { updateSettings } from '../data/base';
import { db } from '../data/db';
import { seedDemo, seedPlans } from '../data/demo';
import { addPartnerNote } from '../data/partnerRepo';
import { addPlan, addToBag } from '../data/plansRepo';
import { addSpecialDay } from '../data/specialDaysRepo';
import { addNote, addTask } from '../data/tasksRepo';
import { BackdropLayer } from '../scenes/BackdropLayer';
import { AppRoutes } from './App';
import { BEHIND, MENU } from './settings/pages';

// Made up, and nowhere else in the app.
export const HER = 'Zerlina';
export const DAY = '2026-12-22';
export const at = (hm: string, day = DAY) => vi.setSystemTime(new Date(`${day}T${hm}:00+05:30`));

/** Until nothing changes any more, also on a busy computer. */
export const settle = async () => {
  let before = '';
  for (let i = 0, same = 0; i < 40 && same < 4; i++) {
    await act(async () => new Promise((r) => setTimeout(r, 12)));
    const now = `${document.body.querySelectorAll('*').length} ${document.body.textContent}`;
    same = now === before ? same + 1 : 0;
    before = now;
  }
};
/** As on the laptop; gives the way back. */
export function asLaptop(): () => void {
  const media = window.matchMedia;
  window.matchMedia = ((q: string) => ({ media: q, matches: /min-width/.test(q), addEventListener() {}, removeEventListener() {} })) as never;
  return () => void (window.matchMedia = media);
}
/** The page as the app shows it, once everything on it stands. */
export async function openPage(path: string): Promise<void> {
  render(
    <MemoryRouter initialEntries={[path]}>
      <BackdropLayer />
      <AppRoutes />
    </MemoryRouter>,
  );
  await waitFor(() => expect(document.body.textContent!.length + document.body.querySelectorAll('button,a').length).toBeGreaterThan(3)).catch(() => undefined);
  await settle();
}


/** The pages as App.tsx has them, so that a new one can't be forgotten here. */
const ROUTES = [...readFileSync('src/app/App.tsx', 'utf8').matchAll(/<Route path="([^"*]+)"/g)].map((m) => m[1]);
const ids: Record<string, string[]> = {};
export async function pages(): Promise<string[]> {
  // What is about her first.
  const about = (r: { title?: string }) => (/anniversary|Zerlina|date day|movie/i.test(r.title ?? '') ? 0 : 1);
  const of = async (t: 'tasks' | 'books' | 'games' | 'series' | 'plans' | 'special_days') => (await db.table(t).toArray()).filter((r) => !r.deleted_at).sort((a, b) => about(a) - about(b) || String(a.title).localeCompare(String(b.title))).map((r) => r.id as string);
  const [tasks, books, games, series, plans, days] = await Promise.all([of('tasks'), of('books'), of('games'), of('series'), of('plans'), of('special_days')]);
  Object.assign(ids, {
    'focus/:taskId': tasks.slice(0, 2), 'focus/book/:id': books.slice(0, 1), 'tasks/:id': tasks.slice(0, 5), 'shelf/book/:id': books.slice(0, 1), 'shelf/game/:id': games.slice(0, 1), 'shelf/comic/:id': series.slice(0, 1),
    'us/live/:id': [...plans, ...days], 'us/plan/:id': [...plans, ...days], 'us/plan/:id/edit': [...plans, ...days], 'us/plan/:id/bag': plans, 'us/days/:id': [...days, 'new'], 'us/days/:id/plan': days.slice(0, 2),
    'special/:id/plan': days.slice(0, 1), 'live/:id': days.slice(0, 1), 'saved/:id': days, 'year/:which': ['2026', 'example'], 'plan/:step': ['1', '2', '3'], 'why/:step?': ['', 'talk'],
    'me/settings/:page': [...MENU, ...BEHIND].map((p) => p.id),
  });
  return ['/', ...ROUTES.flatMap((r) => (r.includes(':') ? (ids[r] ?? [`no example for ${r}`]).map((id) => `/${r.replace(/:\w+\??/, id)}`) : [`/${r}`]))];
}

export async function fill(): Promise<void> {
  await seedDemo();
  await seedPlans('day');
  await updateSettings({ partnerName: HER });
  await addTask({ title: `Buy ${HER} a scarf`, list: 'personal', due_date: null, estimate_min: 20, quadrant: 1, steps: [`Ask ${HER}’s sister`, 'Pay'], plan_day: DAY, plan_time: '18:00' });
  await addTask({ title: 'Book a table for our anniversary', list: 'personal', due_date: DAY, estimate_min: 10, quadrant: 2, steps: [] });
  await addNote(`Ask ${HER} about Sunday`);
  await addNote('Movie night with Ar on Friday?');
  const dinner = await addPlan({ title: `Dinner with ${HER}`, start_date: DAY, time: '20:30', kind: 'dinner', place: `${HER}’s favourite`, with_name: HER, bag: [] });
  await addToBag(dinner.id, `Present for ${HER}`);
  await addPlan({ title: 'Lunch with Ar', start_date: '2026-12-26', time: '13:00', kind: 'dinner', with_name: 'Ar' });
  await addSpecialDay({ kind: 'date_day', title: 'Date day', date: DAY, time: '19:00', plan: [{ id: 'a', time: '19:00', title: `Meet ${HER}`, place: `${HER}’s place`, tickets: null }] });
  await addSpecialDay({ kind: 'movie_night', title: 'Movie night with {partner}', date: DAY, time: '21:30', film: 'The Long Tide' });
  await addSpecialDay({ kind: 'birthday', group: 'partner', title: `${HER}’s birthday`, date: '1998-12-23', repeat_yearly: true });
  await addSpecialDay({ kind: 'birthday', group: 'friend', title: 'Kabir’s birthday', date: '1996-12-24', repeat_yearly: true });
  await addSpecialDay({ kind: 'anniversary', title: 'One year since we made it official', date: '2026-01-03', repeat_yearly: true, since_year: 2026 });
  await addPartnerNote('likes', `${HER} likes kites`);
}
