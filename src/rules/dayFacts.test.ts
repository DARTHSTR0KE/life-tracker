import { describe, expect, it } from 'vitest';
import { longerPlank, nightOf, sleepStart } from './dayFacts';

const ms = (s: string) => Date.parse(`${s}:00+05:30`);
const span = (a: string, b: string) => ({ start: ms(a), end: ms(b) });
const my = { wake: '09:00', sleep: '02:00' };

it('01:20 on 5 January belongs to the 4th, however late; 23:59 on 31 December to the 31st', () => {
  expect(nightOf(ms('2027-01-05T01:20'), my)).toBe('2027-01-04');
  expect(nightOf(ms('2027-01-05T03:40'), my)).toBe('2027-01-04');
  expect(nightOf(ms('2027-01-04T23:10'), my)).toBe('2027-01-04');
  expect(nightOf(ms('2026-12-31T23:59'), my)).toBe('2026-12-31');
  expect(nightOf(ms('2027-01-01T00:01'), my)).toBe('2026-12-31');
});
it('the longest plank of the day', () => {
  expect([longerPlank(null, 60), longerPlank('90', 60), longerPlank('60', 95.4)]).toEqual(['60', '90', '95']);
});
describe('when the night began, from the watch', () => {
  const at = (l: ReturnType<typeof span>[]) => sleepStart(l, '2027-01-04', my);
  it('the start of the night, not a nap and not the next one', () => {
    expect(at([span('2027-01-04T15:00', '2027-01-04T19:00'), span('2027-01-05T01:35', '2027-01-05T08:50'), span('2027-01-06T01:00', '2027-01-06T08:00')])).toBe(ms('2027-01-05T01:35'));
  });
  it('up for a while in between is the same night', () => {
    expect(at([span('2027-01-05T03:30', '2027-01-05T09:00'), span('2027-01-05T01:00', '2027-01-05T02:40')])).toBe(ms('2027-01-05T01:00'));
  });
  it('a doze on the sofa and much later the night: the night', () => {
    expect(at([span('2027-01-04T21:00', '2027-01-04T21:40'), span('2027-01-05T02:10', '2027-01-05T08:00')])).toBe(ms('2027-01-05T02:10'));
  });
  it('nothing recorded, or too short to be a night', () => {
    expect(at([])).toBeNull();
    expect(at([span('2027-01-05T01:00', '2027-01-05T02:00')])).toBeNull();
  });
});
