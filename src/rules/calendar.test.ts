import { describe, expect, it } from 'vitest';
import { calendarNote, eventAt, eventLink, eventPlan, followEvent, fromEvent, fullName, isShown, nameCalendars, nextOfEach, planCalendar, toEvents, withoutPlans, withoutTasks, type CalEvent, type EventTask, type PhoneCalendar, type PhoneEvent } from './calendar';
import { planMoment, plansOfDay } from './planTime';

const cal = (o: Partial<PhoneCalendar> & { id: string }): PhoneCalendar => ({ name: o.id, owner: '', account: 'me@gmail.com', type: 'com.google', colour: '#4285f4', primary: false, canWrite: true, visible: true, ...o });
const PHONE = [
  cal({ id: '9', name: 'Birthdays', owner: 'addressbook#contacts@group.v.calendar.google.com', canWrite: false }),
  cal({ id: '3', name: 'Holidays in India', owner: 'en.indian#holiday@group.v.calendar.google.com', canWrite: false }),
  cal({ id: '2', name: 'me@studio.in', owner: 'me@studio.in', account: 'me@studio.in', primary: true }),
  cal({ id: '1', name: 'me@gmail.com', owner: 'me@gmail.com', primary: true }),
  cal({ id: '4', name: 'Holidays in India', owner: 'en.indian#holiday@group.v.calendar.google.com', account: 'me@studio.in', canWrite: false }),
  cal({ id: '5', name: 'My calendar', owner: 'My calendar', account: 'My calendar', type: 'LOCAL' }),
];
const named = nameCalendars(PHONE);
const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const ev = (o: Partial<PhoneEvent> & { id: string }): PhoneEvent => ({ calendar: '1', title: 'Thing', begin: ist('2026-12-23T15:00'), end: ist('2026-12-23T16:00'), allDay: false, place: '', ...o });

