import { lunches } from './lunch';
import { describe, expect, it } from 'vitest';
import type { MyDay } from './myDay';
import { buildRemote, clockScene, filmsAndAr, guessAt, guesses, REMOTE, runningClock, short, taskFor, usualOf, type GuessInput, type RemoteInput } from './remote';
import { pictureNow } from './scene';

// Tuesday 22 December; he works 11 to 20 and sleeps from 02:00 to 09:00.
const D = '2026-12-22';
const at = (hm: string, day = D) => Date.parse(`${day}T${hm}:00+05:30`);
const MY: MyDay = { wake: '09:00', sleep: '02:00', work: { start: '11:00', end: '20:00' }, workDays: [1, 2, 3, 4, 5], weekend: 'game' };
const G: GuessInput = { now: at('10:00'), rule: 0, my: MY, goodnightDay: null, ar: [], films: [], away: new Set(), chosen: true, putOff: false, walking: null, open: true, lastFun: 'game' };
const guess = (hm: string, over: Partial<GuessInput> = {}, day = D) => guessAt({ ...G, ...over }, at(hm, day));

describe('what stands on top of the ring (§ 2), first match wins', () => {
  const film = { id: 'f', t: 'Cinema', at: at('19:00'), min: 150 };
  it('1: a date day or film with Ar is on: Keep this', () => {
    const ar = [{ from: at('16:00'), to: at('23:00') }];
    expect(guess('17:45', { ar })).toBe('keep');
    expect(guess('19:05', { ar, films: [film] })).toBe('keep');
    expect(guess('15:59', { ar })).toBe('day');
  });
  it('2: a film starts within 20 minutes, or began less than 15 ago: Film', () => {
    expect(guess('18:39', { films: [film] })).toBe('day');
    expect(guess('18:40', { films: [film] })).toBe('film');
    expect(guess('19:14', { films: [film] })).toBe('film');
    expect(guess('19:15', { films: [film] })).toBe('day');
  });
  it('3: from an hour before he sleeps until he wakes, while the day isn’t closed: Good night', () => {
    expect(guess('00:59', {}, '2026-12-23')).toBe('move');
    expect(guess('01:00', {}, '2026-12-23')).toBe('night');
    expect(guess('04:00', {}, '2026-12-23')).toBe('night');
    expect(guess('09:00', {}, '2026-12-23')).toBe('day');
    expect(guess('01:30', { goodnightDay: D, open: false }, '2026-12-23')).toBe('game');
    expect(guess('04:00', { goodnightDay: D }, '2026-12-23')).not.toBe('night');
    // Yesterday's good night says nothing about tonight.
    expect(guess('01:30', { goodnightDay: '2026-12-21' }, '2026-12-23')).toBe('night');
  });
  it('3, for someone who sleeps before midnight', () => {
    const my = { ...MY, wake: '07:00', sleep: '22:30' };
    expect(guess('21:29', { my })).not.toBe('night');
    expect(guess('21:30', { my })).toBe('night');
    expect(guess('03:00', { my }, '2026-12-23')).toBe('night');
    expect(guess('03:00', { my, goodnightDay: D }, '2026-12-23')).not.toBe('night');
  });
  it('4: at work with a task chosen: My day; once he put one off today: Five minutes', () => {
    expect(guess('14:05')).toBe('day');
    expect(guess('16:20', { putOff: true })).toBe('five');
    // Tomorrow is a new day.
    expect(guess('16:20', { putOff: true }, '2026-12-23')).toBe('day');
  });
  it('5: out for steps: Say it', () => {
    expect(guess('20:20', { walking: at('20:30') })).toBe('say');
    expect(guess('20:40', { walking: at('20:30') })).toBe('game');
  });
  it('6: in the evening with the push-ups open and less than two hours left: Push-ups', () => {
    expect(guess('23:59')).toBe('game');
    expect(guess('00:00', {}, '2026-12-23')).toBe('move');
    expect(guess('00:00', { open: false }, '2026-12-23')).toBe('game');
  });
  it('7: in the evening, what he did last at home', () => {
    expect(guess('21:10')).toBe('game');
    expect(guess('22:40', { lastFun: 'read' })).toBe('read');
    // A day off has its evening from five.
    expect(guess('16:59', {}, '2026-12-26')).toBe('day');
    expect(guess('17:00', {}, '2026-12-26')).toBe('game');
  });
  it('8: else My day', () => {
    expect(guess('09:30')).toBe('day');
    expect(guess('14:05', { chosen: false })).toBe('day');
  });
  it('is known a day and a half ahead, and says only what changes', () => {
    const { list, to } = guesses({ ...G, now: at('14:07') });
    expect(list[0]).toEqual({ from: 0, k: 'day' });
    expect(list.slice(1, 5).map((g) => [new Date(g.from + 5.5 * 3_600_000).toISOString().slice(11, 16), g.k])).toEqual([['20:00', 'game'], ['00:00', 'move'], ['01:00', 'night'], ['09:00', 'day']]);
    expect(to - at('14:07')).toBeGreaterThanOrEqual(36 * 3_600_000);
    // Five minutes later it is the same list: the watch hears nothing new.
    expect(guesses({ ...G, now: at('14:12') })).toEqual({ list, to });
  });
});

