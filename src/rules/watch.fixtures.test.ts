import { lunches } from './lunch';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MY_DAY } from './myDay';
import type { TimedPlan } from './planTime';
import { buildRemote } from './remote';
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

/** An afternoon at work, and an evening with a film. */
function remote() {
  const at = (hm: string, day = '2026-12-22') => new Date(`${day}T${hm}:00+05:30`);
  const event = (id: string, title: string, from: string, to: string) => ({ id, event_id: id, calendar: 'w', calendar_name: 'Work', colour: null, title, starts_at: at(from).toISOString(), ends_at: at(to).toISOString(), all_day: false, place: null });
  const task = (id: string, title: string, min: number, more: object = {}) => ({ ...T, id, title, estimate_min: min, plan_time: null, ...more });
  return buildRemote({
    now: at('14:05').getTime(), day: '2026-12-22', evening: '2026-12-22', rule: 0, my: MY_DAY, hasHours: true, work: { ...MY_DAY.work, wake: MY_DAY.wake, sleep: MY_DAY.sleep, days: MY_DAY.workDays }, goodnightDay: null, lunch: lunches('13:00'), partner: 'Coony', plain: false,
    tasks: [task('printer', 'Reply to the printer', 10), task('cut', 'Send the cut list', 15, { plan_time: '17:00' }), task('present', 'Order the present', 5, { plan_day: null, due_date: '2026-12-24', hold_line: 'the red one' })] as unknown as RouteTask[],
    steps: [], first: 'printer',
    plans: [{ id: 'film', title: 'The night film', kind: 'movie', start_date: '2026-12-22', end_date: null, time: '21:30', end_time: '23:44', deleted_at: null, who: 'both' } as never],
    specialDays: [], events: [event('call', 'Client call', '14:30', '15:15'), event('review', 'Colours for the website', '16:00', '16:45')],
    busy: (day) => (day === '2026-12-22' ? [{ time: '14:30', minutes: 45, title: 'Client call' }, { time: '16:00', minutes: 45, title: 'Colours for the website' }, { time: '17:00', minutes: 15, title: 'Send the cut list' }] : []),
    away: new Set(), games: [{ id: 'g', title: 'Harbour Lights' }, { id: 'g2', title: 'Paper Moons' }], book: { id: 'b', title: 'The Blue Door', current_page: 84, pages_total: 320 },
    goal: { ups: 20, plank: 60, pages: 10 }, have: { ups: 0, pages: 3 }, usual: { game: 75, read: 30, walk: 30 },
    clock: { k: 'work', run: 'f1', id: 'printer', t: 'Reply to the printer', from: at('14:01').getTime(), min: 20 }, putOff: false, open: true, walking: null, lastFun: 'game',
  });
}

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
    remote: remote(),
  });
  const angles = [540, 624, 1439, 0, 40, 119, 120, 500].map((m) => [m, roadAngle(roadHour(Math.floor(m / 60), m % 60))]);
  return `${JSON.stringify({ part, angles }, null, 2)}\n`;
}

it('the watch fixture is up to date', () => {
  const want = fixture();
  if (process.env.UPDATE_WIDGET_FIXTURES || !existsSync(PATH)) writeFileSync(PATH, want);
  expect(readFileSync(PATH, 'utf8')).toBe(want);
});
