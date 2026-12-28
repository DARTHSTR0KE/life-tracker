import { describe, expect, it } from 'vitest';
import { parseQuickAdd, quickAddBox } from './quickAdd';

// Tuesday 22 December 2026, 15:00 in India.
const now = Date.parse('2026-12-22T15:00:00+05:30');
const p = (s: string) => {
  const q = parseQuickAdd(s, now);
  return [q.title, q.day, q.time, q.minutes];
};

describe('quick add', () => {
  it.each([
    ['gym at 7 tomorrow', 'Gym', '2026-12-23', '07:00', null],
    ['call mum friday 18:00', 'Call mum', '2026-12-25', '18:00', null],
    ['Call the bank ~15 min', 'Call the bank', null, null, 15],
    ['Gym at 7 tomorrow ~45 min', 'Gym', '2026-12-23', '07:00', 45],
    ['call dentist at 7', 'Call dentist', '2026-12-22', '19:00', null],
    ['call dentist at 5', 'Call dentist', '2026-12-22', '17:00', null],
    ['stand-up at 9:30am', 'Stand-up', '2026-12-23', '09:30', null],
    ['write report 2 hours', 'Write report', null, null, 120],
    ['edit video 1h 30m today', 'Edit video', '2026-12-22', null, 90],
    ['pay rent 1 jan', 'Pay rent', '2027-01-01', null, null],
    ['pay rent on 28th december', 'Pay rent', '2026-12-28', null, null],
    ['renew passport 5/1', 'Renew passport', '2027-01-05', null, null],
    ['call tuesday', 'Call', '2026-12-29', null, null],
    ['call next friday', 'Call', '2027-01-01', null, null],
    ['movie tickets tonight 9pm', 'Movie tickets', '2026-12-22', '21:00', null],
    ['lunch at noon day after tomorrow', 'Lunch', '2026-12-24', '12:00', null],
    ['buy 2 shirts', 'Buy 2 shirts', null, null, null],
    ['read chapter 7', 'Read chapter 7', null, null, null],
    ['sat with the team', 'Sat with the team', null, null, null],
    ['clean the car sat', 'Clean the car', '2026-12-26', null, null],
    ['call Asha 15', 'Call Asha', null, null, 15],
    ['call Asha for 30', 'Call Asha', null, null, 30],
    ['call Asha for 30 min', 'Call Asha', null, null, 30],
    ['call Asha tomorrow 45', 'Call Asha', '2026-12-23', null, 45],
    ['gym at 7 pm 45', 'Gym 45', '2026-12-22', '19:00', null],
    ['write it 2 hours 15', 'Write it 15', null, null, 120],
    ['read chapter 10', 'Read chapter 10', null, null, null],
    ['play part 6', 'Play part 6', null, null, null],
    ['watch 24 and 5 others', 'Watch 24 and 5 others', null, null, null],
    ['tomorrow', 'tomorrow', null, null, null],
    ['call at 25', 'Call at 25', null, null, null],
    ['pay 31/2', 'Pay 31/2', null, null, null],
  ])('%s', (text, title, day, time, minutes) => expect(p(text)).toEqual([title, day, time, minutes]));

  it('“by” a day is the day it has to be done by', () => {
    const q = (s: string) => parseQuickAdd(s, now);
    expect(q('send the form by friday')).toMatchObject({ title: 'Send the form', day: '2026-12-25', by: true });
    expect(q('send the form friday').by).toBeUndefined();
    // With a time it is something you go to.
    expect(q('send the form by friday 18:00')).toMatchObject({ day: '2026-12-25', time: '18:00' });
    expect(q('send the form by friday 18:00').by).toBeUndefined();
    expect(q('call mum friday by 6 pm').by).toBeUndefined();
  });

  it('offers a box, from the text and the tab', () => {
    const box = (s: string, tab?: 'today' | 'week' | 'someday') => quickAddBox(parseQuickAdd(s, now), '2026-12-22', tab);
    expect(box('call the bank ~15 min')).toBe(3);
    expect(box('write the script')).toBe(3);
    expect(box('gym at 7 tomorrow')).toBe(2);
    expect(box('sort the photos', 'week')).toBe(2);
    expect(box('learn the drums', 'someday')).toBe(4);
    expect(box('call mum today', 'someday')).toBe(3);
  });
});
