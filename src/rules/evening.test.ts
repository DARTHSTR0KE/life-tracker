import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eveningDays, eveningText, type EveningInput } from './evening';
import { MY_DAY } from './myDay';
import { istAt } from './notify';
import type { TimedPlan } from './planTime';

const task = (o: object) => ({ id: 't', title: 'Edit the reel', list: 'work', quadrant: 1, status: 'open', due_date: null, plan_day: '2026-12-22', plan_time: null, sort_order: 0, created_at: '2026-12-01T00:00:00Z', completed_at: null, deleted_at: null, ...o }) as unknown as EveningInput['tasks'][number];
const plan = (o: Partial<TimedPlan>) => ({ id: 'p', title: 'Dinner', start_date: '2026-12-22', end_date: null, time: '20:00', kind: 'dinner', deleted_at: null, ...o }) as TimedPlan;
const special = (o: object) => ({ id: 'd', kind: 'date_day', date: '2026-12-22', month: null, day: null, repeat_yearly: false, title: 'x', ...o }) as unknown as EveningInput['specialDays'][number];
const input = (o: Partial<EveningInput> = {}): EveningInput => ({ now: istAt('2026-12-22', '13:30'), day: '2026-12-22', time: '21:30', rolloverMin: 0, myDay: MY_DAY, tasks: [task({})], plans: [], specialDays: [], lines: ['One is plenty.'], ...o });
const days = (o: Partial<EveningInput> = {}) => eveningDays(input(o)).map((e) => e.day);

describe('when the evening reminder comes', () => {
  it('at his time, and the phone knows a week of them', () => {
    const list = eveningDays(input());
    expect(list).toHaveLength(7);
    expect(list[0]).toEqual({ day: '2026-12-22', at: istAt('2026-12-22', '21:30'), open: [{ id: 't', title: 'Edit the reel' }], before: [], line: 'One is plenty.', pic: 'plan-night' });
    expect(eveningDays(input({ light: 'day' }))[0].pic).toBe('plan-day');
    // Not ticked: tomorrow it is one from before.
    expect(list[1]).toMatchObject({ open: [], before: ['t'] });
    expect(eveningDays(input({ time: '20:00' }))[0].at).toBe(istAt('2026-12-22', '20:00'));
    expect(days({ time: null })).toEqual([]);
  });
  it('a little late is fine, later than that is not', () => {
    expect(days({ now: istAt('2026-12-22', '21:50') })[0]).toBe('2026-12-22');
    expect(days({ now: istAt('2026-12-22', '22:15') })[0]).toBe('2026-12-23');
  });
  it('not on a date day, during a film or a show, on the way, paused or asleep', () => {
    const first = (o: Partial<EveningInput>) => days(o)[0];
    expect(first({ specialDays: [special({})] })).toBe('2026-12-23');
    expect(first({ specialDays: [special({ kind: 'movie_night', time: '21:00' })] })).toBe('2026-12-23');
    expect(first({ specialDays: [special({ kind: 'movie_night', time: '22:00' })] })).toBe('2026-12-22');
    expect(first({ plans: [plan({ kind: 'show', time: '20:00', end_time: '23:00' })] })).toBe('2026-12-23');
    expect(first({ plans: [plan({ kind: 'movie', time: '21:00' })] })).toBe('2026-12-23');
    expect(first({ plans: [plan({ kind: 'trip', time: '19:00', going_by: 'flight' })] })).toBe('2026-12-23');
    expect(first({ plans: [plan({})] })).toBe('2026-12-22');
    expect(first({ pausedUntil: istAt('2026-12-22', '22:00') })).toBe('2026-12-23');
    expect(days({ myDay: { ...MY_DAY, wake: '06:00', sleep: '21:00' } })).toEqual([]);
  });
});

/** The phone says the same (android/app/src/test/…/EveningTest.kt). UPDATE_WIDGET_FIXTURES=1 rewrites it. */
const PATH = 'android/app/src/test/resources/evening.json';
const T = ['Edit the reel', 'Call the bank', 'Gym', 'Post it', 'Pay rent'].map((title, i) => ({ id: `t${i}`, title }));
const CASES = [
  { open: T.slice(0, 4), habits: ['Push-ups', 'Read'], before: ['a', 'b', 'c'], line: 'One is plenty tonight.' },
  { open: T, habits: [], before: [], line: '' },
  { open: T.slice(0, 1), habits: [], before: ['a'], line: 'One is plenty tonight.' },
  { open: T.slice(0, 2), habits: ['Walk', 'Push-ups', 'Read'], before: [], line: '' },
  { open: [], habits: ['Read'], before: ['a', 'b'], line: '' },
  { open: [], habits: ['Push-ups', 'Plank'], before: [], line: '' },
  { open: [], habits: [], before: ['a'], line: 'One is plenty tonight.' },
  { open: [...T, ...T, ...T.slice(0, 2)], habits: [], before: [], line: '' },
  { open: [{ id: 'q', title: 'Done with it?' }], habits: ['Read'], before: [], line: '' },
];
describe('what it says', () => {
  const said = CASES.map((c) => ({ ...c, says: eveningText(c, c.habits) }));
  it('how many, the first names, the habits, and the ones from before last', () => {
    expect(said.map((c) => c.says && [c.says.title, c.says.first, c.says.body])).toEqual([
      ['Four tasks still open', 'Edit the reel, Call the bank, Gym and 1 more', 'Edit the reel, Call the bank, Gym and 1 more. Also Push-ups and Read. 3 older ones can move to tomorrow.\nOne is plenty tonight.'],
      ['Five tasks still open', 'Edit the reel, Call the bank, Gym and 2 more', 'Edit the reel, Call the bank, Gym and 2 more.'],
      ['One task still open', 'Edit the reel', 'Edit the reel. An older one can move to tomorrow.\nOne is plenty tonight.'],
      ['Two tasks still open', 'Edit the reel and Call the bank', 'Edit the reel and Call the bank. Also Walk, Push-ups and Read.'],
      ['One habit still open', 'Read', 'Read. 2 older ones can move to tomorrow.'],
      ['Two habits still open', 'Push-ups and Plank', 'Push-ups and Plank.'],
      // Nothing of today: silent.
      null,
      ['12 tasks still open', 'Edit the reel, Call the bank, Gym and 9 more', 'Edit the reel, Call the bank, Gym and 9 more.'],
      ['One task still open', 'Done with it?', 'Done with it? Also Read.'],
    ]);
  });
  it('the phone has the same examples', () => {
    const want = `${JSON.stringify(said, null, 2)}\n`;
    if (process.env.UPDATE_WIDGET_FIXTURES || !existsSync(PATH)) writeFileSync(PATH, want);
    expect(readFileSync(PATH, 'utf8')).toBe(want);
  });
});
