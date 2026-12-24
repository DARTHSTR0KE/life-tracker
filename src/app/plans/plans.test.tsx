import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureSeeded, today, updateSettings } from '../../data/base';
import { db } from '../../data/db';
import { addPlan, addToBag } from '../../data/plansRepo';
import { addSpecialDay } from '../../data/specialDaysRepo';
import { addTask } from '../../data/tasksRepo';
import { slotMinute } from '../../rules/cuteMoments';
import { addDays } from '../../rules/day';
import { minToHm } from '../../rules/route';
import { PARTNER } from '../../rules/planKinds';
import { PlansScreen } from '../PlansScreen';
import { TodayScreen } from '../TodayScreen';
import { PlanSheet } from './PlanSheet';
import { dateRange, planNote } from './planText';

const show = (el: React.ReactNode, at = '/') => render(<MemoryRouter initialEntries={[at]}>{el}</MemoryRouter>);
// A day on which "Selfie time" is due, in the minute after it is.
const DAY = '2026-12-22';
const at = (day: string, time: string) => vi.setSystemTime(new Date(`${day}T${time}:00+05:30`));
beforeEach(async () => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  at(DAY, minToHm(slotMinute(DAY, 0, 1) + 1));
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  await updateSettings({ partnerName: 'Coony' });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const click = (name: string | RegExp, role = 'button') => act(async () => void fireEvent.click(screen.getByRole(role, { name })));

describe('Add a plan', () => {
  it('reads kind, day, time and who from the words, and saves', async () => {
    show(<PlanSheet open onClose={() => {}} />);
    const what = await screen.findByRole('textbox', { name: 'What' });
    fireEvent.change(what, { target: { value: 'Ferry to Alibaug with Coony tomorrow 8:15' } });
    fireEvent.blur(what);
    expect(screen.getByRole('radio', { name: 'Trip' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Ferry' }).getAttribute('aria-checked')).toBe('true');
    await click('Save plan');
    await waitFor(async () => expect(await db.plans.count()).toBe(1));
    const [p] = await db.plans.toArray();
    expect(p).toMatchObject({ kind: 'trip', going_by: 'ferry', time: '08:15', start_date: addDays(await today(), 1), with_name: PARTNER, bag: [], calendar: null });
  });
  it('a weekly gym has no last day', async () => {
    show(<PlanSheet open onClose={() => {}} />);
    fireEvent.change(await screen.findByRole('textbox', { name: 'What' }), { target: { value: 'Leg day' } });
    expect(screen.getByRole('radio', { name: 'Gym' }).getAttribute('aria-checked')).toBe('true');
    await click('Every week', 'switch');
    expect(screen.queryByLabelText('Ends: day')).toBeNull();
    await click('Save plan');
    await waitFor(async () => expect((await db.plans.toArray())[0]).toMatchObject({ kind: 'gym', repeat_weekly: true, going_by: null, bag: null }));
  });
  it('Date opens the date day', async () => {
    show(<PlanSheet open onClose={() => {}} />);
    await screen.findByRole('textbox', { name: 'What' });
    await click('Date', 'radio');
    expect(await screen.findByRole('dialog', { name: /special day|date day/i })).toBeTruthy();
  });
  it('changing one keeps its bag list', async () => {
    const p = await addPlan({ title: 'Goa', start_date: await today(), kind: 'trip', bag: [] });
    await addToBag(p.id, 'Tickets');
    show(<PlanSheet open plan={(await db.plans.get(p.id))!} onClose={() => {}} />);
    fireEvent.change(await screen.findByRole('textbox', { name: 'What' }), { target: { value: 'Goa again' } });
    await click('Save plan');
    await waitFor(async () => expect((await db.plans.get(p.id))!.title).toBe('Goa again'));
    expect((await db.plans.get(p.id))!.bag).toHaveLength(1);
  });
});

describe('Today', () => {
  it('the day before a trip: packing, with a list that ticks', async () => {
    const p = await addPlan({ title: 'Ferry to Alibaug', start_date: addDays(await today(), 1), time: '08:15', kind: 'trip', going_by: 'ferry', bag: [] });
    await addToBag(p.id, 'Tickets');
    show(<TodayScreen />);
    await screen.findByText('Alibaug is tomorrow. Time to pack.');
    const card = screen.getByRole('region', { name: 'Packing' });
    await act(async () => void fireEvent.click(within(card).getByRole('checkbox', { name: 'Tickets' })));
    await waitFor(async () => expect((await db.plans.get(p.id))!.bag![0].done).toBe(true));
    // The card says it: no second line for the same plan.
    expect(screen.queryByText('Alibaug')).toBeNull();
  });
  it('a travel day: the card first, and the tasks can wait', async () => {
    await addTask({ title: 'Call the bank', list: 'personal', quadrant: 1, estimate_min: 15, due_date: await today(), steps: [] });
    const p = await addPlan({ title: 'Flight to Goa', start_date: await today(), time: '23:59', leave_at: '23:58', end_date: addDays(await today(), 3), kind: 'trip', going_by: 'flight', with_name: PARTNER, bag: [] });
    show(<TodayScreen />);
    await screen.findByText('Travel day. The rest can wait.');
    const card = screen.getByRole('region', { name: 'Today’s plan' });
    expect(within(card).getByText('Coony')).toBeTruthy();
    expect(within(card).getByText('23:58')).toBeTruthy();
    const waits = screen.getByText('The rest can wait');
    expect(waits.compareDocumentPosition(screen.getByText('Call the bank')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Now' })).toBeNull();
    await act(async () => void fireEvent.click(within(card).getByRole('button', { name: 'On my way' })));
    await waitFor(async () => expect((await db.plans.get(p.id))!.left_at).toBeTruthy());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'On my way' })).toBeNull());
  });
  it('a cute moment plays when nothing else is on, and waits while a trip or a plan has the scene', async () => {
    const cute = /High five|Selfie time|A little dance|A flower for you|Peek-a-boo|twirl/;
    show(<TodayScreen />);
    expect(await screen.findByText(cute)).toBeTruthy();
    cleanup();
    localStorage.clear();
    // On a trip he only walks in the street: it is still the trip's.
    const p = await addPlan({ title: 'Goa', start_date: addDays(DAY, -1), end_date: addDays(DAY, 2), kind: 'trip', bag: [] });
    show(<TodayScreen />);
    await screen.findByText(/In Goa/);
    expect(screen.queryByText(cute)).toBeNull();
    // Home again: it was not used up.
    await act(async () => void (await db.plans.update(p.id, { deleted_at: new Date().toISOString() })));
    expect(await screen.findByText(cute)).toBeTruthy();
  });
  it('a date day keeps the scene as well', async () => {
    await addSpecialDay({ kind: 'date_day', title: 'Date day', date: DAY });
    show(<TodayScreen />);
    await screen.findByText('Work can wait today');
  });
  it('up to 7 days before: one quiet line', async () => {
    await addPlan({ title: 'Trip to Goa', start_date: addDays(await today(), 4), kind: 'trip' });
    show(<TodayScreen />);
    expect((await screen.findByRole('button', { name: /^Goa/ })).textContent).toBe('Goain 4 days');
  });
});

describe('Coming up', () => {
  it('shows the next trip big, then this week and later', async () => {
    const day = await today();
    await addPlan({ title: 'Train to Pune', start_date: addDays(day, 4), time: '07:10', kind: 'trip', going_by: 'train' });
    await addPlan({ title: 'Movie with Coony', start_date: addDays(day, 2), time: '21:30', place: 'PVR Juhu', kind: 'movie', with_name: PARTNER });
    await addPlan({ title: 'Goa', start_date: addDays(day, 40), end_date: addDays(day, 43), kind: 'trip', going_by: 'flight' });
    show(<PlansScreen />, '/us/plans');
    await screen.findByText('Train to Pune, in 4 days');
    expect(within(screen.getByRole('region', { name: 'This week' })).getByText(/21:30, PVR Juhu/)).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Later' })).getByText(/by flight/)).toBeTruthy();
    await click('Show the month');
    expect(screen.getByRole('grid')).toBeTruthy();
    await click('Show the list');
    await click(/^Train to Pune/);
    expect(await screen.findByRole('dialog', { name: 'Change the plan' })).toBeTruthy();
  });
});

it('days read plainly', () => {
  expect(dateRange('2027-01-16', '2027-01-18')).toBe('16 to 18 Jan');
  expect(dateRange('2027-03-30', '2027-04-02')).toBe('30 Mar to 2 Apr');
  const p = { id: 'a', title: 'Alibaug', start_date: '2027-01-16', end_date: '2027-01-18', time: null, place: null, kind: 'trip' as const, going_by: 'ferry' as const };
  expect(planNote(p, '2026-12-22')).toBe('16 to 18 Jan, by ferry');
  expect(planNote(p, '2027-01-17')).toBe('Until Monday');
  expect(planNote({ ...p, title: 'Gym', kind: 'gym', going_by: null, end_date: null, time: '08:00', repeat_weekly: true }, '2027-01-16')).toBe('Every Saturday, 08:00');
});