describe('what runs', () => {
  const NO = { focus: null, game: null, playLimit: null, reading: null, outing: null, title: (_: string, id: string) => `name of ${id}` };
  const from = new Date(at('21:10')).toISOString();
  it('says what it is, its name, since when and until when', () => {
    expect(runningClock(NO)).toBeNull();
    expect(runningClock({ ...NO, focus: { id: 'f', task_id: 't', started_at: from, planned_min: 20 } })).toEqual({ k: 'work', run: 'f', id: 't', t: 'name of t', from: at('21:10'), min: 20 });
    expect(runningClock({ ...NO, focus: { id: 'f', task_id: 't', started_at: from, planned_min: 5 } })!.k).toBe('five');
    expect(runningClock({ ...NO, game: { id: 's', game_id: 'g', started_at: from }, playLimit: { session: 's', at: new Date(at('21:45')).toISOString() } })).toMatchObject({ k: 'game', run: 's', min: null, limit: at('21:45') });
    expect(runningClock({ ...NO, game: { id: 's', game_id: 'g', started_at: from }, playLimit: { session: 'old', at: from } })).not.toHaveProperty('limit');
    expect(runningClock({ ...NO, reading: { book: 'b', started_at: from, min: 20 } })).toMatchObject({ k: 'read', run: from, limit: at('21:30') });
    expect(runningClock({ ...NO, reading: { book: 'b', started_at: from, min: null, run: 'r' } })).toMatchObject({ run: 'r' });
    expect(runningClock({ ...NO, outing: { k: 'film', run: 'o', id: null, title: 'A film', started_at: from, min: 120, paused: true } })).toEqual({ k: 'film', run: 'o', id: '', t: 'A film', from: at('21:10'), min: 120, paused: true });
  });
  it('two at once can only be from before: the later one', () => {
    expect(runningClock({ ...NO, game: { id: 's', game_id: 'g', started_at: from }, reading: { book: 'b', started_at: new Date(at('21:20')).toISOString(), min: null } })!.k).toBe('read');
  });
  it('has its picture on every screen, until it is over by itself', () => {
    const c = (k: 'film' | 'walk' | 'read' | 'game', more: object = {}) => ({ k, run: 'r', id: 'p', t: '', from: at('19:00'), min: null, ...more });
    const film = { id: 'p', title: 'Cinema', kind: 'movie', start_date: D, end_date: null, time: '19:00', end_time: null, who: 'me' } as never;
    expect(clockScene(c('walk'), [], 'Mia')).toEqual({ picture: 'steps', ends: at('21:00') });
    expect(clockScene(c('read'), [], 'Mia')).toEqual({ picture: 'read', ends: at('21:00') });
    expect(clockScene(c('film', { min: 120 }), [], 'Mia')).toEqual({ picture: 'cinema_2', ends: at('21:30') });
    expect(clockScene(c('film', { min: 120 }), [film], 'Mia')!.picture).toBe('cinema_1');
    expect(clockScene(c('game'), [], 'Mia')).toBeNull();
    const now = { rolloverMin: 0 as const, goodnightDay: null, quiet: { start: '02:00', end: '09:00' }, myDay: MY, gameRunning: false, lastPagesAt: null, specialDays: [], partner: 'Mia', focusOn: null };
    expect(pictureNow({ ...now, now: at('19:30'), onClock: 'steps' })).toBe('steps');
    expect(pictureNow({ ...now, now: at('19:30'), onClock: 'cinema_2' })).toBe('cinema_2');
    // Asleep is asleep, whatever still runs.
    expect(pictureNow({ ...now, now: at('19:30'), goodnightDay: D, onClock: 'steps' })).toBe('sleep');
  });
});

