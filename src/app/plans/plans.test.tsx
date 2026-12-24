import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureSeeded, today, updateSettings } from '../../data/base';
import { db } from '../../data/db';
import { addPlan, addToBag } from '../../data/plansRepo';
import { addSpecialDay } from '../../data/specialDaysRepo';
import { addPartnerNote } from '../../data/partnerRepo';
import { addTask } from '../../data/tasksRepo';
import { slotMinute } from '../../rules/cuteMoments';
import { addDays } from '../../rules/day';
import { minToHm } from '../../rules/route';
import { PARTNER } from '../../rules/planKinds';
import { TodayScreen } from '../TodayScreen';
import { dateRange, planNote } from './planText';

const show = (el: React.ReactNode, at = '/') => render(<MemoryRouter initialEntries={[at]}>{el}</MemoryRouter>);
/** Waits for it, then taps it. */
const tap = async (name: string | RegExp, role = 'button') => {
  const el = await screen.findByRole(role, { name });
  await act(async () => void fireEvent.click(el));
};
const open = (at: string) => show(<AppRoutes />, at);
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

const is = (name: string | RegExp) => screen.getByRole('radio', { name }).getAttribute('aria-checked');
const heading = (name: string | RegExp) => screen.findByRole('heading', { name });

describe('Add a plan', () => {
  it('a tile is enough: who and when are filled in, one tap saves', async () => {
    open('/us/plans/new');
    await heading('What’s the plan?');
    await click('Cinema');
    await heading('Cinema');
    expect(is('Both of us')).toBe('true');
    await click('Save');
    await waitFor(async () => expect(await db.plans.count()).toBe(1));
    expect((await db.plans.toArray())[0]).toMatchObject({ title: 'Cinema', kind: 'movie', who: 'both', with_name: PARTNER });
  });
  it('reads kind, day, time and who from the words, and the title has no name in it', async () => {
    open('/us/plans/new');
    fireEvent.change(await screen.findByLabelText('Type the plan'), { target: { value: 'Ferry to Alibaug with Coony tomorrow 8:15' } });
    await click('Go on');
    expect(is('Ferry')).toBe('true');
    expect(is('Both of us')).toBe('true');
    await click('Save');
    await waitFor(async () => expect(await db.plans.count()).toBe(1));
    const [p] = await db.plans.toArray();
    expect(p).toMatchObject({ kind: 'trip', going_by: 'ferry', time: '08:15', start_date: addDays(await today(), 1), with_name: PARTNER, bag: [], calendar: null });
    expect(p.title).not.toMatch(/coony/i);
    // A trip has more to it: its own page opens.
    expect(await heading(/^Alibaug, tomorrow/)).toBeTruthy();
  });
  it('a weekly gym has no last day', async () => {
    open('/us/plans/new?what=gym');
    await heading('Gym');
    await click('More');
    await click('Every week', 'switch');
    expect(screen.queryByLabelText('The same day')).toBeNull();
    await click('Save');
    await waitFor(async () => expect((await db.plans.toArray())[0]).toMatchObject({ kind: 'gym', who: 'me', repeat_weekly: true, going_by: null, bag: null }));
  });
  it('a day out for both is a special day; with friends it is a plan', async () => {
    open('/us/plans/new?what=day_out');
    await heading('Day out');
    await click('Save');
    await waitFor(async () => expect(await db.special_days.count()).toBe(1));
    const [d] = await db.special_days.toArray();
    expect(d).toMatchObject({ kind: 'date_day', title: 'Day out', who: 'both' });
    await tap('Change', 'link');
    await tap('Friends', 'radio');
    await click('Save');
    await waitFor(async () => expect((await db.special_days.get(d.id))!.deleted_at).toBeTruthy());
    expect((await db.plans.toArray())[0]).toMatchObject({ kind: 'day_out', title: 'Day out', who: 'friends' });
  });
  it('changing one keeps its bag list', async () => {
    const p = await addPlan({ title: 'Goa', start_date: await today(), kind: 'trip', bag: [] });
    await addToBag(p.id, 'Tickets');
    open(`/us/plan/${p.id}/edit`);
    fireEvent.change(await screen.findByLabelText('Where to?'), { target: { value: 'Goa again' } });
    await click('Save');
    await waitFor(async () => expect((await db.plans.get(p.id))!.title).toBe('Goa again'));
    expect((await db.plans.get(p.id))!.bag).toHaveLength(1);
  });
  it('deleting one can be undone', async () => {
    const p = await addPlan({ title: 'Dinner', start_date: await today(), kind: 'dinner' });
    open(`/us/plan/${p.id}/edit`);
    await heading('Dinner');
    await click('Delete this plan');
    await waitFor(async () => expect((await db.plans.get(p.id))!.deleted_at).toBeTruthy());
    await tap('Undo', 'button');
    await waitFor(async () => expect((await db.plans.get(p.id))!.deleted_at).toBeNull());
  });
});

