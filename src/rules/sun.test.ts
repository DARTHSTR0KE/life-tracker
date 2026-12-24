import { expect, it } from 'vitest';
import { lightAt, lightChange, sunTimes } from './sun';

const at = (s: string) => Date.parse(`${s}:00+05:30`);
const near = (a: number, h: number, m: number) => expect(Math.abs(a - (h * 60 + m))).toBeLessThanOrEqual(3);
it('Mumbai, by the almanac', () => {
  const [dec, jun, mar] = ['2026-12-24', '2027-06-21', '2027-03-20'].map(sunTimes);
  near(dec.rise, 7, 9); near(dec.set, 18, 7);
  near(jun.rise, 6, 1); near(jun.set, 19, 18);
  near(mar.rise, 6, 43); near(mar.set, 18, 49);
});
it('day between the two, unless he chose', () => {
  expect(['06:50', '07:20', '17:55', '18:20', '00:10'].map((t) => lightAt(at(`2026-12-24T${t}`)))).toEqual(['night', 'day', 'day', 'night', 'night']);
  expect(lightAt(at('2026-12-24T23:00'), 'day')).toBe('day');
  expect(lightAt(at('2026-12-24T12:00'), 'night')).toBe('night');
});
it('says when it changes next, over midnight too', () => {
  for (const t of ['2026-12-24T12:00', '2026-12-24T23:00', '2026-12-31T23:59']) {
    const next = lightChange(at(t));
    expect(next).toBeGreaterThan(at(t));
    expect(lightAt(next)).not.toBe(lightAt(next - 60_000));
  }
});
