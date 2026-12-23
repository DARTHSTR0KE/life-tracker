import { MY_DAY } from './myDay';
import { describe, expect, it } from 'vitest';
import { dateMoments, sceneMoments, startOf, type WidgetDay } from './widgetMoments';

const ist = (s: string) => Date.parse(`${s}:00+05:30`);
const base = { id: 'x', kind: 'date_day', group: null, date: null, month: null, day: null, since_year: null, repeat_yearly: false, title: 'Date day with {partner}', reminders: null, started_at: null } as const;
const mk = (over: Partial<WidgetDay>): WidgetDay => ({ ...base, ...over }) as WidgetDay;
const at = <T extends { from: number }>(list: T[], when: string) => list.filter((m) => m.from <= ist(when)).at(-1)!;

describe('the Date day widget', () => {
  const now = ist('2026-12-18T11:00');
  const run = (specialDays: WidgetDay[], t = now) => dateMoments({ now: t, specialDays, partner: 'Coony' });

  it('counts down by itself, midnight after midnight', () => {
    const list = run([mk({ date: '2026-12-23', time: '17:00' })]);
    expect(at(list, '2026-12-18T11:00')).toMatchObject({ art: 'date', title: 'Date day\nin 5 days', line: 'Wednesday, 17:00', route: 'us/days/x/plan' });
    expect(at(list, '2026-12-18T23:59').title).toBe('Date day\nin 5 days');
    expect(at(list, '2026-12-19T00:00').title).toBe('Date day\nin 4 days');
    expect(at(list, '2026-12-22T09:00').title).toBe('Date day\ntomorrow');
    expect(at(list, '2026-12-23T09:00')).toMatchObject({ title: 'Date day\ntoday', line: '17:00' });
    // The day after: nothing old, back to the days together.
    expect(at(list, '2026-12-24T00:00')).toMatchObject({ art: 'street', title: '{days}', line: 'together', ask: true });
  });

  it('far away has its date; a movie night counts down too', () => {
    expect(run([mk({ date: '2027-01-17', time: '17:00' })])[0].line).toBe('Sun 17 Jan, 17:00');
    expect(run([mk({ kind: 'movie_night', date: '2026-12-19', time: '21:00' })])[0]).toMatchObject({ title: 'Movie night\ntomorrow', line: 'Saturday, 21:00' });
  });

  it('nothing booked: the days together, and it may ask', () => {
    expect(run([])).toEqual([{ from: now, art: 'street', title: '{days}', line: 'together', route: 'us', ask: true }]);
  });

  it('a date day going on ends at the end of its day', () => {
    const list = run([mk({ date: '2026-12-18', started_at: new Date(ist('2026-12-18T10:00')).toISOString() })]);
    expect(list[0]).toMatchObject({ art: 'date', title: 'Date day', line: 'Enjoy it', route: 'live/x' });
    expect(at(list, '2026-12-19T00:00').art).toBe('street');
  });

  it('movie night together and apart, over after six hours', () => {
    const film = mk({ kind: 'movie_night', date: '2026-12-18', started_at: new Date(now).toISOString() });
    expect(run([film])[0]).toMatchObject({ art: 'movie', title: 'Movie night', line: 'Phone away' });
    expect(run([{ ...film, apart: true }])[0]).toMatchObject({ art: 'apart', line: 'Enjoy the film' });
    expect(at(run([film]), '2026-12-18T16:59').art).toBe('movie');
    expect(at(run([film]), '2026-12-18T17:00').art).not.toBe('movie');
  });

  it('an anniversary shows on its own day only', () => {
    const list = run([mk({ kind: 'anniversary', month: 12, day: 20, since_year: 2025, repeat_yearly: true, title: 'Anniversary: made it official' })]);
    expect(list[0].art).toBe('street');
    expect(at(list, '2026-12-20T10:00')).toMatchObject({ art: 'date', title: '1 year since we made it official', line: 'today' });
    expect(at(list, '2026-12-21T10:00').art).toBe('street');
  });

  it('the day turns at midnight, and a date day that is on stays until he sleeps', () => {
    const list = dateMoments({ now, rolloverMin: 0, specialDays: [mk({ date: '2026-12-19' })], partner: 'C' });
    expect(at(list, '2026-12-18T23:59').title).toBe('Date day\ntomorrow');
    expect(at(list, '2026-12-19T00:00').title).toBe('Date day\ntoday');
    const on = dateMoments({ now: ist('2026-12-18T18:00'), rolloverMin: 0, myDay: MY_DAY, specialDays: [mk({ date: '2026-12-18', started_at: new Date(ist('2026-12-18T17:00')).toISOString() })], partner: 'C' });
    expect(at(on, '2026-12-19T01:59')).toEqual(at(on, '2026-12-18T18:00'));
    expect(at(on, '2026-12-19T02:00')).not.toEqual(at(on, '2026-12-18T18:00'));
    expect(startOf('2026-12-19', 180)).toBe(ist('2026-12-19T03:00'));
  });
});

describe('what Ro does on the Today widget', () => {
  const now = ist('2026-12-18T11:00');
  const run = (over = {}) => sceneMoments({ now, specialDays: [], goodnightDay: null, quiet: { start: '22:30', end: '07:30' }, focusEndsAt: null, gameRunning: false, lastPagesAt: null, ...over });

  it('walks by day and sleeps in the quiet hours, for weeks ahead', () => {
    const list = run();
    expect(list[0]).toEqual({ from: now, art: 'street' });
    expect(at(list, '2026-12-18T22:30').art).toBe('sleep');
    expect(at(list, '2026-12-19T07:29').art).toBe('sleep');
    expect(at(list, '2026-12-19T07:30').art).toBe('street');
    expect(at(list, '2027-01-10T23:00').art).toBe('sleep');
  });

  it('works until the timer ends, and reads for a while after pages', () => {
    const list = run({ focusEndsAt: ist('2026-12-18T11:25'), lastPagesAt: new Date(ist('2026-12-18T11:00')).toISOString() });
    expect(at(list, '2026-12-18T11:24').art).toBe('work');
    expect(at(list, '2026-12-18T11:25').art).toBe('read');
    expect(at(list, '2026-12-18T11:30').art).toBe('street');
  });

  it('a film has its own words instead of a task', () => {
    const film = mk({ kind: 'movie_night', date: '2026-12-18', started_at: new Date(now).toISOString() });
    expect(run({ specialDays: [film] })[0]).toEqual({ from: now, art: 'movie', live: { title: 'Movie night', line: 'Phone away', route: 'live/x' } });
  });
});