const task = (id: string, over: object = {}) => ({ id, title: id, list: 'work' as const, quadrant: 1 as const, status: 'open' as const, due_date: null, plan_day: D, plan_time: null, estimate_min: 10, sort_order: 0, created_at: `${D}T04:00:00Z`, completed_day: null, ...over });
const event = (id: string, title: string, from: string, to: string, day = D) => ({ id, event_id: id, calendar: 'c', calendar_name: 'Work', colour: null, title, starts_at: new Date(at(from, day)).toISOString(), ends_at: new Date(at(to, day)).toISOString(), all_day: false, place: null });
const I = (over: Partial<RemoteInput> = {}): RemoteInput => ({
  now: at('14:05'), day: D, evening: D, rule: 0, my: MY, hasHours: true, work: { ...MY.work, wake: MY.wake, sleep: MY.sleep, days: MY.workDays }, goodnightDay: null, lunch: lunches('13:30'), partner: 'Mia', plain: false,
  tasks: [], steps: [], first: null, plans: [], specialDays: [], events: [], busy: () => [], away: new Set(), games: [], book: null, goal: { ups: 20, plank: 60, pages: 10 }, have: { ups: 0, pages: 0 }, usual: { game: 60, read: 30, walk: 30 }, clock: null, putOff: false, open: true, walking: null, lastFun: null, ...over,
});
const hm = (ms: number) => new Date(ms + 5.5 * 3_600_000).toISOString().slice(11, 16);

