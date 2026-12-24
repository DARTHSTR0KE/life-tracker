import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PhoneCalendar, PhoneEvent } from '../rules/calendar';
import type { OwnEvent } from '../rules/calendarLink';

// A phone with two calendars, and the account's two tables. Both keep what is written.
const phone = vi.hoisted(() => ({
  android: true,
  access: { read: true, write: true, denied: false },
  calendars: [] as unknown[],
  events: [] as unknown[],
  own: [] as unknown[],
  next: 500,
  refused: 0,
}));
const cloud = vi.hoisted(() => ({ rows: new Map<string, Record<string, unknown>>(), state: null as Record<string, unknown> | null, calls: 0 }));

vi.mock('../platform/native', async (real) => ({ ...(await real<object>()), isAndroid: () => phone.android }));
vi.mock('../platform/calendar', () => ({
  calendarAccess: async () => phone.access,
  phoneCalendars: async () => phone.calendars,
  phoneEvents: async (ids: string[], from: number, to: number) => (phone.events as PhoneEvent[]).filter((e) => ids.includes(e.calendar) && e.end > from && e.begin < to),
  ownEvents: async () => phone.own,
  saveEvent: async (o: OwnEvent & { plan: string; calendar?: string; event?: string }) => {
    const { event, ...f } = o;
    if (event) {
      // Like PhoneCalendars.kt: only its own.
      const mine = (phone.own as OwnEvent[]).find((e) => e.id === event && e.plan === o.plan);
      if (!mine) return ((phone.refused += 1), null);
      Object.assign(mine, { ...f, calendar: mine.calendar });
      Object.assign((phone.events as PhoneEvent[]).find((e) => e.id === event)!, { title: f.title, begin: f.begin, end: f.end });
      return event;
    }
    const id = String(phone.next++);
    phone.own.push({ ...f, id });
    phone.events.push({ id, calendar: f.calendar, title: f.title, begin: f.begin, end: f.end, allDay: f.allDay, place: f.place });
    return id;
  },
  removeEvent: async (id: string, plan: string) => {
    const mine = (phone.own as OwnEvent[]).some((e) => e.id === id && e.plan === plan);
    phone.own = (phone.own as OwnEvent[]).filter((e) => e.id !== id);
    phone.events = (phone.events as PhoneEvent[]).filter((e) => e.id !== id);
    return mine;
  },
}));
vi.mock('./sync/syncStore', () => ({ signedIn: () => 'me' }));
vi.mock('./sync/supabase', () => ({
  getSupabase: () => ({
    from: (table: string) => {
      cloud.calls += 1;
      const done = (v: object) => Object.assign(Promise.resolve({ error: null, ...v }), {});
      if (table === 'calendar_state') return { upsert: (r: Record<string, unknown>) => ((cloud.state = r), done({})), select: () => ({ maybeSingle: () => done({ data: cloud.state }) }) };
      return {
        upsert: (rows: { id: string }[]) => (rows.forEach((r) => cloud.rows.set(r.id, r)), done({})),
        select: (_: string, o?: { head: boolean }) => (o?.head ? done({ count: cloud.rows.size }) : { order: () => ({ range: () => done({ data: [...cloud.rows.values()] }) }) }),
        delete: () => ({
          eq: () =>
            Object.assign(
              Promise.resolve().then(() => ({ error: null })),
              {
                in: (_: string, ids: string[]) => (ids.forEach((i) => cloud.rows.delete(i)), done({})),
                eq: (_: string, key: string) => ([...cloud.rows.values()].forEach((r) => r.calendar === key && cloud.rows.delete(r.id as string)), done({})),
                then: undefined as never,
              },
            ),
        }),
      };
    },
  }),
}));

const { setClock, updateSettings } = await import('./base');
const { db } = await import('./db');
const { refreshCalendar, receiveCalendar, showCalendar } = await import('./calendarSync');
const { addPlan, deletePlan, restorePlan, updatePlan } = await import('./plansRepo');
const { DEFAULT_SETTINGS } = await import('./settings');
const { addTask } = await import('./tasksRepo');
const { eventAt, eventLink } = await import('../rules/calendar');

