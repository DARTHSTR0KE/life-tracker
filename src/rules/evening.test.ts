import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eveningDays, eveningText, type EveningInput } from './evening';
import { MY_DAY } from './myDay';
import { istAt, planDay } from './notify';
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
    expect(list[0]).toEqual({ day: '2026-12-22', at: istAt('2026-12-22', '21:30'), open: [{ id: 't', title: 'Edit the reel' }], before: [], line: 'One is plenty.' });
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

describe('no other nudge near it, and the bedtime reminder stays', () => {
  const at = (evening: { at: number }[]) =>
    planDay({
      now: istAt('2026-12-22', '13:30'), day: '2026-12-22', rolloverMin: 0, style: 'persistent', workHours: { start: '10:00', end: '19:00', wake: '09:00', sleep: '02:00' }, quiet: { start: '02:00', end: '09:00' },
      bedtime: '01:30', habitsDone: 0, topWorkTask: null, nextHabit: 'Push-ups', gameRunning: false, evening, text: { appName: 'Ro', morning: 'm', nudge: () => 'n', bedtime: 'b' },
    });
  it('drops nudges within 90 minutes', () => {
    const evening = [{ at: istAt('2026-12-22', '21:30') }];
    const nudges = (l: ReturnType<typeof at>) => l.filter((n) => n.kind === 'nudge').map((n) => n.at);
    const all = nudges(at([]));
    expect(all.some((t) => Math.abs(t - evening[0].at) < 90 * 60_000)).toBe(true);
    // Only taken away, never moved or added.
    expect(nudges(at(evening))).toEqual(all.filter((t) => Math.abs(t - evening[0].at) >= 90 * 60_000));
    expect(at(evening).filter((n) => n.kind === 'bedtime')).toHaveLength(1);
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
];
describe('what it says', () => {
  const said = CASES.map((c) => ({ ...c, says: eveningText(c, c.habits) }));
  it('how many, the first names, the habits, and the ones from before last', () => {
    expect(said.map((c) => c.says && [c.says.title, c.says.body])).toEqual([
      ['Still open today: 4 tasks', 'Edit the reel, Call the bank, Gym and 1 more. Habits: Push-ups and Read, and 3 from before.\nOne is plenty tonight.'],
      ['Still open today: 5 tasks', 'Edit the reel, Call the bank, Gym and 2 more.'],
      ['Still open today: 1 task', 'Edit the reel, and 1 from before.\nOne is plenty tonight.'],
      ['Still open today: 2 tasks', 'Edit the reel and Call the bank. Habits: Walk, Push-ups and Read.'],
      ['Still open today: 1 habit', 'Read, and 2 from before.'],
      ['Still open today: 2 habits', 'Push-ups and Plank.'],
      // Nothing of today: silent.
      null,
    ]);
  });
  it('the phone has the same examples', () => {
    const want = `${JSON.stringify(said, null, 2)}\n`;
    if (process.env.UPDATE_WIDGET_FIXTURES || !existsSync(PATH)) writeFileSync(PATH, want);
    expect(readFileSync(PATH, 'utf8')).toBe(want);
  });
});
