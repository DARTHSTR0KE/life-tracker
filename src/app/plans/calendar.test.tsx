import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ensureSeeded, getSettings, updateSettings } from '../../data/base';
import { CALENDARS } from '../../data/calendarState';
import { db } from '../../data/db';
import { seedCalendar } from '../../data/demo';
import { isFromEvent } from '../../rules/calendar';
import { PlansScreen } from '../PlansScreen';
import { CalendarPage } from '../settings/CalendarPage';
import { TodayScreen } from '../TodayScreen';
import { PlanSheet } from './PlanSheet';

const show = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>);
const click = (name: string | RegExp, role = 'button') => act(async () => void fireEvent.click(screen.getByRole(role, { name })));
beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  await seedCalendar();
});
afterEach(cleanup);

describe('events from the phone’s calendars', () => {
  it('are on Today without a box, and in Coming up', async () => {
    show(<TodayScreen />);
    expect((await screen.findAllByText('Game night with Vicky')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('checkbox', { name: /Game night/ })).toBeNull();
    cleanup();
    show(<PlansScreen />);
    expect(await screen.findByRole('button', { name: /Client review.*from your calendar/ })).toBeTruthy();
    // Not in his ledger: they earn nothing.
    expect(await db.ledger.count()).toBe(0);
  });

  it('"Make it a plan" makes one plan, and the event is not there twice', async () => {
    show(<PlansScreen />);
    fireEvent.click(await screen.findByRole('button', { name: /Flight to Delhi/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Make it a plan' }));
    await screen.findByRole('textbox', { name: 'What' });
    // It is in the calendar already.
    expect(screen.queryByRole('switch', { name: /Google Calendar/ })).toBeNull();
    await click('Save plan');
    await waitFor(async () => expect(await db.plans.count()).toBe(1));
    const [p] = await db.plans.toArray();
    expect(p).toMatchObject({ title: 'Flight to Delhi', kind: 'trip', going_by: 'flight', time: '10:10', calendar: null });
    expect(isFromEvent(p)).toBe(true);
    await waitFor(() => expect(screen.getAllByRole('button', { name: /Flight to Delhi/ })).toHaveLength(1));
  });
});

describe('Add to Google Calendar', () => {
  const save = async () => {
    fireEvent.change(await screen.findByRole('textbox', { name: 'What' }), { target: { value: 'Movie tomorrow 21:30' } });
    await click('Save plan');
    await waitFor(async () => expect(await db.plans.count()).toBe(1));
    return (await db.plans.toArray())[0].calendar;
  };
  const keyOf = async (name: string) => ((await db.meta.get(CALENDARS))!.value as { calendars: { key: string; name: string }[] }).calendars.find((c) => c.name === name)!.key;

  it('is on by itself and goes to the calendar he picked', async () => {
    await updateSettings({ calendar: { ...(await getSettings()).calendar, newPlans: await keyOf('Work') } });
    show(<PlanSheet open onClose={() => {}} />);
    await waitFor(() => expect(screen.getByRole('switch', { name: /Add to Google Calendar/ }).getAttribute('aria-checked')).toBe('true'));
    expect(await save()).toBe(await keyOf('Work'));
  });
  it('off stays off', async () => {
    show(<PlanSheet open onClose={() => {}} />);
    await waitFor(() => expect(screen.getByRole('switch', { name: /Add to Google Calendar/ }).getAttribute('aria-checked')).toBe('true'));
    await click(/Add to Google Calendar/, 'switch');
    expect(await save()).toBeNull();
  });
  it('"Ask me" asks on the sheet', async () => {
    await updateSettings({ calendar: { ...(await getSettings()).calendar, newPlans: 'ask' } });
    show(<PlanSheet open onClose={() => {}} />);
    fireEvent.click(await screen.findByRole('radio', { name: 'Work' }));
    expect(await save()).toBe(await keyOf('Work'));
  });
});

describe('Settings, Calendar', () => {
  it('a calendar switched off leaves every screen', async () => {
    show(<CalendarPage />);
    fireEvent.click(await screen.findByRole('switch', { name: /^Work/ }));
    await waitFor(async () => expect((await db.calendar_events.toArray()).map((e) => e.title)).not.toContain('Client review'));
    expect(Object.values((await getSettings()).calendar.show)).toEqual([false]);
    fireEvent.click(screen.getByRole('radio', { name: 'Ask me' }));
    await waitFor(async () => expect((await getSettings()).calendar.newPlans).toBe('ask'));
  });
  it('before the phone sent anything the laptop says where to go', async () => {
    await db.meta.delete(CALENDARS);
    show(<CalendarPage />);
    expect(await screen.findByText(/On the phone, open Settings, then Calendar/)).toBeTruthy();
  });
});