const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const cal = (id: string, name: string, o: Partial<PhoneCalendar> = {}): PhoneCalendar => ({ id, name, owner: name, account: 'me@gmail.com', type: 'com.google', colour: '#4285f4', primary: true, canWrite: true, visible: true, ...o });
const names = async () => (await db.calendar_events.toArray()).map((e) => e.title).sort();
const keyOf = async (name: string) => ((await db.meta.get('calendar:state'))!.value as { calendars: { key: string; name: string }[] }).calendars.find((c) => c.name === name)!.key;

describe('the phone’s calendars', () => {
  beforeEach(async () => {
    setClock(() => new Date('2026-12-22T04:30:00Z'));
    await Promise.all(db.tables.map((t) => t.clear()));
    await updateSettings({ ...DEFAULT_SETTINGS });
    Object.assign(phone, { android: true, access: { read: true, write: true, denied: false }, refused: 0, own: [] });
    phone.calendars = [cal('1', 'me@gmail.com'), cal('2', 'me@studio.in'), cal('3', 'Birthdays', { owner: 'x#contacts@group.v.calendar.google.com', primary: false, canWrite: false })];
    phone.events = [
      { id: '10', calendar: '2', title: 'Client review', begin: ist('2026-12-23T15:00'), end: ist('2026-12-23T16:00'), allDay: false, place: 'Studio' },
      { id: '11', calendar: '1', title: 'Dentist', begin: ist('2026-12-24T12:00'), end: ist('2026-12-24T12:30'), allDay: false, place: '' },
      { id: '12', calendar: '3', title: 'Someone’s birthday', begin: Date.parse('2026-12-24T00:00:00Z'), end: Date.parse('2026-12-25T00:00:00Z'), allDay: true, place: '' },
    ];
    cloud.rows.clear();
    cloud.state = null;
  });

  it('shows his calendars but not birthdays, and sends the laptop only what it shows', async () => {
    await refreshCalendar();
    expect(await names()).toEqual(['Client review', 'Dentist']);
    expect([...cloud.rows.values()].map((r) => r.title).sort()).toEqual(['Client review', 'Dentist']);
    expect(JSON.stringify([...cloud.rows.values(), cloud.state])).not.toMatch(/event_id|phoneIds/);
  });

  it('a plan becomes one event, is never shown twice, and follows both ways', async () => {
    const p = await addPlan({ title: 'Movie with Coony', start_date: '2026-12-24', time: '21:30', kind: 'movie', calendar: 'default' });
    await refreshCalendar();
    await refreshCalendar();
    expect(phone.own).toHaveLength(1);
    expect(phone.own[0]).toMatchObject({ title: 'Movie with Coony', begin: ist('2026-12-24T21:30'), calendar: '1' });
    expect(await names()).toEqual(['Client review', 'Dentist']);
    expect(await db.plans.get(p.id)).toMatchObject({ calendar: await keyOf('me@gmail.com'), calendar_event: '500' });

    await updatePlan(p.id, { time: '19:00' });
    await refreshCalendar();
    expect(phone.own[0]).toMatchObject({ begin: ist('2026-12-24T19:00') });

    // He moves it in Google Calendar.
    Object.assign(phone.own[0] as OwnEvent, { begin: ist('2026-12-26T18:00'), end: ist('2026-12-26T21:00') });
    await refreshCalendar();
    expect(await db.plans.get(p.id)).toMatchObject({ start_date: '2026-12-26', time: '18:00' });

    await deletePlan(p.id);
    await refreshCalendar();
    expect(phone.own).toEqual([]);
    await restorePlan(p.id);
    await refreshCalendar();
    expect(phone.own).toHaveLength(1);

    // He deletes it there: the plan stays.
    phone.own = [];
    await refreshCalendar();
    await refreshCalendar();
    expect(phone.own).toEqual([]);
    expect(await db.plans.get(p.id)).toMatchObject({ deleted_at: null, calendar: null, calendar_event: null });
    expect(phone.refused).toBe(0);
  });

  it('his own events are never written to', async () => {
    const before = JSON.stringify(phone.events);
    await addPlan({ title: 'Dentist', start_date: '2026-12-24', time: '12:00' });
    await refreshCalendar();
    expect(JSON.stringify(phone.events)).toBe(before);
  });

  it('a calendar switched off is gone here and online; on again brings everything back', async () => {
    await refreshCalendar();
    await showCalendar(await keyOf('me@studio.in'), false);
    expect(await names()).toEqual(['Dentist']);
    expect([...cloud.rows.values()].map((r) => r.title)).toEqual(['Dentist']);
    await showCalendar(await keyOf('me@studio.in'), true);
    expect(cloud.rows.size).toBe(2);
    // Taken away by the laptop meanwhile: the phone notices.
    for (const [id, r] of cloud.rows) if (r.title === 'Client review') cloud.rows.delete(id);
    await refreshCalendar();
    expect(cloud.rows.size).toBe(2);
  });

  it('a task made from an event moves with it, on the phone and on the laptop, and Google is never written to', async () => {
    await refreshCalendar();
    const e = (await db.calendar_events.toArray()).find((x) => x.title === 'Client review')!;
    const t = await addTask({ title: e.title, list: 'work', quadrant: 1, estimate_min: 60, due_date: null, steps: [], plan_day: '2026-12-23', plan_time: '15:00', event: { link: eventLink(e), at: eventAt(e) } });
    const google = phone.events[0] as PhoneEvent;
    Object.assign(google, { begin: ist('2026-12-24T10:00'), end: ist('2026-12-24T11:00') });
    const before = JSON.stringify(phone.events);
    await refreshCalendar();
    expect(await db.tasks.get(t.id)).toMatchObject({ plan_day: '2026-12-24', plan_time: '10:00', status: 'open' });
    expect(JSON.stringify(phone.events)).toBe(before);
    // The laptop still has the old time and hears about it from the account.
    await db.tasks.update(t.id, { plan_day: '2026-12-23', plan_time: '15:00', calendar_event_at: '2026-12-23 15:00' });
    await db.meta.clear();
    phone.android = false;
    await receiveCalendar();
    expect(await db.tasks.get(t.id)).toMatchObject({ plan_day: '2026-12-24', plan_time: '10:00' });
    phone.android = true;
    // Deleted in Google: the task stays.
    phone.events = phone.events.slice(1);
    await refreshCalendar();
    expect(await db.tasks.get(t.id)).toMatchObject({ plan_day: '2026-12-24', plan_time: '10:00', deleted_at: null });
  });

  it('without permission nothing happens; taken away later, what was read goes', async () => {
    phone.access = { read: false, write: false, denied: false };
    await addPlan({ title: 'Trip', start_date: '2026-12-24', calendar: 'default' });
    await refreshCalendar();
    expect([await names(), phone.own, cloud.state]).toEqual([[], [], null]);
    phone.access = { read: true, write: true, denied: false };
    await refreshCalendar();
    expect(await names()).toHaveLength(2);
    phone.access = { read: false, write: false, denied: true };
    await refreshCalendar();
    expect([await names(), cloud.rows.size]).toEqual([[], 0]);
  });

  it('the laptop reads what the phone sent, and writes nothing', async () => {
    await refreshCalendar();
    await db.calendar_events.clear();
    await db.meta.clear();
    phone.android = false;
    await receiveCalendar();
    expect(await names()).toEqual(['Client review', 'Dentist']);
    expect((await db.meta.get('calendar:state'))!.value).toMatchObject({ at: '2026-12-22T04:30:00.000Z' });
    await showCalendar(await keyOf('me@studio.in'), false);
    expect(await names()).toEqual(['Dentist']);
    expect(cloud.rows.size).toBe(1);
  });
});
