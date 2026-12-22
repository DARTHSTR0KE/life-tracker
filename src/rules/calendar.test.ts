import { describe, expect, it } from 'vitest';
import { calendarNote, eventPlan, fromEvent, isShown, nameCalendars, nextOfEach, planCalendar, toEvents, withoutPlans, type CalEvent, type PhoneCalendar, type PhoneEvent } from './calendar';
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
  it('get plain names, never an e-mail address, his own first and birthdays last', () => {
    expect(named.map((c) => c.name)).toEqual(['Personal', 'Work', 'My calendar', 'Holidays in India', 'Birthdays']);
    expect(JSON.stringify(named.map(({ phoneIds: _, ...c }) => c))).not.toContain('@');
    expect(named.map((c) => c.where)).toEqual(['Google Calendar', 'Google Calendar', 'On this phone', 'Google Calendar', 'Google Calendar']);
  });
  it('one that two accounts share is there once', () => expect(named.find((c) => c.name === 'Holidays in India')!.phoneIds).toEqual(['3', '4']));
  it('everything is shown at first but birthdays; his own choice wins', () => {
    expect(named.map((c) => isShown(c, {}))).toEqual([true, true, true, true, false]);
    expect(isShown(named[0], { [named[0].key]: false })).toBe(false);
    expect(isShown(named[4], { [named[4].key]: true })).toBe(true);
  });
  it('keys stay the same whatever the order or the phone’s own numbers', () => {
    const again = nameCalendars([...PHONE].reverse().map((c) => ({ ...c, id: `x${c.id}` })));
    expect(again.map((c) => c.key)).toEqual(named.map((c) => c.key));
  });
  it('two work accounts are told apart', () => expect(nameCalendars([PHONE[2], cal({ id: '7', name: 'me@other.co', owner: 'me@other.co', primary: true })]).map((c) => c.name).sort()).toEqual(['Work', 'Work 2']));
  it('new plans go where he said, else to Personal, never where he can’t write', () => {
    expect(planCalendar(named, named[1].key)?.name).toBe('Work');
    expect(planCalendar(named, null)?.name).toBe('Personal');
    expect(planCalendar(named, named[3].key)?.name).toBe('Personal');
    expect(planCalendar(named.filter((c) => !c.write), null)).toBeNull();
  });
});

describe('events', () => {
  it('leave out his plans’ own events, other calendars, and the same meeting twice', () => {
    const list = toEvents([ev({ id: 'a', calendar: '2' }), ev({ id: 'b' }), ev({ id: 'c', title: 'Mine' }), ev({ id: 'd', calendar: '77', title: 'Elsewhere' }), ev({ id: 'e', title: ' ', calendar: '2' })], named, new Set(['c']));
    expect(list.map((e) => [e.title, e.calendar_name])).toEqual([['Busy', 'Work'], ['Thing', 'Personal']]);
  });
  it('carry only what the laptop needs', () => {
    const [e] = toEvents([ev({ id: 'a', place: ' Office ' })], named, new Set());
    expect(Object.keys(e).sort()).toEqual(['all_day', 'calendar', 'calendar_name', 'colour', 'ends_at', 'event_id', 'id', 'place', 'starts_at', 'title']);
    expect(e.place).toBe('Office');
  });
  it('a repeating event has an id for each time', () => {
    const list = toEvents([ev({ id: 'a' }), ev({ id: 'a', begin: ist('2026-12-24T15:00'), end: ist('2026-12-24T16:00') })], named, new Set());
    expect(new Set(list.map((e) => e.id)).size).toBe(2);
  });
});

const one = (o: Partial<PhoneEvent>): CalEvent => toEvents([ev({ id: 'z', ...o })], named, new Set())[0];
const RULE = 180;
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
  it('past midnight it belongs to the evening before', () => {
    const late = eventPlan(one({ begin: ist('2026-12-24T00:30'), end: ist('2026-12-24T01:30') }), true);
    expect(plansOfDay([late], '2026-12-23', RULE)).toHaveLength(1);
    expect(plansOfDay([late], '2026-12-24', RULE)).toHaveLength(0);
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