describe('what the phone hands over', () => {
  it('today and this week by time, the ones without a time after', () => {
    const r = buildRemote(I({
      tasks: [task('Water the plants'), task('Later today', { plan_time: '17:00' }), task('Thursday', { plan_day: '2026-12-24', plan_time: '12:00' }), task('Next month', { plan_day: '2027-01-24' }), task('Done', { status: 'done' }), task('Soon', { plan_time: '15:00' })] as never,
      first: 'Water the plants',
    }));
    expect(r.tasks.map((t) => t.t)).toEqual(['Soon', 'Later today', 'Thursday', 'Water the plants']);
    expect(r.first).toBe('Water the plants');
  });
  it('at most twenty tasks and twelve entries, the one that is on always among them, and never more than 40 KB', () => {
    const long = 'A very long name that goes on and on until nobody could ever read it on a watch';
    const r = buildRemote(I({
      tasks: Array.from({ length: 60 }, (_, k) => task(`t${k}`, { title: `${long} ${k}` })) as never, first: 't59',
      events: Array.from({ length: 30 }, (_, k) => event(`e${k}`, `${long} ${k}`, '15:00', '15:30')),
      games: Array.from({ length: 9 }, (_, k) => ({ id: `g${k}`, title: long })),
    }));
    expect([r.tasks.length, r.events.length, r.games.length]).toEqual([REMOTE.tasks, REMOTE.events, REMOTE.games]);
    expect(r.tasks.some((t) => t.id === 't59')).toBe(true);
    expect(Math.max(...[...r.tasks, ...r.events, ...r.games].map((x) => x.t.length))).toBeLessThanOrEqual(60);
    expect(new TextEncoder().encode(JSON.stringify(r)).length).toBeLessThan(40_000);
  });
  it('his calendar until tomorrow night, and what a task from it is called', () => {
    const r = buildRemote(I({ events: [event('b', 'Send the cut list', '17:00', '17:15'), event('a', 'Client call', '14:30', '15:15'), event('c', 'Review', '12:00', '13:00', '2026-12-23'), event('d', 'Offsite', '12:00', '13:00', '2026-12-24'), event('o', 'Over', '12:00', '13:00')] }));
    expect(r.events.map((e) => [e.t, e.as])).toEqual([['Client call', 'Get ready for the client call'], ['Send the cut list', 'Send the cut list'], ['Review', 'Get ready for the review']]);
    expect(buildRemote(I({ hideTitles: true, events: [event('a', 'Client call', '14:30', '15:15')] })).events[0]).toMatchObject({ t: 'Busy', as: 'Get ready' });
  });
  it('the free gaps of today, of the evening, and of tomorrow', () => {
    const busy = (day: string) => (day === D ? [{ time: '14:30', minutes: 45, title: 'Client call' }, { time: '16:00', minutes: 30, title: 'Stand-up' }, { time: '17:00', minutes: 60, title: 'Review' }] : []);
    const free = buildRemote(I({ busy })).free.map((f) => `${hm(f.from)} ${hm(f.to)} ${f.next ?? '-'}${f.eve ? ' eve' : ''}`);
    expect(free).toEqual(['14:05 14:30 the client call', '15:15 16:00 the stand-up', '16:30 17:00 the review', '18:00 20:00 -', '19:45 02:00 - eve', '11:00 20:00 -']);
  });
  it('the films in his plans, and when he is with Ar', () => {
    const plan = (over: object) => ({ id: 'p', title: 'Cinema', start_date: D, end_date: null, time: '19:00', kind: 'movie' as const, who: 'both' as const, ...over });
    const day = (over: object) => ({ id: 'd', kind: 'date_day' as const, date: D, month: null, day: null, repeat_yearly: false, title: 'Day out', time: '16:00', who: null, ...over });
    const both = filmsAndAr({ now: at('14:00'), day: D, rule: 0, my: MY, partner: 'Mia', plans: [plan({}), plan({ id: 'q', who: 'me', time: '22:00', end_time: '00:15' })] as never, specialDays: [day({})] as never });
    expect(both.films.map((f) => [f.id, hm(f.at), f.min])).toEqual([['p', '19:00', 150], ['q', '22:00', 135]]);
    expect(both.ar.map((s) => [hm(s.from), hm(s.to)])).toEqual([['16:00', '02:00'], ['19:00', '22:00']]);
    // Each at home: a film, but not together.
    const apart = filmsAndAr({ now: at('14:00'), day: D, rule: 0, my: MY, partner: 'Mia', plans: [], specialDays: [day({ kind: 'movie_night', title: 'Movie night', time: '21:30', apart: true })] as never });
    expect([apart.films.length, apart.ar.length]).toEqual([1, 0]);
  });
  it('real moments to bring something back at', () => {
    expect(buildRemote(I({ now: at('12:10') })).came.slice(0, 4).map((c) => [c.k, hm(c.at)])).toEqual([['lunch', '14:15'], ['stop', '19:30'], ['morning', '11:00'], ['lunch', '14:15']]);
  });
  it('the answers it has, and the picture of what the watch starts by itself', () => {
    const got = Array.from({ length: REMOTE.got + 30 }, (_, k) => `answer${k}`);
    const part = buildRemote(I({ got }));
    expect([part.got.length, part.got.at(-1)]).toEqual([REMOTE.got, got.at(-1)]);
    expect(Object.keys(part.pics).sort()).toEqual(['film', 'five', 'game', 'night', 'read', 'walk', 'work']);
    // While only his own things are shown, the cinema has nobody next to him.
    const plain = buildRemote(I({ plain: true }));
    expect(plain.pics.film).not.toBe(part.pics.film);
    expect({ ...plain.pics, film: 0 }).toEqual({ ...part.pics, film: 0 });
  });
  it('small things', () => {
    expect(short('  one   two ')).toBe('one two');
    expect(taskFor('Interview with a designer')).toBe('Get ready for Interview with a designer');
    expect(usualOf([], 60)).toBe(60);
    expect(usualOf([30, 90, 45, 400, 2], 60)).toBe(90);
  });
});
