import { expect, it } from 'vitest';
import { dayFor, isWhole, momentAt, ownStart, readTime } from './typedTime';

it('reads what a person types, and nothing else', () => {
  expect(['9', '930', '9:30', '21.15', '0', '2359', ' 7:05 ', '09', '1105'].map(readTime)).toEqual(['09:00', '09:30', '09:30', '21:15', '00:00', '23:59', '07:05', '09:00', '11:05']);
  expect(['', 'nine', '24', '960', '9:3', '12345', '9:60', '-5', '9:30 pm'].map(readTime)).toEqual(Array(9).fill(null));
});
it('a whole time counts at once; "9" and "930" may still go on', () => {
  expect(['9:30', '21.15', '1130'].every(isWhole)).toBe(true);
  expect(['9', '93', '930', '9:3'].some(isWhole)).toBe(false);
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
