import { describe, expect, it } from 'vitest';
import { MADE_UP_DAYS as rows } from './days.fixture';
import {
  clearedTo,
  daysTogether,
  flagsFor,
  jobsDueOn,
  movieNightPause,
  nextCoupleDay,
  sortPlan,
  titleOn,
  upcoming, onceEach,
  type SpecialDayData,
} from './specialDays';

describe('a year of them', () => {
  it('lists in date order from today, yearly ones repeating', () => {
    const list = upcoming(rows, '2026-12-22', 'Meera');
    expect(list).toHaveLength(rows.length);
    expect(list[0]).toMatchObject({ date: '2027-01-14', title: "Asha's birthday", inDays: 23 });
    // The 4th has passed this year, so next year.
    expect(list.at(-1)).toMatchObject({ date: '2027-12-04', title: "Tara's birthday" });
    const dates = list.map((u) => u.date);
    expect([...dates].sort()).toEqual(dates);
  });

  it('fills the partner’s name and counts anniversary years', () => {
    const list = upcoming(rows, '2026-12-22', 'Meera');
    expect(list.find((u) => u.day.id === 'partner_birthday')?.title).toBe("Meera's birthday");
    expect(list.find((u) => u.day.id === 'official')?.title).toBe('1 year since we made it official');
    expect(list.find((u) => u.day.id === 'met')?.title).toBe('2 years since we first met');
    // Before the first full year there is nothing to count.
    expect(titleOn(rows.find((r) => r.id === 'official')!, '2026-03-05', 'C')).toBe('Anniversary: made it official');
  });
});

describe('days together', () => {
  it('counts from the day it was official', () => {
    expect(daysTogether(rows, '2026-12-27')).toBe(297);
    expect(daysTogether(rows, '2026-12-26')).toBe(296);
    expect(daysTogether(rows.filter((r) => r.id !== 'official'), '2026-12-27')).toBeNull();
  });
});

describe('today’s flags', () => {
  const date: SpecialDayData = { id: 'd', kind: 'date_day', date: '2026-12-27', title: 'Date day' };
  const movie: SpecialDayData = { id: 'm', kind: 'movie_night', date: '2026-12-29', time: '21:00', title: 'Movie night' };
  it('date days, movie nights and birthdays', () => {
    expect(flagsFor([...rows, date], '2026-12-27')).toEqual({ dateDay: true, movieNight: false, partnerBirthday: false, friendBirthday: false });
    expect(flagsFor([...rows, movie], '2026-12-29').movieNight).toBe(true);
    expect(flagsFor(rows, '2027-08-21').partnerBirthday).toBe(true);
    expect(flagsFor(rows, '2027-10-02')).toMatchObject({ partnerBirthday: false, friendBirthday: true });
    expect(flagsFor([{ ...date, deleted_at: 'x' }], '2026-12-27').dateDay).toBe(false);
  });

  it('finds the next date day', () => {
    expect(nextCoupleDay([...rows, date, movie], '2026-12-22', 'date_day')?.date).toBe('2026-12-27');
    expect(nextCoupleDay([...rows, date], '2026-12-28', 'date_day')).toBeNull();
  });

  it('a started movie night pauses reminders for 3 hours on every device', () => {
    const started = { ...movie, started_at: '2026-12-29T15:30:00.000Z' };
    const t = Date.parse('2026-12-29T16:00:00Z');
    expect(movieNightPause([started], t)).toBe(Date.parse('2026-12-29T18:30:00Z'));
    expect(movieNightPause([started], Date.parse('2026-12-29T19:00:00Z'))).toBeNull();
    expect(movieNightPause([movie], t)).toBeNull();
  });
});

describe('clearing a date day', () => {
  it('moves the open jobs due that day to the next day', () => {
    const tasks = [
      { id: 'a', due_date: '2026-12-27', status: 'open' },
      { id: 'b', due_date: '2026-12-27', status: 'done' },
      { id: 'c', due_date: '2026-12-28', status: 'open' },
      { id: 'd', due_date: '2026-12-27', status: 'open', deleted_at: 'x' },
    ];
    expect(jobsDueOn(tasks, '2026-12-27').map((t) => t.id)).toEqual(['a']);
    expect(clearedTo('2026-12-27')).toBe('2026-12-28');
  });
});

describe('the plan', () => {
  const plan = [
    { time: '14:30', title: 'Movie' },
    { time: null, title: 'Gift' },
    { time: '11:00', title: 'Brunch' },
    { time: '20:00', title: 'Dinner' },
  ];
  it('sorts by time with untimed stops last', () => {
    expect(sortPlan(plan).map((s) => s.title)).toEqual(['Brunch', 'Movie', 'Dinner', 'Gift']);
  });
});


it('two days that count the same years on the same date are one, with his own words', () => {
  const d = (id: string, title: string, updated_at: string, date = '2026-05-17') => ({ id, kind: 'anniversary' as const, title, date, repeat_yearly: true, since_year: 2026, updated_at });
  const list = upcoming([d('a', 'Made it official', '2020-01-01'), d('b', 'The day we met by the sea', '2026-08-01'), d('c', 'First trip', '2026-08-01', '2026-06-01')] as never, '2026-12-22', 'Meera');
  expect(onceEach(list).map((u) => (u.day as unknown as { id: string }).id)).toEqual(['b', 'c']);
});
