import 'fake-indexeddb/auto';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded, getSettings, updateSettings } from '../data/base';
import { db } from '../data/db';
import { updateHabits } from '../data/habitsRepo';
import { saveMyDay } from '../data/myDayRepo';
import { seedCalendar } from '../data/demo';
import { addSeries, setChapter, setOut, setTell } from '../data/seriesRepo';
import { addTask, startFocus } from '../data/tasksRepo';
import { applyWidgetActions } from '../data/widgetActions';
import { MY_DAY } from '../rules/myDay';
import { useNotes } from './useNotes';

// Tuesday 22 December: a work day from 11 to 23.
const D = '2026-12-22';
const at = (s: string) => vi.setSystemTime(new Date(`${s}:00+05:30`));
const ms = (s: string) => Date.parse(`${s}:00+05:30`);
const notes = () => renderHook(() => useNotes()()).result;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  localStorage.setItem('lt-planned', D);
  await Promise.all(db.tables.map((t) => t.clear()));
  at(`${D}T13:55`);
  await ensureSeeded();
  await saveMyDay(MY_DAY);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('the evening’s note counts what is still open, and says nothing once it is all done', async () => {
  await updateHabits({ steps: 10_000, pages_read: 10 }, { day: D });
  const r = notes();
  await waitFor(() => expect(r.current.notes.list.find((n) => n.kind === 'habits')?.habits!.map((h) => h.id)).toEqual(['pushups', 'plank']));
  // Every note has its picture.
  expect(r.current.notes.list.find((n) => n.kind === 'habits')).toMatchObject({ title: 'Two habits left', pic: 'home-night' });
  expect(r.current.notes.list.every((n) => n.pic)).toBe(true);
  await updateHabits({ pushups_done: true, plank_done: true }, { day: D });
  await waitFor(() => expect(r.current.notes.list.some((n) => n.kind === 'habits')).toBe(false));
});

it('“30 more min”: the question about the end comes again when that is over', async () => {
  await seedCalendar();
  const one = (await db.calendar_events.toArray()).find((e) => e.title === 'Client review')!;
  await db.calendar_events.clear();
  await db.calendar_events.put({ ...one, title: 'Client call', starts_at: `${D}T14:00:00+05:30`, ends_at: `${D}T14:45:00+05:30` });
  const r = notes();
  let p = '';
  const over = () => r.current.notes.list.find((n) => n.buttons.some((b) => b.act === 'longer'));
  await waitFor(() => expect(over()).toBeTruthy());
  const first = over()!.at;
  p = over()!.target!;
  at(`${D}T14:50`);
  await applyWidgetActions([{ id: 'a', type: 'note', target: `longer:${p}`, day: D, ts: ms(`${D}T14:50`) }]);
  await waitFor(() => expect(over()?.at).toBe(ms(`${D}T15:20`) + (first - ms(`${D}T14:45`))));
});

it('the watch gets the clock that runs, and no questions when they are off', async () => {
  const t = await addTask({ title: 'Annual report', list: 'work', quadrant: 1, estimate_min: 60, due_date: null, steps: [], plan_day: D });
  await startFocus(t.id, 25);
  const r = notes();
  await waitFor(() => expect(r.current.clock).toMatchObject({ id: t.id, min: 25 }));
  await updateSettings({ asks: { ...(await getSettings()).asks, on: false } });
  await waitFor(() => expect(r.current.asks.some((x) => x.kind === 'ask')).toBe(false));
});

it('a new chapter is told after work, only when he asked for it, and with a picture', async () => {
  const s = await addSeries({ title: 'The Last Ferryman', kind: 'manhwa', chapter: 213 });
  await setOut(s.id, 214);
  const r = notes();
  await waitFor(() => expect(r.current.notes.list.length).toBeGreaterThan(0));
  expect(r.current.notes.list.some((n) => n.kind === 'chapters')).toBe(false);
  await setTell(s.id, true);
  // He works until 23:00 on that day.
  await waitFor(() => expect(r.current.notes.list.find((n) => n.kind === 'chapters')).toMatchObject({ title: 'Chapter 214 is out', at: ms(`${D}T23:00`), route: `/shelf/comic/${s.id}` }));
  expect(r.current.notes.list.find((n) => n.kind === 'chapters')!.pic).toMatch(/^read/);
  await setChapter(s.id, 214);
  await waitFor(() => expect(r.current.notes.list.some((n) => n.kind === 'chapters')).toBe(false));
});
