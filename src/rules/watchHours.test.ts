import { describe, expect, it } from 'vitest';
import { addDays, daysBetween } from './day';
import { sunTimes } from './sun';
import { BRIGHT, isNight, parked, roadAngle, roadHour, sunsetOn, watchScene } from './watchHours';

describe('the road round the watch', () => {
  it('runs from 09:00 at the lower left to 02:00 at the lower right', () => {
    expect(roadAngle(9)).toBe(210);
    expect(roadAngle(26)).toBe(510);
    // The middle of his day is at the top.
    expect(roadAngle(17.5)).toBe(360);
    expect(roadAngle(roadHour(10, 24))).toBeCloseTo(210 + (1.4 / 17) * 300, 6);
  });
  it('goes on over midnight, and stays at its ends', () => {
    expect(roadHour(0, 40)).toBeCloseTo(24.667, 3);
    expect(roadAngle(roadHour(0, 0))).toBeGreaterThan(roadAngle(roadHour(23, 59)));
    expect(roadAngle(roadHour(1, 59))).toBeLessThan(510);
    expect(roadAngle(roadHour(7))).toBe(210);
    expect(roadAngle(27)).toBe(510);
  });
  it('is parked while he sleeps', () => {
    expect([0, 1, 2, 5, 8, 9, 23].map(parked)).toEqual([false, false, true, true, true, false, false]);
  });
});

describe('what Ro does on the watch', () => {
  const day = (weekday: number) => Array.from({ length: 24 }, (_, h) => watchScene(h, weekday));
  const run = (from: number, to: number, what: string) => Array(to - from).fill(what);
  it('Monday to Friday', () => {
    const want = [...run(0, 2, 'game'), ...run(2, 9, 'sleep'), ...run(9, 11, 'walk'), ...run(11, 23, 'work'), 'game'];
    for (const d of [2, 3, 4, 5, 6]) expect(day(d)).toEqual(want);
  });
  it('Saturday and Sunday', () => {
    const want = [...run(0, 2, 'game'), ...run(2, 9, 'sleep'), ...run(9, 11, 'walk'), ...run(11, 13, 'read'), ...run(13, 24, 'game')];
    for (const d of [1, 7]) expect(day(d)).toEqual(want);
  });
  it('works with the lamp on after sunset, and nothing else changes with it', () => {
    expect([10, 14, 19, 22, 23].map((h) => watchScene(h, 3, h >= 18))).toEqual(['walk', 'work', 'evening', 'evening', 'game']);
    expect([12, 19].map((h) => watchScene(h, 7, true))).toEqual(['read', 'game']);
  });
  it('has dark words on the bright pictures only', () => {
    expect(BRIGHT).toEqual(['walk', 'work', 'read', 'date']);
  });
});

describe('the sunset a face works out by itself', () => {
  it('is the app’s, to within two minutes, all year', () => {
    for (let day = '2026-01-01'; day < '2029-01-01'; day = addDays(day, 1)) {
      const n = daysBetween(`${day.slice(0, 4)}-01-01`, day) + 1;
      expect(Math.abs(sunsetOn(n) - sunTimes(day).set), day).toBeLessThan(2);
    }
  });
  it('is night until six in the morning', () => {
    const christmas = 359;
    expect([[0, 30], [5, 59], [6, 0], [17, 59], [18, 12]].map(([h, m]) => isNight(h, m, christmas))).toEqual([true, true, false, false, true]);
  });
});
