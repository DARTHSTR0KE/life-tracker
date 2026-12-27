import { describe, expect, it } from 'vitest';
import { bareTitle, dayChoices, isSpecial, leaveFor, nextRoundDay, readOuting, seesSunset, timeFor, whatOfPlan } from './outing';

const THU = '2026-12-24';
const now = new Date(`${THU}T15:40:00+05:30`);
const read = (t: string) => readOuting(t, now, 'Coony')!;

describe('typed plans', () => {
  it('reads what, when and who, and keeps the name out of the title', () => {
    expect(read('cinema Saturday 9 pm')).toMatchObject({ what: 'cinema', title: 'Cinema', day: '2026-12-26', time: '21:00', who: null });
    expect(read('movie with Coony tomorrow 9 pm')).toMatchObject({ what: 'cinema', title: 'Cinema', who: 'both', with_name: null, day: '2026-12-25' });
    expect(read('Movie night with Coony')).toMatchObject({ what: 'movie_night', title: 'Movie night', who: 'both' });
    expect(read('dinner with Vicky on Sunday')).toMatchObject({ what: 'dinner', title: 'Dinner', who: 'friends', with_name: 'Vicky', day: '2026-12-27' });
    expect(read('date with Coony on Sunday')).toMatchObject({ what: 'day_out', title: 'Day out', who: 'both' });
    expect(read('flight to Goa 5 Feb 14:35 back 8 Feb')).toMatchObject({ what: 'trip', going_by: 'flight', day: '2027-02-05', time: '14:35', endDay: '2027-02-08' });
  });
  it('keeps his own words', () => {
    expect(read('Dune movie at PVR').title).toBe('Dune movie at PVR');
    expect(read('haircut Saturday 11 am')).toMatchObject({ what: 'other', title: 'Haircut', day: '2026-12-26', time: '11:00' });
    expect(bareTitle('Watch a movie with {partner}', 'cinema')).toBe('Cinema');
    expect(bareTitle('', 'other')).toBe('');
  });
  it('a day out with friends is a plan, for both a date day', () => {
    expect(read('day out Sunday')).toMatchObject({ what: 'day_out', title: 'Day out' });
    expect(isSpecial('day_out', 'both')).toBe(true);
    expect(isSpecial('day_out', 'friends')).toBe(false);
    expect(isSpecial('movie_night', 'me')).toBe(true);
    expect(isSpecial('cinema', 'both')).toBe(false);
    expect(whatOfPlan({ title: 'x', kind: 'day_out' })).toBe('day_out');
  });
});

describe('when', () => {
  it('evenings start tonight, days out on the weekend', () => {
    expect(dayChoices('cinema', THU, '15:40')).toEqual([THU, '2026-12-26']);
    expect(dayChoices('movie_night', THU, '20:14')).toEqual([THU, '2026-12-25']);
    expect(dayChoices('wedding', THU, '20:14')).toEqual(['2026-12-26', '2026-12-27']);
  });
  it('late in the evening tonight is over', () => {
    expect(dayChoices('cinema', THU, '23:10')).toEqual(['2026-12-25', '2026-12-26']);
    expect(dayChoices('day_out', '2026-12-27', '18:00')).toEqual(['2027-01-02', '2027-01-03']);
    expect(dayChoices('day_out', '2026-12-27', '09:00')).toEqual(['2026-12-27', '2027-01-02']);
  });
  it('the usual time, or the next half hour', () => {
    expect(timeFor('cinema', THU, THU, '20:14')).toBe('21:00');
    expect(timeFor('dinner', THU, THU, '20:40')).toBe('21:00');
    expect(timeFor('dinner', THU, THU, '23:50')).toBe('23:30');
    expect(timeFor('dinner', '2026-12-26', THU, '23:50')).toBe('20:30');
    expect(timeFor('comic_con', THU, THU, '09:00')).toBeNull();
  });
  it('leaves the way and ten minutes before', () => {
    expect(leaveFor('11:00', 30)).toBe('10:20');
    expect(leaveFor('00:20', 30)).toBe('23:40');
  });
});

describe('days together', () => {
  it('the next round one', () => {
    expect(nextRoundDay('2026-05-17', THU)).toEqual({ n: 250, date: '2027-01-22', inDays: 29 });
    expect(nextRoundDay('2026-05-17', '2027-01-22')).toMatchObject({ n: 250, inDays: 0 });
    expect(nextRoundDay('2026-05-17', '2027-01-23').n).toBe(300);
    expect(nextRoundDay('2026-05-17', '2026-05-17').n).toBe(50);
    expect(nextRoundDay('2020-01-01', '2026-01-01').n).toBe(2250);
  });
});

it('the sunset is only said where it can be seen', () => {
  expect(seesSunset('The beach', '16:00', '18:06')).toBe(true);
  expect(seesSunset('Lunch by the water', '13:00', '18:06')).toBe(false);
  expect(seesSunset('The beach', '11:00', '18:06')).toBe(false);
});