describe('the calendars on the phone', () => {
  it('have their own name with the address under it; his own first, birthdays last', () => {
    expect(named.map((c) => [c.name, c.address])).toEqual([['me@gmail.com', undefined], ['me@studio.in', undefined], ['My calendar', undefined], ['Holidays in India', undefined], ['Birthdays', undefined]]);
    expect(named.map((c) => c.where)).toEqual(['Google Calendar', 'Google Calendar', 'On this phone', 'Google Calendar', 'Google Calendar']);
    const more = nameCalendars([
      cal({ id: '1', name: 'Me Myself', owner: 'me@gmail.com', primary: true }),
      cal({ id: '2', name: 'Family', owner: 'abc123@group.calendar.google.com', account: 'second@gmail.com' }),
      cal({ id: '3', name: 'Asha', owner: 'asha@gmail.com', canWrite: false }),
    ]);
    expect(more.map(fullName)).toEqual(['Me Myself, me@gmail.com', 'Family, second@gmail.com', 'Asha, asha@gmail.com']);
  });
  it('four Gmail accounts are told apart, and work is known', () => {
    const four = nameCalendars(['a', 'b', 'c', 'd'].map((x) => cal({ id: x, name: `${x}@gmail.com`, owner: `${x}@gmail.com`, account: `${x}@gmail.com`, primary: true })));
    expect(four.map((c) => c.name)).toEqual(['a@gmail.com', 'b@gmail.com', 'c@gmail.com', 'd@gmail.com']);
    expect(named.map((c) => !!c.work)).toEqual([false, true, false, false, false]);
  });
  it('the holidays of one country are there once, and what he chose for the three copies still counts', () => {
    const owners = ['en.indian', 'en-in.indian', 'en-gb.indian'];
    const three = nameCalendars([...owners.map((o, i) => cal({ id: `${i}`, name: 'Holidays in India', owner: `${o}#holiday@group.v.calendar.google.com`, account: `${i}@gmail.com`, canWrite: false })), cal({ id: '9', name: 'Holidays in France', owner: 'en.french#holiday@group.v.calendar.google.com', canWrite: false })]);
    expect(three.map((c) => [c.name, c.phoneIds.length])).toEqual([['Holidays in France', 1], ['Holidays in India', 3]]);
    const h = three[1];
    const [a, b, c] = h.was!;
    expect(isShown(h, {})).toBe(true);
    expect(isShown(h, { [a]: false, [b]: false })).toBe(true);
    expect(isShown(h, { [a]: false, [b]: false, [c]: false })).toBe(false);
    // His new choice wins, and a fourth account later changes nothing.
    expect(isShown(h, { [h.key]: false, [a]: true })).toBe(false);
  });
  it('the ones that are only on the phone are apart and off, until he wants one', () => {
    const l = nameCalendars([PHONE[3], PHONE[5], cal({ id: '6', name: 'Samsung Calendar', owner: 'me@gmail.com', type: 'com.osp.app.signin' }), cal({ id: '7', name: 'Contacts’ important dates', owner: '', account: 'Phone', type: 'com.android.contacts' }), cal({ id: '8', name: 'Calendar', owner: 'me@outlook.com', account: 'me@outlook.com', type: 'com.microsoft.office.outlook.USER_ACCOUNT' })]);
    expect(l.filter((c) => c.device).map((c) => c.name).sort()).toEqual(['Contacts’ important dates', 'My calendar', 'Samsung Calendar']);
    expect(l.filter((c) => c.device && c.on)).toEqual([]);
    expect(isShown(named[2], { [named[2].key]: true })).toBe(true);
  });
  it('one that two accounts share is there once', () => expect(named.find((c) => c.name === 'Holidays in India')!.phoneIds).toEqual(['3', '4']));
  it('everything is shown at first but birthdays and the phone’s own; his own choice wins', () => {
    expect(named.map((c) => isShown(c, {}))).toEqual([true, true, false, true, false]);
    expect(isShown(named[0], { [named[0].key]: false })).toBe(false);
    expect(isShown(named[4], { [named[4].key]: true })).toBe(true);
  });
  it('keys stay the same whatever the order or the phone’s own numbers', () => {
    const again = nameCalendars([...PHONE].reverse().map((c) => ({ ...c, id: `x${c.id}` })));
    expect(again.map((c) => c.key)).toEqual(named.map((c) => c.key));
  });
  it('the keys are the ones from before, so what he picked stays', () => {
    // As made by the version before this one.
    expect(named.filter((c) => !c.was).map((c) => c.key)).toEqual(['39468413', '8d35ef75', 'ede54960', 'b46b9116']);
  });
  it('new plans go where he said, else to his first own one, never where he can’t write', () => {
    expect(planCalendar(named, named[1].key)?.name).toBe('me@studio.in');
    expect(planCalendar(named, null)?.name).toBe('me@gmail.com');
    expect(planCalendar(named, named[3].key)?.name).toBe('me@gmail.com');
    expect(planCalendar(named.filter((c) => !c.write), null)).toBeNull();
  });
});

describe('events', () => {
  it('leave out his plans’ own events, other calendars, and the same meeting twice', () => {
    const list = toEvents([ev({ id: 'a', calendar: '2' }), ev({ id: 'b' }), ev({ id: 'c', title: 'Mine' }), ev({ id: 'd', calendar: '77', title: 'Elsewhere' }), ev({ id: 'e', title: ' ', calendar: '2' })], named, new Set(['c']));
    expect(list.map((e) => [e.title, e.calendar_name])).toEqual([['Busy', 'me@studio.in'], ['Thing', 'me@gmail.com']]);
  });
  it('carry only what the laptop needs', () => {
    const [e] = toEvents([ev({ id: 'a', place: ' Office ' })], named, new Set());
    expect(Object.keys(e).sort()).toEqual(['all_day', 'calendar', 'calendar_name', 'colour', 'ends_at', 'event_id', 'id', 'link', 'place', 'starts_at', 'title']);
    expect(e.place).toBe('Office');
  });
  it('a repeating event has an id for each time', () => {
    const list = toEvents([ev({ id: 'a' }), ev({ id: 'a', begin: ist('2026-12-24T15:00'), end: ist('2026-12-24T16:00') })], named, new Set());
    expect(new Set(list.map((e) => e.id)).size).toBe(2);
  });
});

