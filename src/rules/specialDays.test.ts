import { describe, expect, it } from 'vitest';
import seed from '../../seed/special-days.json';
import {
  clearedTo,
  clock12,
  reminderSummary,
  currentStop,
  daysTogether,
  flagsFor,
  jobsDueOn,
  movieNightPause,
  nextCoupleDay,
  seedRows,
  sortPlan,
  titleOn,
  upcoming,
  type SpecialDayData,
} from './specialDays';

const rows: SpecialDayData[] = seedRows(seed as Parameters<typeof seedRows>[0]).map((r) => ({ ...r, id: r.seedKey }));

describe('the seed', () => {
  it('has Rohit’s 20 days with their reminders', () => {
    expect(rows).toHaveLength(20);
    const partner = rows.find((r) => r.id === 'partner_birthday')!;
    expect(partner).toMatchObject({ kind: 'birthday', group: 'partner', month: 9, day: 30, repeat_yearly: true });
    expect(partner.reminders).toEqual([
      { daysBefore: 7, time: '09:00' },
      { daysBefore: 1, time: '23:30' },
      { daysBefore: 0, time: '08:00', note: undefined },
    ]);
    const friend = rows.find((r) => r.id === 'bday_pritika')!;
    expect(friend.group).toBe('friend');
    expect(friend.reminders?.map((r) => `${r.daysBefore} ${r.time}`)).toEqual(['1 23:30', '0 09:00']);
    expect(rows.find((r) => r.id === 'partner_mum')!.reminders?.map((r) => r.daysBefore)).toEqual([3, 1]);
  });

  it('lists in date order from today, yearly ones repeating', () => {
    const list = upcoming(rows, '2026-12-22', 'Coony');
    expect(list).toHaveLength(20);
    expect(list[0]).toMatchObject({ date: '2027-01-10', title: "Pritika's birthday", inDays: 19 });
    expect(list.at(-1)).toMatchObject({ date: '2027-12-06', title: "Sattu's birthday" });
    const dates = list.map((u) => u.date);
    expect([...dates].sort()).toEqual(dates);
    // Sudapi (1 Dec) has passed this year, so next year.
    expect(list.find((u) => u.title === "Sudapi's birthday")?.date).toBe('2027-12-01');
  });

  it('fills the partner’s name and counts anniversary years', () => {
    const list = upcoming(rows, '2026-12-22', 'Meera');
    expect(list.find((u) => u.day.id === 'partner_birthday')?.title).toBe("Meera's birthday");
    expect(list.find((u) => u.day.id === 'official')?.title).toBe('1 year since we made it official');
    expect(list.find((u) => u.day.id === 'met')?.title).toBe('2 years since we first met');
    // Before the first full year there is nothing to count.
    expect(titleOn(rows.find((r) => r.id === 'official')!, '2026-05-17', 'C')).toBe('Anniversary: made it official');
  });
});

describe('days together', () => {
  it('counts from 17 May 2026', () => {
    expect(daysTogether(rows, '2026-12-27')).toBe(224);
    expect(daysTogether(rows, '2026-12-26')).toBe(223);
    expect(daysTogether(rows.filter((r) => r.id !== 'official'), '2026-12-27')).toBeNull();
  });
});

describe('today’s flags', () => {
  const date: SpecialDayData = { id: 'd', kind: 'date_day', date: '2026-12-27', title: 'Date day' };
  const movie: SpecialDayData = { id: 'm', kind: 'movie_night', date: '2026-12-29', time: '21:00', title: 'Movie night' };
  it('date days, movie nights and birthdays', () => {
    expect(flagsFor([...rows, date], '2026-12-27')).toEqual({ dateDay: true, movieNight: false, partnerBirthday: false, friendBirthday: false });
    expect(flagsFor([...rows, movie], '2026-12-29').movieNight).toBe(true);
    expect(flagsFor(rows, '2027-09-30').partnerBirthday).toBe(true);
    expect(flagsFor(rows, '2027-09-19')).toMatchObject({ partnerBirthday: false, friendBirthday: true });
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
  it('highlights the stop under way', () => {
    const sorted = sortPlan(plan);
    expect(currentStop(sorted, '09:00')).toBe(0);
    expect(currentStop(sorted, '15:00')).toBe(1);
    expect(currentStop(sorted, '22:00')).toBe(2);
    expect(currentStop([], '10:00')).toBe(-1);
  });
});

describe('words', () => {
  it('reads reminders like the mockup', () => {
    expect(clock12('18:00')).toBe('6 pm');
    expect(clock12('23:30')).toBe('11:30 pm');
    expect(clock12('00:15')).toBe('12:15 am');
    expect(clock12('12:00')).toBe('12 pm');
    const friend = rows.find((r) => r.id === 'bday_pritika')!.reminders!;
    expect(reminderSummary(friend)).toBe('Evening before 11:30 pm, on the day 9 am');
    const partner = rows.find((r) => r.id === 'partner_birthday')!.reminders!;
    expect(reminderSummary(partner)).toBe('A week before, evening before 11:30 pm, on the day 8 am');
    expect(reminderSummary(rows.find((r) => r.id === 'partner_dad')!.reminders!)).toBe('3 days before, evening before 11:30 pm');
    expect(reminderSummary([{ daysBefore: 1, time: '18:00' }])).toBe('Day before 6 pm');
    expect(reminderSummary([])).toBe('No reminders');
  });
});
