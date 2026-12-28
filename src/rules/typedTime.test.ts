import { expect, it } from 'vitest';
import { dayFor, isWhole, momentAt, ownStart, readTime } from './typedTime';

// 11:20 in the morning; he sleeps at 2 and is up at 9.
const up = { now: 680, to: 1560, wake: 540 };
it('reads what a person types, and nothing else', () => {
  const r = (t: string) => readTime(t, up);
  expect(['330', '3:30', '3.30pm', '3p', '15:30', '21.15', '1230', '11:30'].map(r)).toEqual(['15:30', '15:30', '15:30', '15:00', '15:30', '21:15', '12:30', '11:30']);
  expect(['', 'nine', '24', '960', '9:3', '12345', '9:60', '-5', '13 pm'].map(r)).toEqual(Array(9).fill(null));
});
it('what has passed is the next time he is up', () => {
  expect(['9', '10:30 am', '1am'].map((t) => readTime(t, up))).toEqual(['21:00', '10:30', '01:00']);
  expect(readTime('8 am', up)).toBe('08:00');
});
it('with am or pm it counts at once; the rest may still go on', () => {
  expect(['9:30 pm', '3p.m.', '1130am'].every(isWhole)).toBe(true);
  expect(['9', '930', '9:30', '3p'].some(isWhole)).toBe(false);
});
it('his own time starts at the next quarter that is half an hour away', () => {
  const at = (min: number) => ownStart('2026-12-22', min);
  expect(at(16 * 60 + 12)).toEqual({ day: '2026-12-22', time: '16:45' });
  expect(at(16 * 60 + 15)).toEqual({ day: '2026-12-22', time: '16:45' });
  expect(at(16 * 60 + 16)).toEqual({ day: '2026-12-22', time: '17:00' });
  expect(at(23 * 60 + 14)).toEqual({ day: '2026-12-22', time: '23:45' });
  expect(at(23 * 60 + 40)).toEqual({ day: '2026-12-23', time: '00:15' });
});
it('what has passed today is tomorrow', () => {
  expect(['10:40', '10:41', '10:45'].map((t) => dayFor(t, '2026-12-31', 641))).toEqual(['2027-01-01', '2026-12-31', '2026-12-31']);
});
it('is a moment in his time zone', () => expect(momentAt('2026-12-22', '16:45').toISOString()).toBe('2026-12-22T11:15:00.000Z'));
