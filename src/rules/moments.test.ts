import { describe, expect, it } from 'vitest';
import { AUTO_CLOSE_MS, MOMENT_LINES, MOMENT_POSE, newlyDone, openingMoment } from './moments';

const quiet = { start: '22:30', end: '07:30' };
const base = { today: '2026-12-18', quiet, yesterday: 'done' as const };
const morning = new Date('2026-12-18T09:00:00+05:30');

describe('openingMoment', () => {
  it('greets on the first open of the day', () => {
    expect(openingMoment({ ...base, lastOpenDay: '2026-12-17', now: morning })).toBe('greeting');
    expect(openingMoment({ ...base, lastOpenDay: null, now: morning })).toBe('greeting');
  });
  it('shows nothing on later opens the same day', () => {
    expect(openingMoment({ ...base, lastOpenDay: '2026-12-18', now: morning })).toBeNull();
  });
  it('welcomes back after a missed day, never on a first install', () => {
    expect(openingMoment({ ...base, yesterday: 'missed', lastOpenDay: '2026-12-15', now: morning })).toBe('welcome_back');
    expect(openingMoment({ ...base, yesterday: 'missed', lastOpenDay: null, now: morning })).toBe('greeting');
    // A frozen day is covered: plain greeting.
    expect(openingMoment({ ...base, yesterday: 'frozen', lastOpenDay: '2026-12-16', now: morning })).toBe('greeting');
  });
  it('shows the sleeping companion during quiet hours, on every open', () => {
    const late = new Date('2026-12-18T23:10:00+05:30');
    expect(openingMoment({ ...base, lastOpenDay: '2026-12-18', now: late })).toBe('quiet');
    expect(openingMoment({ ...base, lastOpenDay: '2026-12-17', now: new Date('2026-12-18T06:00:00+05:30') })).toBe('quiet');
  });
});

describe('newlyDone', () => {
  const targets = { steps: 8000, pages: 10 };
  const s = { steps: 4000, pushups_done: false, plank_done: false, pages_read: 6 };
  it('lists habits that just became done', () => {
    expect(newlyDone(s, { ...s, pushups_done: true }, targets)).toEqual(['pushups']);
    expect(newlyDone(s, { ...s, steps: 8200, pages_read: 10 }, targets)).toEqual(['walk', 'read']);
  });
  it('ignores progress that stays under the target and undo', () => {
    expect(newlyDone(s, { ...s, pages_read: 9 }, targets)).toEqual([]);
    expect(newlyDone({ ...s, plank_done: true }, s, targets)).toEqual([]);
  });
});

describe('moment table', () => {
  it('gives every moment a pose and lines; the habit sheet closes after 3 s', () => {
    expect(MOMENT_POSE.break).toEqual({ pose: 'hold', prop: 'mug' });
    expect(MOMENT_POSE.achievement.prop).toBe('trophy');
    expect(MOMENT_POSE.quiet.pose).toBe('sleep');
    expect(Object.keys(MOMENT_LINES)).toHaveLength(8);
    expect(AUTO_CLOSE_MS.habit_done).toBe(3000);
  });
});
