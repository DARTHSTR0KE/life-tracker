import { describe, expect, it } from 'vitest';
import { parked, roadAngle, roadHour, watchScene } from './watchHours';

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
});