describe('a plan’s page', () => {
  it('stops, the way there, and "That’s the day"', async () => {
    const d = await addSpecialDay({ kind: 'date_day', title: 'Day out', date: addDays(await today(), 3), time: '11:00', plan: [] });
    open(`/us/plan/${d.id}`);
    await heading('Day out');
    await click('Add a stop');
    fireEvent.change(await screen.findByLabelText('What?'), { target: { value: 'Ice cream' } });
    await click('Add it');
    await waitFor(async () => expect((await db.special_days.get(d.id))!.plan.map((x) => x.title)).toEqual(['Ice cream']));
    await click(/^How long to get there/);
    await click('Minutes to get there: more');
    await waitFor(async () => expect((await db.special_days.get(d.id))!.travel_min).toBe(15));
    await click('Done');
    await click('That’s the day');
    await waitFor(async () => expect((await db.special_days.get(d.id))!.plan_final).toBe(true));
  });
  it('the live day: "Done here" goes to the next stop, "End the day" ends it', async () => {
    const stop = (id: string, time: string, title: string) => ({ id, time, title, place: null, link: null, pay: null });
    const d = await addSpecialDay({ kind: 'date_day', title: 'Day out', date: await today(), time: '11:00', plan: [stop('a', '11:00', 'Ferry'), stop('b', '13:00', 'Lunch')] as never });
    open(`/us/live/${d.id}?start=1`);
    await heading('Ferry');
    await click('Done here');
    await heading('Lunch');
    await click('End the day');
    await waitFor(async () => expect((await db.special_days.get(d.id))!.started_at).toBeNull());
  });
  it('something that is gone opens Coming up', async () => {
    open('/us/plan/gone');
    await heading('Coming up');
  });
});

describe('Things about Ar', () => {
  it('an idea becomes a plan', async () => {
    await addPartnerNote('notes', 'Wants to see the new museum wing');
    open('/us/ideas');
    await heading('Ideas for a day out');
    await tap(/museum wing/, 'button');
    await heading('The new museum wing');
    await click('Save');
    await waitFor(async () => expect((await db.special_days.toArray())[0]).toMatchObject({ kind: 'date_day', title: 'The new museum wing' }));
  });
});

const whole = () => act(async () => void fireEvent.click(await screen.findByRole('button', { name: /^See the whole day/ })));

