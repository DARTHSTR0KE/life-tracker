import { lunches } from './lunch';
import { describe, expect, it } from 'vitest';
import type { EventPlan } from './calendar';
import { MY_DAY } from './myDay';
import type { TimedPlan } from './planTime';
import { nextPlanMoments, sceneMoments, startOf, type SceneAhead, type WidgetDay } from './widgetMoments';

const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const base = { id: 'x', kind: 'date_day', group: null, date: null, month: null, day: null, since_year: null, repeat_yearly: false, title: 'Date day with {partner}', reminders: null, started_at: null } as const;
const mk = (over: Partial<WidgetDay>): WidgetDay => ({ ...base, ...over }) as WidgetDay;
const plan = (o: Partial<TimedPlan & { who: 'me' | 'both' | 'friends'; left_at: string | null }>): TimedPlan => ({ id: 'goa', title: 'Goa', start_date: '2027-02-05', end_date: '2027-02-08', time: '14:35', place: null, kind: 'trip', going_by: 'flight', leave_at: '11:30', who: 'both', deleted_at: null, ...o }) as TimedPlan;
const film = plan({ id: 'film', title: 'Avatar', kind: 'movie', going_by: null, end_date: null, time: '21:30', leave_at: null, who: 'friends' });
const at = <T extends { from: number }>(list: T[], when: string): T => list.filter((m) => m.from <= ist(when)).at(-1)!;

describe('the next plan on its widget', () => {
  const now = ist('2026-12-18T11:00'); // a Friday
  const run = (specialDays: WidgetDay[], plans: TimedPlan[] = [], t = now) => nextPlanMoments({ now: t, rolloverMin: 0, myDay: MY_DAY, specialDays, plans, partner: 'Coony' });

  it('says the day, then tomorrow, then today with its time', () => {
    const list = run([mk({ date: '2026-12-23', time: '17:00' })]);
    expect(at(list, '2026-12-18T11:00')).toEqual({ from: now, art: 'date-day', title: 'Day out', line: 'Wednesday', route: 'us/plan/x' });
    expect(at(list, '2026-12-22T00:00').line).toBe('Tomorrow');
    expect(at(list, '2026-12-23T00:00').line).toBe('Today, 5:00 pm');
    // The day after: nothing old, back to the days together.
    expect(at(list, '2026-12-24T01:00')).toMatchObject({ title: '{days}', line: 'Together', route: 'us' });
    expect(run([mk({ date: '2027-01-17' })])[0]).toMatchObject({ line: 'Sun 17 Jan', art: 'date-night' });
  });
  it('a movie night, and one apart', () => {
    expect(run([mk({ kind: 'movie_night', date: '2026-12-19', time: '21:00', title: 'Movie night with {partner}' })])[0]).toMatchObject({ art: 'movie-night', line: 'Tomorrow' });
    expect(run([mk({ kind: 'movie_night', date: '2026-12-19', apart: true })])[0].art).toBe('apart-night');
  });
  it('never a name in a title', () => {
    for (const m of [...run([mk({ date: '2026-12-23' })]), ...run([mk({ kind: 'movie_night', date: '2026-12-19', title: 'Movie night with {partner}' })])]) expect(m.title).not.toContain('Coony');
  });
  it('a date day that is on stays until he sleeps', () => {
    const list = run([mk({ date: '2026-12-18', started_at: new Date(ist('2026-12-18T10:00')).toISOString() })]);
    expect(list[0]).toMatchObject({ title: 'Day out', line: 'Now', route: 'us/live/x' });
    expect(at(list, '2026-12-19T01:59').line).toBe('Now');
    expect(at(list, '2026-12-19T02:00').title).toBe('{days}');
  });
  it('an anniversary shows on its own day only', () => {
    const list = run([mk({ kind: 'anniversary', month: 12, day: 20, since_year: 2025, repeat_yearly: true, title: 'Anniversary: made it official' })]);
    expect(list[0].title).toBe('{days}');
    expect(at(list, '2026-12-20T10:00')).toMatchObject({ title: '1 year since we made it official', line: 'Today' });
    expect(at(list, '2026-12-21T10:00').title).toBe('{days}');
  });
  it('plans take their turn with the special days', () => {
    const t = ist('2027-02-03T12:00');
    const l = run([], [plan({}), film], t);
    expect(l[0]).toMatchObject({ art: 'flight_2-day', title: 'Goa', line: 'Friday', route: 'us/plan/goa' });
    expect(at(l, '2027-02-05T10:00').line).toBe('Today, 2:35 pm');
    expect(at(l, '2027-02-06T10:00').line).toBe('Until Monday');
    const both = run([mk({ date: '2027-02-04' })], [film], t);
    expect(at(both, '2027-02-04T12:00').title).toBe('Day out');
    expect(at(both, '2027-02-05T12:00')).toMatchObject({ title: 'Avatar', art: 'cinema_1-night', line: 'Today, 9:30 pm' });
  });
});

