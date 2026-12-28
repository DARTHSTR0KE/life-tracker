import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensureSeeded, getSettings, pointsBalance, updateSettings } from '../../data/base';
import { db } from '../../data/db';
import { seedCalendar } from '../../data/demo';
import { addTask, completeTask, pauseFocus, startFocus, takeUp } from '../../data/tasksRepo';
import { useFeedback } from '../feedback';
import { TodayScreen } from '../TodayScreen';
import { DayScreen } from './DayScreen';

const DAY = '2026-12-22';
const add = (title: string, p: object = {}) => addTask({ title, list: 'work', quadrant: 3, estimate_min: 30, due_date: null, steps: [], plan_day: DAY, ...p });
const show = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>);
// Found first, then pressed: inside act() nothing is drawn while it waits.
const press = async (name: string | RegExp) => {
  const [b] = await screen.findAllByRole('button', { name });
  await act(async () => void fireEvent.click(b));
};
const undo = () => act(async () => void (await useFeedback.getState().toast?.undo?.()));
const running = async () => {
  const f = (await db.focus_sessions.toArray()).filter((x) => x.actual_min === null && !x.deleted_at);
  expect(f.length).toBeLessThanOrEqual(1);
  return f[0] ? { title: (await db.tasks.get(f[0].task_id!))!.title, min: f[0].planned_min } : null;
};

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${DAY}T11:00:00+05:30`));
  localStorage.clear();
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('another one is on: the one he left is one tap away, with the minutes it had; a third one is no problem', async () => {
  const [report, reel] = [await add('Annual report', { estimate_min: 45 }), await add('Edit the reel', { estimate_min: 60 }), await add('Call the bank', { estimate_min: 15 })];
  const f = await startFocus(report.id, 45);
  vi.setSystemTime(new Date(`${DAY}T11:20:00+05:30`));
  await pauseFocus(f);
  await startFocus(reel.id, 60);
  show(<TodayScreen />);
  expect(await screen.findByText('Back to “Annual report”')).toBeTruthy();
  vi.setSystemTime(new Date(`${DAY}T11:30:00+05:30`));
  await press(/Back to “Annual report”/);
  await waitFor(async () => expect(await running()).toEqual({ title: 'Annual report', min: 25 }));
  // Back where he was: what he leaves for it is on the list again, and nothing waits.
  await waitFor(async () => expect((await getSettings()).focusPaused).toBeNull());
  expect(await db.tasks.get(reel.id)).toMatchObject({ plan_day: DAY, status: 'open' });
  cleanup();

  show(<DayScreen />);
  // A third one from the list: now this one waits.
  await press(/^Call the bank/);
  await press('Take it up now');
  await waitFor(async () => expect((await running())?.title).toBe('Call the bank'));
  await waitFor(async () => expect((await getSettings()).focusPaused?.taskId).toBe(report.id));
  await waitFor(() => expect(useFeedback.getState().toast?.text).toBe('Call the bank is on. The other one waits'));
  await undo();
  await waitFor(async () => expect((await running())?.title).toBe('Annual report'));
  await waitFor(async () => expect((await getSettings()).focusPaused).toBeNull());
});

it('as a clock starts the mentor says a line for a moment, once a day what he remembers, and that the other one waits', async () => {
  const [report, reel, bank] = [await add('Annual report', { estimate_min: 45 }), await add('Edit the reel', { estimate_min: 60 }), await add('Call the bank', { estimate_min: 15 })];
  await db.slips.add({ id: 's1', user_id: null, created_at: '', updated_at: '', deleted_at: null, task_id: report.id, day: '2026-12-21', reason: 'came_up', easier: null, nth: 2, title: 'Annual report', list: 'work', est_min: 45, had_steps: false, plan_time: null, moved_to: null } as never);
  await startFocus(report.id, 45);
  show(<TodayScreen />);
  expect((await screen.findByText(/Something got in the way of “Annual report” on Monday/)).getAttribute('role')).toBe('status');
  // Six seconds later its name stands there again.
  vi.setSystemTime(new Date(`${DAY}T11:00:10+05:30`));
  cleanup();
  show(<TodayScreen />);
  await screen.findByRole('button', { name: /^Done: Annual report/ });
  expect(screen.queryByText(/got in the way/)).toBeNull();
  await takeUp((await db.tasks.get(reel.id))!, 45);
  expect((await screen.findByText(/other one/)).getAttribute('role')).toBe('status');
  // What happened last time is said once a day.
  await db.slips.update('s1', { task_id: bank.id });
  vi.setSystemTime(new Date(`${DAY}T11:01:00+05:30`));
  await act(async () => {
    await completeTask(reel.id);
    await startFocus(bank.id, 15);
  });
  expect((await screen.findByText(/“Call the bank”. I’ll keep the time/)).getAttribute('role')).toBe('status');
});

it('a full day: "Move … to tomorrow" shows which, lets him keep one, and Undo brings them back', async () => {
  await updateSettings({ stop: '13:00' });
  await add('Star', { quadrant: 1, estimate_min: 60 });
  await add('Long one', { estimate_min: 90 });
  await add('Short one', { estimate_min: 60 });
  show(<DayScreen />);
  await press(/^Move \d to tomorrow$/);
  const sheet = within(await screen.findByRole('dialog'));
  expect(sheet.queryByRole('checkbox', { name: /Star/ })).toBeNull();
  const boxes = sheet.getAllByRole('checkbox');
  expect(boxes.length).toBeGreaterThan(0);
  const kept = boxes[0].querySelector('b')!.textContent!;
  if (boxes.length > 1) {
    await act(async () => void fireEvent.click(boxes[0]));
    expect(boxes[0].textContent).toContain('stays');
  }
  await act(async () => void fireEvent.click(sheet.getByRole('button', { name: /^Move \d$/ })));
  const days = async () => Object.fromEntries((await db.tasks.toArray()).map((t) => [t.title, t.plan_day]));
  await waitFor(async () => expect(Object.values(await days()).filter((d) => d === '2026-12-23')).toHaveLength(Math.max(1, boxes.length - 1)));
  expect((await days()).Star).toBe(DAY);
  if (boxes.length > 1) expect((await days())[kept]).toBe(DAY);
  await undo();
  await waitFor(async () => expect(Object.values(await days()).every((d) => d === DAY)).toBe(true));
});

it('the tick of a meeting: "I was there" gives points and takes them back; "Not for me" takes it off his day only', async () => {
  await seedCalendar();
  vi.setSystemTime(new Date(`${DAY}T11:40:00+05:30`));
  const before = await pointsBalance();
  show(<DayScreen />);
  const tick = async () => {
    const box = await screen.findByRole('checkbox', { name: 'Edit review call: were you there?' });
    await act(async () => void fireEvent.click(box));
  };
  await tick();
  await press('I was there');
  await waitFor(async () => expect(await pointsBalance()).toBeGreaterThan(before));
  await undo();
  await waitFor(async () => expect(await pointsBalance()).toBe(before));

  const events = await db.calendar_events.toArray();
  await tick();
  await press('Not for me');
  await waitFor(() => expect(screen.queryByText('Edit review call')).toBeNull());
  // His calendar is as it was.
  expect(await db.calendar_events.toArray()).toEqual(events);
  await undo();
  expect(await screen.findByText('Edit review call')).toBeTruthy();
});