describe('Today', () => {
  it('the day before a trip: packing, and its list ticks on its own page', async () => {
    const p = await addPlan({ title: 'Ferry to Alibaug', start_date: addDays(await today(), 1), time: '08:15', kind: 'trip', going_by: 'ferry', bag: [] });
    await addToBag(p.id, 'Tickets');
    open('/');
    await screen.findByText('Alibaug is tomorrow. Time to pack.');
    expect(screen.getAllByText('Pack for Alibaug').length).toBeGreaterThan(0);
    await tap(/^See the whole day/);
    // One line for the plan, not two.
    expect(screen.getAllByRole('button', { name: /^Ferry to Alibaug/ })).toHaveLength(1);
    await tap(/^Ferry to Alibaug.*Pack: 0 of 1/);
    await tap(/^Finish packing/);
    await tap('Tickets', 'checkbox');
    await waitFor(async () => expect((await db.plans.get(p.id))!.bag![0].done).toBe(true));
  });
  it('a travel day: the plan first, and the tasks can wait', async () => {
    await addTask({ title: 'Call the bank', list: 'personal', quadrant: 1, estimate_min: 15, due_date: await today(), steps: [] });
    const p = await addPlan({ title: 'Flight to Goa', start_date: await today(), time: '23:59', leave_at: '23:58', end_date: addDays(await today(), 3), kind: 'trip', going_by: 'flight', with_name: PARTNER, bag: [] });
    open('/');
    await screen.findByText('Travel day. The rest can wait.');
    await tap(/^See the whole day/);
    const waits = screen.getByText('The rest can wait');
    expect(waits.compareDocumentPosition(screen.getByText('Call the bank')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Start: Call the bank' })).toBeNull();
    await tap(/^Flight to Goa.*Leave the house at 23:58/);
    await tap('On my way');
    await waitFor(async () => expect((await db.plans.get(p.id))!.left_at).toBeTruthy());
  });
  it('on a date day work can wait', async () => {
    await addSpecialDay({ kind: 'date_day', title: 'Date day', date: DAY });
    show(<TodayScreen />);
    expect((await screen.findAllByText('Work can wait today')).length).toBeGreaterThan(0);
  });
  it('up to 7 days before: one quiet line in the whole day', async () => {
    await addPlan({ title: 'Trip to Goa', start_date: addDays(await today(), 4), kind: 'trip' });
    show(<TodayScreen />);
    await whole();
    expect((await screen.findByRole('button', { name: /^Goa/ })).textContent).toBe('Goain 4 days');
  });
});

describe('Coming up', () => {
  it('lists what is planned by day, without a name in any title', async () => {
    const day = await today();
    await addPlan({ title: 'Train to Pune', start_date: addDays(day, 4), time: '07:10', kind: 'trip', going_by: 'train' });
    await addPlan({ title: 'Movie with Coony', start_date: addDays(day, 2), time: '21:30', place: 'PVR Juhu', kind: 'movie', with_name: PARTNER });
    await addPlan({ title: 'Goa', start_date: addDays(day, 40), end_date: addDays(day, 43), kind: 'trip', going_by: 'flight' });
    open('/us/plans');
    await screen.findByText('3 plans');
    const list = within(screen.getByRole('region', { name: 'What’s next' }));
    expect(list.getAllByRole('listitem').map((li) => within(li).getByRole('button').getAttribute('aria-label'))).toEqual([
      expect.stringMatching(/^Movie, .*, 21:30, both of you$/),
      expect.stringMatching(/^Train to Pune, .*, 07:10$/),
      expect.stringMatching(/^Goa, /),
    ]);
    await act(async () => void fireEvent.click(list.getByRole('button', { name: /^Movie/ })));
    expect(await heading('Movie')).toBeTruthy();
    expect(screen.getByText('PVR Juhu')).toBeTruthy();
  });
  it('a day of the month shows what is on it, and adds a plan for that day', async () => {
    const day = addDays(await today(), 2);
    await addPlan({ title: 'Dinner', start_date: day, time: '20:00', kind: 'dinner' });
    open(`/us/plans?day=${day}`);
    const add = await screen.findByRole('link', { name: 'Add a plan' });
    expect(add.getAttribute('href')).toBe(`/us/plans/new?day=${day}`);
    expect(await screen.findByRole('button', { name: /^Dinner, .*20:00/ })).toBeTruthy();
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