const one = (o: Partial<PhoneEvent>): CalEvent => toEvents([ev({ id: 'z', ...o })], named, new Set())[0];
const RULE = 0;
describe('an event on the day', () => {
  it('sits at its India time', () => expect(eventPlan(one({}), true)).toMatchObject({ start_date: '2026-12-23', time: '15:00', end_date: null, end_time: '16:00', event: true }));
  it('all day is stored in UTC and is still on the right day, for one day and for three', () => {
    const day = eventPlan(one({ allDay: true, begin: Date.parse('2026-12-25T00:00:00Z'), end: Date.parse('2026-12-26T00:00:00Z') }), true);
    expect(day).toMatchObject({ start_date: '2026-12-25', end_date: null, time: null });
    expect(['2026-12-24', '2026-12-25', '2026-12-26'].map((d) => plansOfDay([day], d, RULE).length)).toEqual([0, 1, 0]);
    const three = eventPlan(one({ allDay: true, begin: Date.parse('2026-12-25T00:00:00Z'), end: Date.parse('2026-12-28T00:00:00Z') }), true);
    expect(three).toMatchObject({ start_date: '2026-12-25', end_date: '2026-12-27' });
    expect(['2026-12-24', '2026-12-26', '2026-12-27', '2026-12-28'].map((d) => plansOfDay([three], d, RULE).length)).toEqual([0, 1, 1, 0]);
  });
  it('at 00:30 it is on its own date', () => {
    const late = eventPlan(one({ begin: ist('2026-12-24T00:30'), end: ist('2026-12-24T01:30') }), true);
    expect(plansOfDay([late], '2026-12-23', RULE)).toHaveLength(0);
    expect(plansOfDay([late], '2026-12-24', RULE)).toHaveLength(1);
  });
  it('“Flight to Delhi” gets the plane while it is on, and only then', () => {
    const f = eventPlan(one({ title: 'Flight to Delhi' }), true);
    expect(planMoment([f], ist('2026-12-23T15:30'), RULE)).toMatchObject({ phase: 'now', scene: 'flight' });
    expect(planMoment([f], ist('2026-12-23T12:00'), RULE)).toBeNull();
    expect(planMoment([f], ist('2026-12-22T20:00'), RULE)).toBeNull();
    expect(planMoment([eventPlan(one({ title: 'Flight to Delhi' }), false)], ist('2026-12-23T15:30'), RULE)).toBeNull();
    expect(planMoment([eventPlan(one({ title: 'Client review' }), true)], ist('2026-12-23T15:30'), RULE)).toBeNull();
  });
  it('says which calendar', () => {
    expect(calendarNote({ calendar_name: 'Work' })).toBe('Work calendar');
    expect(calendarNote({ calendar_name: 'Personal' })).toBe('Google Calendar');
    // Never an address on the day.
    expect(calendarNote({ calendar_name: 'me@studio.in' })).toBe('Work calendar');
    expect(calendarNote({ calendar_name: 'me@gmail.com' })).toBe('Google Calendar');
    expect(calendarNote({ calendar_name: 'Holidays in India' })).toBe('Holidays in India');
  });
  it('is not shown next to the plan that is the same, or was made from it', () => {
    const e = one({ title: 'Dinner' });
    const plan = { id: 'p', title: 'dinner ', start_date: '2026-12-23', end_date: null, time: '15:00', place: null };
    expect(withoutPlans([e], [plan])).toEqual([]);
    expect(withoutPlans([e], [{ ...plan, time: '18:00' }])).toHaveLength(1);
    expect(withoutPlans([e], [{ ...plan, title: 'Dinner at Bastian', time: '20:00', calendar_event: fromEvent(e) }])).toEqual([]);
    expect(withoutPlans([e], [{ ...plan, deleted_at: 'x' }])).toHaveLength(1);
  });
  it('a daily call is in the list once', () => {
    const daily = ['23', '24', '25'].map((d) => eventPlan(one({ title: 'Stand up', begin: ist(`2026-12-${d}T11:00`), end: ist(`2026-12-${d}T11:15`) }), true));
    expect(nextOfEach(daily)).toEqual([daily[0]]);
  });
});