describe('what Ro does on the Now widget', () => {
  const now = ist('2026-12-18T11:00');
  const input: SceneAhead = { now, rolloverMin: 0, specialDays: [], plans: [], partner: 'Coony', goodnightDay: null, quiet: { start: '02:00', end: '09:00' }, myDay: MY_DAY, focus: null, gameRunning: false, lastPagesAt: null, lunch: lunches('13:00'), stepsMissing: false, lastFun: 'read' };
  const run = (o: Partial<SceneAhead> = {}) => sceneMoments({ ...input, ...o });

  it('a whole day by itself, for weeks ahead', () => {
    const l = run();
    const see = (hm: string, day = '2026-12-21') => at(l, `${day}T${hm}`).art;
    expect(l[0]).toEqual({ from: now, art: 'work-day' });
    expect([see('04:00'), see('09:30'), see('11:30'), see('13:10'), see('13:50'), see('18:30'), see('20:30'), see('23:30'), see('02:30', '2026-12-22')]).toEqual(['sleep-night', 'coffee-day', 'work-day', 'eat-day', 'work-day', 'work-night', 'steps-night', 'home-night', 'sleep-night'].map((want, i) => (i === 6 || i === 7 ? see(['20:30', '23:30'][i - 6]) : want)));
    expect(at(l, '2026-12-21T13:10').live).toEqual({ title: 'Lunch', line: 'Now, until 1:45 pm', route: 'today' });
    expect(see('04:00', '2027-01-10')).toBe('sleep-night');
    expect(startOf('2026-12-19', 180)).toBe(ist('2026-12-19T03:00'));
  });
  it('day or night as he set it', () => {
    expect(run({ light: 'night' }).every((m) => m.art.endsWith('-night'))).toBe(true);
  });
  it('the clock first, then what is on', () => {
    const l = run({ focus: { title: 'Annual report', ends: ist('2026-12-18T11:25') }, lastPagesAt: new Date(now).toISOString() });
    expect(at(l, '2026-12-18T11:24')).toEqual({ from: now, art: 'work-day' });
    expect(at(l, '2026-12-18T11:25').art).toBe('read-day');
    expect(at(l, '2026-12-18T11:30').art).toBe('work-day');
    expect(run({ focus: { title: 'Call the plumber', ends: ist('2026-12-18T11:25') } })[0].art).toBe('call-day');
  });
  it('a call from the calendar counts down, says no title when they are hidden, and can go again', () => {
    const cal = { event_id: '7', starts_at: '2026-12-18T14:00:00+05:30' };
    const call = { ...plan({ id: 'c', title: 'Client call', kind: 'other', going_by: null, leave_at: null, start_date: '2026-12-18', end_date: null, time: '14:00' }), end_time: '14:45', event: true, cal } as unknown as EventPlan;
    const m = at(run({ plans: [call] }), '2026-12-18T14:10');
    expect(m).toMatchObject({ art: 'call-day', live: { title: 'Client call', line: 'Now', until: ist('2026-12-18T14:45') }, event: `7@${ist('2026-12-18T14:00')}` });
    expect(at(run({ plans: [call], hideTitles: true }), '2026-12-18T14:10').live!.title).toBe('In your calendar');
  });
  it('before he leaves, on the way, and on a trip', () => {
    const l = run({ now: ist('2027-02-03T12:00'), plans: [plan({})] });
    expect(at(l, '2027-02-04T19:00').art).toBe('pack-night');
    expect(at(l, '2027-02-05T10:00').live).toEqual({ title: 'Goa', line: 'Today, 2:35 pm', route: 'us/plan/goa' });
    expect(at(l, '2027-02-05T10:45').live!.line).toBe('Leave at 11:30 am');
    expect(at(l, '2027-02-05T12:00')).toMatchObject({ art: 'flight_2-day', live: { line: 'At 2:35 pm' } });
    expect(at(l, '2027-02-06T12:00')).toMatchObject({ art: 'date-day', live: { title: 'In Goa', line: 'Until Monday' } });
    expect(at(l, '2027-02-08T12:00').live!.line).toBe('Home today');
    expect(at(l, '2027-02-09T12:00')).toEqual({ from: expect.any(Number), art: 'work-day' });
  });
  it('a film and a movie night have their own words', () => {
    expect(at(run({ now: ist('2027-02-05T12:00'), plans: [film] }), '2027-02-05T22:00')).toMatchObject({ art: 'cinema_1-night', live: { title: 'Avatar', route: 'us/plan/film' } });
    const night = mk({ kind: 'movie_night', date: '2026-12-18', title: 'Movie night with {partner}', started_at: new Date(now).toISOString() });
    const l = run({ specialDays: [night] });
    expect(l[0]).toMatchObject({ art: 'movie-day', live: { title: 'Movie night', line: 'Now', route: 'us/live/x' } });
    // Left running, it is over after six hours.
    expect(at(l, '2026-12-18T17:00').art).not.toContain('movie');
  });
  it('nothing chosen yet, and all of it done: only today', () => {
    const l = run({ unplanned: true });
    expect(l[0]).toEqual({ from: now, art: 'plan-day', live: { title: 'Plan your day', line: '2 minutes', route: 'plan' } });
    expect(at(l, '2026-12-21T11:00').live).toBeUndefined();
    expect(run({ allDone: true })[0].art).toBe('rest-day');
    expect(at(run({ allDone: true }), '2026-12-21T11:00').art).toBe('work-day');
  });
});
