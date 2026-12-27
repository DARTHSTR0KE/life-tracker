import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MY_DAY } from './myDay';
import type { TimedPlan } from './planTime';
import type { RouteTask } from './route';
import { pictureNumber } from './watchPictures';
import { buildWatchPart, type WatchSpecial } from './watch';
import { roadAngle, roadHour } from './watchHours';

/**
 * What the watch gets, shared with its own tests (android/wear/src/test): the Kotlin side reads
 * exactly what the app sends. Run with UPDATE_WIDGET_FIXTURES=1 to rewrite it after a change.
 */
const PATH = 'android/wear/src/test/resources/watch-part.json';
const T = { quadrant: 1, status: 'open', due_date: null, plan_day: '2026-12-22', created_at: '', deleted_at: null, completed_at: null, estimate_min: null, sort_order: 0, list: 'work' };

function fixture(): string {
  const part = buildWatchPart({
    now: new Date('2026-12-22T10:24:00+05:30'),
    day: '2026-12-22',
    pictures: {
      list: [
        { from: 0, n: pictureNumber('work'), night: false },
        { from: Date.parse('2026-12-22T13:00:00+05:30'), n: pictureNumber('eat'), night: false },
        { from: Date.parse('2026-12-22T18:05:00+05:30'), n: pictureNumber('home'), night: true },
        { from: Date.parse('2026-12-23T02:00:00+05:30'), n: pictureNumber('sleep'), night: true },
        { from: Date.parse('2026-12-23T09:00:00+05:30'), n: pictureNumber('coffee'), night: false },
        { from: Date.parse('2026-12-23T17:00:00+05:30'), n: pictureNumber('date'), night: false },
      ],
      to: Date.parse('2026-12-23T23:30:00+05:30'),
    },
    rolloverMin: 0,
    myDay: MY_DAY,
    theme: 'vice',
    tasks: [
      { ...T, id: 'reel', title: 'Edit the reel', plan_time: '09:30', status: 'done', completed_at: '2026-12-22T10:05:00+05:30' },
      { ...T, id: 'mail', title: 'Mail the bank', plan_time: '10:00' },
      { ...T, id: 'lunch', title: 'Lunch', plan_time: '13:00' },
      { ...T, id: 'late', title: 'Upload', plan_time: '00:30', plan_day: '2026-12-23' },
      { ...T, id: 'gym', title: 'Gym', plan_time: '10:00', plan_day: '2026-12-23' },
    ] as unknown as RouteTask[],
    plans: [{ id: 'dinner', title: 'Dinner at Oasis', kind: 'dinner', start_date: '2026-12-22', end_date: null, time: '20:00', end_time: '22:00', deleted_at: null } as unknown as TimedPlan],
    specialDays: [{ id: 'dd', kind: 'date_day', date: '2026-12-23', month: null, day: null, repeat_yearly: false, title: 'Date day', reminders: null, time: '17:00', started_at: null, plan: [] } as unknown as WatchSpecial],
    events: [
      { id: 'x', event_id: '7', calendar: 'w', calendar_name: 'Work', colour: null, title: 'Client review', starts_at: '2026-12-22T09:30:00.000Z', ends_at: '2026-12-22T10:30:00.000Z', all_day: false, place: null },
      { id: 'y', event_id: '8', calendar: 'w', calendar_name: 'Work', colour: null, title: 'Holiday', starts_at: '2026-12-22T00:00:00.000Z', ends_at: '2026-12-23T00:00:00.000Z', all_day: true, place: null },
    ],
    partner: 'Coony',
  });
  const angles = [540, 624, 1439, 0, 40, 119, 120, 500].map((m) => [m, roadAngle(roadHour(Math.floor(m / 60), m % 60))]);
  return `${JSON.stringify({ part, angles }, null, 2)}\n`;
}

it('the watch fixture is up to date', () => {
  const want = fixture();
  if (process.env.UPDATE_WIDGET_FIXTURES || !existsSync(PATH)) writeFileSync(PATH, want);
  expect(readFileSync(PATH, 'utf8')).toBe(want);
});