describe('an event made a task', () => {
  const task = (e: CalEvent, o: Partial<EventTask> = {}): EventTask => ({ title: e.title, status: 'open', plan_day: '2026-12-23', plan_time: '15:00', calendar_event: eventLink(e), calendar_event_at: eventAt(e), ...o });
  const e = one({ title: 'Client review' });
  const moved = one({ title: 'Client review', begin: ist('2026-12-24T11:00'), end: ist('2026-12-24T12:00') });

  it('is there once, as the task; the task deleted, it is back', () => {
    expect(withoutTasks([e], [task(e)])).toEqual([]);
    expect(withoutTasks([e], [task(e, { status: 'done' })])).toEqual([]);
    expect(withoutTasks([e], [task(e, { deleted_at: 'x' })])).toEqual([e]);
    expect(withoutTasks([e], [{ ...task(e), calendar_event: null }])).toEqual([e]);
  });
  it('the event moved: the open task goes along and it is still there once', () => {
    const patch = followEvent(task(e), [moved])!;
    expect(patch).toEqual({ plan_day: '2026-12-24', plan_time: '11:00', calendar_event_at: '2026-12-24 11:00' });
    expect(followEvent({ ...task(e), ...patch }, [moved])).toBeNull();
    expect(withoutTasks([moved], [task(e)])).toEqual([]);
  });
  it('not when he gave it a time himself, when it is done, or when the event is gone', () => {
    expect(followEvent(task(e, { plan_time: '17:00' }), [moved])).toEqual({ calendar_event_at: '2026-12-24 11:00' });
    expect(followEvent(task(e, { plan_day: null, plan_time: null }), [moved])).toEqual({ calendar_event_at: '2026-12-24 11:00' });
    expect(followEvent(task(e, { status: 'done' }), [moved])).toBeNull();
    expect(followEvent(task(e), [])).toBeNull();
  });
  it('of a series only the one he tapped, also after that one was moved', () => {
    const on = (d: string, o: Partial<PhoneEvent> = {}) => one({ id: 's', title: 'Stand up', repeats: true, begin: ist(`2026-12-${d}T11:00`), end: ist(`2026-12-${d}T11:15`), ...o });
    const t = task(on('23'), { plan_time: '11:00' });
    expect(withoutTasks([on('23'), on('24')], [t]).map(eventAt)).toEqual(['2026-12-24 11:00']);
    // Google makes a new event for one that is moved out of its series.
    const out = on('23', { id: 'new', repeats: false, original: 's', originalAt: ist('2026-12-23T11:00'), begin: ist('2026-12-23T16:00'), end: ist('2026-12-23T16:15') });
    expect(withoutTasks([out, on('24')], [t]).map(eventAt)).toEqual(['2026-12-24 11:00']);
    expect(followEvent(t, [out, on('24')])).toMatchObject({ plan_time: '16:00' });
  });
  it('all day: the day, any time', () => {
    const day = (d: string) => one({ allDay: true, begin: Date.parse(`2026-12-${d}T00:00:00Z`), end: Date.parse(`2026-12-${Number(d) + 1}T00:00:00Z`) });
    expect(eventAt(day('25'))).toBe('2026-12-25');
    expect(followEvent(task(day('25'), { plan_day: '2026-12-25', plan_time: null }), [day('26')])).toMatchObject({ plan_day: '2026-12-26', plan_time: null });
  });
});
