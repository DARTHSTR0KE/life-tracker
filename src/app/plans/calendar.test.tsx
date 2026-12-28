import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureSeeded, getSettings, updateSettings } from '../../data/base';
import { CALENDARS } from '../../data/calendarState';
import { db } from '../../data/db';
import { seedCalendar } from '../../data/demo';
import { dayKey } from '../../rules/day';
import { isFromEvent } from '../../rules/calendar';
import { CalendarPage } from '../settings/CalendarPage';

const show = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>);
const open = (at: string) =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <AppRoutes />
    </MemoryRouter>,
  );
const click = (name: string | RegExp, role = 'button') => act(async () => void fireEvent.click(screen.getByRole(role, { name })));
/** How many rows are folded away depends on the weekday these tests run on. */
async function openAll(looking: RegExp) {
  await screen.findByRole('button', { name: /Client review/ });
  if (!screen.queryByRole('button', { name: looking })) fireEvent.click(await screen.findByRole('button', { name: /^\d+ more$/ }));
}
beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  await seedCalendar();
});
afterEach(cleanup);

describe('events from the phone’s calendars', () => {
  it('are in his day, with a tick of their own, and in Coming up', async () => {
    // In the afternoon: late in the evening the game night is over.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${dayKey(new Date())}T15:00:00+05:30`) });
    open('/day');
    expect((await screen.findAllByText('Game night with Kabir')).length).toBeGreaterThan(0);
    expect(screen.getByRole('checkbox', { name: 'Game night with Kabir: were you there?' }).getAttribute('aria-checked')).toBe('false');
    cleanup();
    open('/us/plans');
    expect(await screen.findByRole('button', { name: /Client review.*from your calendar/ })).toBeTruthy();
    // Not in his ledger: they earn nothing.
    expect(await db.ledger.count()).toBe(0);
    vi.useRealTimers();
  });

  it('"Time to get there" is kept for each time it comes, and stands before it in the day', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${dayKey(new Date())}T15:00:00+05:30`) });
    open('/day');
    const [event] = await screen.findAllByRole('button', { name: /^Game night with Kabir.*Open it/ });
    await act(async () => void fireEvent.click(event));
    fireEvent.click(await screen.findByRole('radio', { name: '30 min' }));
    await waitFor(async () => expect(Object.values((await getSettings()).travel)).toEqual([30]));
    expect(await screen.findByRole('button', { name: /^30 min to get there/ })).toBeTruthy();
    fireEvent.click(await screen.findByRole('radio', { name: 'None' }));
    await waitFor(async () => expect((await getSettings()).travel).toEqual({}));
    vi.useRealTimers();
  });

  it('"Make it a plan" makes one plan, and the event is not there twice', async () => {
    open('/us/plans');
    await openAll(/Flight to Delhi/);
    fireEvent.click(await screen.findByRole('button', { name: /Flight to Delhi/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Make it a plan' }));
    await screen.findByRole('textbox', { name: 'Where to?' });
    // It is in the calendar already.
    expect(screen.queryByRole('switch', { name: /Google Calendar/ })).toBeNull();
    await click('Save');
    await waitFor(async () => expect(await db.plans.count()).toBe(1));
    const [p] = await db.plans.toArray();
    expect(p).toMatchObject({ title: 'Flight to Delhi', kind: 'trip', going_by: 'flight', time: '10:10', calendar: null });
    expect(isFromEvent(p)).toBe(true);
    cleanup();
    open('/us/plans');
    await openAll(/Flight to Delhi/);
    await waitFor(() => expect(screen.getAllByRole('button', { name: /Flight to Delhi/ })).toHaveLength(1));
  });
});

describe('"Make it a task"', () => {
  it('opens Add a task filled in; then it is there once, and back when the task is deleted', async () => {
    open('/us/plans');
    fireEvent.click(await screen.findByRole('button', { name: /Client review/ }));
    const both = (await screen.findAllByRole('button', { name: /^Make it a/ })).map((b) => b.textContent);
    // From a work account the task comes first.
    expect(both).toEqual(['Make it a task', 'Make it a plan']);
    expect(await screen.findByText('desk@studio.example')).toBeTruthy();
    await click('Make it a task');
    expect(((await screen.findByLabelText('What needs doing?')) as HTMLInputElement).value).toBe('Client review');
    expect(screen.getByRole('radio', { name: '1 hour' }).getAttribute('aria-checked')).toBe('true');
    await click('More');
    expect(screen.getByRole('radio', { name: 'Work' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Tomorrow' }).getAttribute('aria-checked')).toBe('true');
    await click('Add tomorrow at 3:00 pm');
    await waitFor(async () => expect(await db.tasks.count()).toBe(1));
    const [t] = await db.tasks.toArray();
    expect(t).toMatchObject({ title: 'Client review', list: 'work', plan_time: '15:00', estimate_min: 60, due_date: null });
    await waitFor(() => expect(screen.queryByRole('button', { name: /Client review.*from your calendar/ })).toBeNull());
    await act(async () => void (await db.tasks.update(t.id, { deleted_at: new Date().toISOString() })));
    expect(await screen.findByRole('button', { name: /Client review.*from your calendar/ })).toBeTruthy();
  });
  it('from a personal calendar the plan comes first', async () => {
    open('/us/plans');
    await openAll(/Kabir’s birthday lunch/);
    fireEvent.click(await screen.findByRole('button', { name: /Kabir’s birthday lunch/ }));
    expect((await screen.findAllByRole('button', { name: /^Make it a/ })).map((b) => b.textContent)).toEqual(['Make it a plan', 'Make it a task']);
  });
});

describe('Add to Google Calendar', () => {
  const cinema = async () => {
    open('/us/plans/new?text=Movie%20tomorrow%2021:30');
    await screen.findByRole('heading', { name: 'Cinema' });
    await click('More');
  };
  const save = async () => {
    await click('Save');
    await waitFor(async () => expect(await db.plans.count()).toBe(1));
    return (await db.plans.toArray())[0].calendar;
  };
  const keyOf = async (name: string) => ((await db.meta.get(CALENDARS))!.value as { calendars: { key: string; name: string }[] }).calendars.find((c) => c.name === name)!.key;

  it('is on by itself and goes to the calendar he picked', async () => {
    await updateSettings({ calendar: { ...(await getSettings()).calendar, newPlans: await keyOf('desk@studio.example') } });
    await cinema();
    await waitFor(() => expect(screen.getByRole('switch', { name: /Add to Google Calendar/ }).getAttribute('aria-checked')).toBe('true'));
    expect(await save()).toBe(await keyOf('desk@studio.example'));
  });
  it('off stays off', async () => {
    await cinema();
    await waitFor(() => expect(screen.getByRole('switch', { name: /Add to Google Calendar/ }).getAttribute('aria-checked')).toBe('true'));
    await click(/Add to Google Calendar/, 'switch');
    expect(await save()).toBeNull();
  });
  it('"Ask me" asks on the sheet', async () => {
    await updateSettings({ calendar: { ...(await getSettings()).calendar, newPlans: 'ask' } });
    await cinema();
    fireEvent.click(await screen.findByRole('radio', { name: /desk@studio/ }));
    expect(await save()).toBe(await keyOf('desk@studio.example'));
  });
});

describe('Settings, Calendar', () => {
  it('says which is which, and keeps the phone’s own in a closed group', async () => {
    show(<CalendarPage />);
    expect(await screen.findByRole('switch', { name: 'home@gmail.com' })).toBeTruthy();
    expect(screen.getAllByRole('switch', { name: 'Holidays in India' })).toHaveLength(1);
    expect(screen.getByRole('switch', { name: 'Family' })).toBeTruthy();
    expect(screen.queryByRole('switch', { name: 'Samsung Calendar' })).toBeNull();
    await click('More');
    await click(/Other calendars on this phone/);
    expect(screen.getByRole('switch', { name: 'Samsung Calendar' }).getAttribute('aria-checked')).toBe('false');
    expect(screen.queryByRole('radio', { name: /Samsung/ })).toBeNull();
  });
  it('"Not for me, every time" has a way back', async () => {
    await updateSettings({ notMine: { 'work|stand-up': 'Stand-up' } });
    show(<CalendarPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Show Stand-up again' }));
    await waitFor(async () => expect((await getSettings()).notMine).toEqual({}));
  });
  it('a calendar switched off leaves every screen', async () => {
    show(<CalendarPage />);
    fireEvent.click(await screen.findByRole('switch', { name: /^desk@studio/ }));
    await waitFor(async () => expect((await db.calendar_events.toArray()).map((e) => e.title)).not.toContain('Client review'));
    expect(Object.values((await getSettings()).calendar.show)).toEqual([false]);
    await click('More');
    fireEvent.click(screen.getByRole('radio', { name: 'Ask me' }));
    await waitFor(async () => expect((await getSettings()).calendar.newPlans).toBe('ask'));
  });
  it('before the phone sent anything the laptop says where to go', async () => {
    await db.meta.delete(CALENDARS);
    show(<CalendarPage />);
    expect(await screen.findByText(/On the phone, open Settings, then Calendar/)).toBeTruthy();
  });
});
