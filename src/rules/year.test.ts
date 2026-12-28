// The numbers of the yearly wrap, each worked out by hand (docs/FEATURE-YEARLY-WRAP.md § 3, 4, 7).
import { describe, expect, it } from 'vitest';
import { addDays, dayStart } from './day';
import type { SlipReason } from './slips';
import { backs, cardsOf, daysIn, daysOfMonth, kmOf, litDays, nameOf, onlyMineYear, readWrapNote, walkTo, wrapOpens, wrapYear, yearOf, type Year, type YearInput } from './year';

/** A moment of a day in India. */
const at = (day: string, time: string) => new Date(`${day}T${time}:00+05:30`).toISOString();
const days = (from: string, to: string) => {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};
const NOTHING: Omit<YearInput, 'now' | 'today'> = {
  year: 2027, myDay: { wake: '09:00', sleep: '02:00' }, world: 'skyline', partner: 'Coony',
  facts: [], tasks: [], habitDays: [], ledger: [], books: [], logs: [], games: [], sessions: [], slips: [], tries: [], plans: [], days: [],
};
const look = (more: Partial<YearInput> = {}, today = '2028-01-01'): Year => yearOf({ ...NOTHING, today, now: dayStart(today, 0).getTime() + 36e5, ...more });
const fact = (day: string, kind: YearInput['facts'][number]['kind'], value: string) => ({ day, kind, value });
const task = (day: string, time = '18:30') => ({ status: 'done', completed_at: at(day, time) });
const slip = (day: string, reason: SlipReason | null) => ({ day, reason });
const tried = (idea: string, started_on: string, more = {}) => ({ id: idea + started_on, idea, reason: 'too_big', own_words: null, started_on, ends_on: addDays(started_on, 7), verdict: 'keep' as const, before: 9, after: 2, ...more });
const plan = (more: object) => ({ id: JSON.stringify(more), title: 'Something', start_date: '2027-05-01', end_date: null, time: null, end_time: null, leave_at: null, left_at: null, kind: null, going_by: null, with_name: null, repeat_weekly: false, place: null, who: 'both' as const, ...more });
const special = (more: object) => ({ id: JSON.stringify(more), kind: 'date_day' as const, date: '2027-05-01', month: null, day: null, title: 'Day out', repeat_yearly: false, reminders: null, time: null, all_day: true, who: null, apart: false, plan: [], ...more });

describe('a pretend year of 365 days', () => {
  // Everything here repeats, so that each number can be worked out on paper.
  const all = days('2027-01-01', '2027-12-31');
  // 1 January 2027 is a Friday. A task on every day but the last four of each month, done at 19:20;
  // on Tuesdays a second one at 11:10.
  const lastFour = (d: string) => Number(d.slice(8)) > daysOfMonth(2027, Number(d.slice(5, 7))) - 4;
  const on = all.filter((d) => !lastFour(d));
  const tuesday = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay() === 2;
  const reasons: SlipReason[] = ['too_big', 'too_big', 'came_up', 'too_big', 'forgot', 'came_up', 'no_mood', 'longer'];
  const y = look({
    facts: [
      // Vice Nights in the first half of the year (181 days), then every third day First Light.
      ...all.map((d, k) => fact(d, 'world', d < '2027-07-01' ? 'vice' : k % 3 ? 'skyline' : 'firstlight')),
      // 20 push-ups on every fifth day: 73 days. The plank of one day took 130 seconds.
      ...all.filter((_, k) => k % 5 === 0).map((d) => fact(d, 'pushups', '20')),
      fact('2027-03-03', 'plank_s', '130'),
      fact('2027-03-04', 'plank_s', '60'),
      // In January four nights by one, in November twenty-one, else always at half past one.
      ...all.map((d) => fact(d, 'asleep', d.startsWith('2027-01') ? at(addDays(d, 1), Number(d.slice(8)) <= 4 ? '00:59' : '01:30') : d.startsWith('2027-11') ? (Number(d.slice(8)) <= 21 ? at(d, '23:40') : at(addDays(d, 1), '02:10')) : at(addDays(d, 1), '01:01'))),
      fact('2027-08-14', 'heart', '1'),
      fact('2027-08-20', 'heart', '1'),
      fact('2027-09-01', 'heart', '0'),
    ],
    tasks: [...on.map((d) => task(d, '19:20')), ...on.filter(tuesday).map((d) => task(d, '11:10')), { status: 'open', completed_at: null }],
    // 8,000 steps on each of 365 days: 2,920,000.
    habitDays: all.map((day, k) => ({ day, steps: 8000, pushups_done: false, plank_done: false, pages_read: 0, status: k % 2 ? 'done' : 'open' })),
    // Eleven books, 300 pages each, 100 a day on the last three days before it was finished, read at 23:15.
    books: Array.from({ length: 11 }, (_, m) => ({ id: `b${m}`, title: `Book ${m + 1}`, status: 'finished', finished_at: at(`2027-${String(m + 1).padStart(2, '0')}-10`, '23:30') })),
    logs: Array.from({ length: 11 }, (_, m) => ['08', '09', '10'].map((d) => `2027-${String(m + 1).padStart(2, '0')}-${d}`)).flat().map((day, k) => ({ book_id: `b${Math.floor(k / 3)}`, day, pages: 100, created_at: at(day, '23:15') })),
    games: [
      { id: 'g1', title: 'Low Orbit', cover_url: null, status: 'finished', finished_at: at('2027-06-01', '22:00') },
      { id: 'g2', title: 'Paper Moons', cover_url: null, status: 'playing', finished_at: null },
      { id: 'g3', title: 'Third', cover_url: null, status: 'finished', finished_at: at('2026-06-01', '22:00') },
    ],
    // Low Orbit: 40 hours in March, 24 in April. Paper Moons 41 in July. The third one 2.
    sessions: [
      ...Array.from({ length: 20 }, (_, k) => ({ game_id: 'g1', started_at: at(`2027-03-${String(k + 1).padStart(2, '0')}`, '22:00'), minutes: 120 })),
      ...Array.from({ length: 12 }, (_, k) => ({ game_id: 'g1', started_at: at(`2027-04-${String(k + 1).padStart(2, '0')}`, '22:00'), minutes: 120 })),
      { game_id: 'g2', started_at: at('2027-07-07', '20:00'), minutes: 41 * 60 },
      { game_id: 'g3', started_at: at('2027-07-08', '20:00'), minutes: 120 },
      // Still running, and one from the last hour of 2026.
      { game_id: 'g2', started_at: at('2027-07-09', '20:00'), minutes: null },
      { game_id: 'g2', started_at: at('2026-12-31', '23:30'), minutes: 90 },
    ],
    // Every second day one thing slips: 1 January, 3 January… 183 of them, the eight reasons in turn,
    // so 22 full rounds and 7 more. From 15 June on only every sixth day.
    slips: all.filter((d, k) => k % 2 === 0 && (d < '2027-06-15' || k % 6 === 0)).map((d, k) => slip(d, reasons[k % 8])),
    tries: [tried('cut', '2027-06-15'), tried('treat', '2027-02-01'), tried('third', '2027-08-01', { verdict: 'stop' }), tried('own', '2027-09-01', { own_words: 'Phone away' }), tried('own', '2027-10-01', { own_words: 'phone away ' })],
    plans: [
      plan({ title: 'Dinner at eight', kind: 'dinner', start_date: '2027-02-06', time: '22:00', end_time: '00:30' }),
      plan({ title: 'Cinema', kind: 'movie', start_date: '2027-03-06' }),
      plan({ title: 'Another film', kind: 'movie', start_date: '2027-03-13' }),
      // Four days on the bike; the first two of them and a dinner share no day.
      plan({ title: 'To the hills', kind: 'trip', going_by: 'two_wheeler', start_date: '2027-10-01', end_date: '2027-10-04' }),
      plan({ title: 'Gym', kind: 'gym', start_date: '2027-03-06', who: 'me' }),
      plan({ title: 'Deleted', kind: 'dinner', start_date: '2027-04-01', deleted_at: 'x' }),
      // It began on 30 December 2026: only the two days of this year count.
      plan({ title: 'New Year in Goa', kind: 'trip', going_by: 'flight', start_date: '2026-12-30', end_date: '2027-01-02' }),
    ],
    days: [
      special({ date: '2027-08-14', plan: [{ title: 'The ferry' }, { title: 'Lunch by the water' }, { title: 'The beach' }] }),
      special({ kind: 'movie_night', date: '2027-04-02', title: 'Movie night', film: 'Long Way' }),
      special({ kind: 'movie_night', date: '2027-04-09', title: 'Movie night', apart: true }),
      special({ kind: 'movie_night', date: '2027-04-16', title: 'Movie night', apart: true }),
      special({ kind: 'anniversary', title: 'Anniversary: made it official', date: null, month: 5, day: 17, since_year: 2026, repeat_yearly: true }),
      special({ kind: 'birthday', title: 'A birthday', date: '2027-04-20' }),
    ],
  });

  it('the days in each world, and the one the wrap plays in', () => {
    // 184 days from 1 July (day 182 of the year, so k from 181): k % 3 is 0 for 183, 186, … 363: 61 of them.
    expect(y.worlds).toEqual([{ id: 'vice', n: 181 }, { id: 'skyline', n: 123 }, { id: 'firstlight', n: 61 }]);
    expect(y.world).toBe('vice');
  });
  it('days with something finished: a window for each', () => {
    // 365 less 4 in each of twelve months; the books and sessions lie on days that count anyway.
    expect(litDays(y)).toBe(365 - 48);
    expect(y.lit.map((m) => m.length)).toEqual([27, 24, 27, 26, 27, 26, 27, 27, 26, 27, 26, 27]);
    expect(y.lit[0].slice(-2)).toEqual([26, 27]);
  });
  it('things done: how many, at which hour, on which weekday', () => {
    // 52 Tuesdays, seven of them among the last four of a month.
    const seven = all.filter((d) => tuesday(d) && lastFour(d)).length;
    expect(all.filter(tuesday).length).toBe(52);
    expect(y.tasks.n).toBe(317 + 52 - seven);
    expect(y.tasks.hours.map((h) => h.h)).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1, 2]);
    expect(y.tasks.hours.filter((h) => h.n)).toEqual([{ h: 11, n: 52 - seven }, { h: 19, n: 317 }]);
    expect(y.tasks.when).toBe('evening');
    expect(y.tasks.weekdays).toEqual([2]);
  });
  it('what got in the way, the most common first', () => {
    // Until 14 June 83 slips, after it k = 168, 174, … 360: 33 more. 116 in rounds of eight: 14 and 4 more.
    expect(y.slips.n).toBe(116);
    expect(y.slips.stones).toEqual([{ code: 'too_big', n: 45 }, { code: 'came_up', n: 29 }, { code: 'longer', n: 14 }, { code: 'forgot', n: 14 }, { code: 'no_mood', n: 14 }]);
  });
  it('what helped: four weeks before and after, of what he kept', () => {
    // From 18 May 14 days with a slip; in the four weeks from 15 June every sixth day from the 18th on: 18, 24, 30 June, 6 and 12 July.
    expect(y.helped).toEqual({ idea: 'cut', own: null, month: 6, before: 14, after: 5 });
    expect(y.ideas).toBe(4);
  });
  it('coming back after three days or more without', () => {
    // Four days without at the end of eleven months; the last of December are not over by anything.
    expect(y.back).toBe(11);
    expect(backs(['2027-01-01', '2027-01-04', '2027-01-08', '2027-01-09'])).toBe(1);
  });
  it('steps, push-ups, sleep', () => {
    expect(y.steps).toBe(2_920_000);
    expect(kmOf(y.steps)).toBe(2086);
    expect(y.pushups).toEqual({ n: 1460, days: 73, plankS: 130 });
    expect([y.sleep.known, y.sleep.byOne]).toEqual([365, 4 + 21]);
    expect(y.sleep.months.map((m) => m.n)).toEqual([4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 21, 0]);
  });
  it('games and books of this year only', () => {
    expect(y.play.min).toBe((64 + 41 + 2) * 60);
    expect(y.play.games.map((g) => [g.title, g.min / 60, g.finished])).toEqual([['Low Orbit', 64, true], ['Paper Moons', 41, false]]);
    expect(y.play.month).toBe(3);
    expect(y.books).toMatchObject({ n: 11, pages: 3300, hour: 23 });
    expect(y.books.titles[0]).toBe('Book 1');
    const only = look({ books: [{ id: 'b', title: 'Half read', status: 'reading', finished_at: null }], logs: [{ book_id: 'b', day: '2027-05-05', pages: 120, created_at: at('2027-05-05', '12:10') }] });
    expect(only.books).toEqual({ titles: ['Half read'], n: 0, pages: 120, hour: 12 });
    expect(cardsOf(only)).toContain('books');
  });
  it('the days for both of them', () => {
    // 1 dinner, 2 films in a cinema, 4 days of a trip, 2 of the one from before, 1 day out.
    expect(y.out).toEqual({
      days: 10, movies: 3, apart: 2, together: 593, moments: { n: 0, list: [] },
      kinds: [{ picture: 'cinema_2', n: 2 }, { picture: 'bike_2', n: 1 }, { picture: 'date', n: 1 }, { picture: 'dinner', n: 1 }],
    });
    expect(y.day).toEqual({ day: '2027-08-14', heart: true, picture: 'date', stops: ['The ferry', 'Lunch by the water', 'The beach'], done: 1 });
  });
  it('and a name: he came back eleven times, so it is the next one that fits', () => {
    expect(y.doneDays).toBe(182);
    expect(nameOf(y)).toBe('began');
    expect(nameOf({ ...y, back: 12 })).toBe('back');
    expect(nameOf({ ...y, steps: 3e6, books: { ...y.books, n: 12 } })).toBe('walker');
    expect(nameOf({ ...y, books: { ...y.books, n: 12 } })).toBe('books');
    expect(nameOf({ ...y, out: { ...y.out, days: 40 } })).toBe('out');
    expect(nameOf({ ...y, tasks: { ...y.tasks, n: 400 } })).toBe('finisher');
    expect(nameOf({ ...y, doneDays: 200 })).toBe('steady');
    expect(nameOf({ ...y, sleep: { known: 30, byOne: 20, months: [] } })).toBe('sleeper');
    expect(nameOf({ ...y, play: { ...y.play, min: 12_000 } })).toBe('player');
    expect(nameOf({ ...y, ideas: 6 })).toBe('tried');
  });
  it('every picture has something to tell, and the numbers are final', () => {
    expect(cardsOf(y)).toHaveLength(17);
    expect(y.soFar).toBe(false);
  });
});

it('the moments he kept: the newest three with words, and how many there are; she is always Ar', () => {
  const fact = (day: string, list: object[]) => ({ day, kind: 'moment' as const, value: JSON.stringify(list), deleted_at: null });
  const facts = [
    fact('2027-03-01', [{ id: 'a', at: 1, w: 'The first one' }]),
    fact('2027-05-01', [{ id: 'b', at: 2 }, { id: 'c', at: 3, w: 'Coony laughed at the goat' }]),
    fact('2027-06-01', [{ id: 'd', at: 4, w: 'Rain' }, { id: 'e', at: 5, w: 'One umbrella' }]),
  ];
  const { out } = look({ facts: facts as never });
  expect(out.moments).toEqual({ n: 5, list: [{ day: '2027-06-01', words: 'One umbrella' }, { day: '2027-06-01', words: 'Rain' }, { day: '2027-05-01', words: 'Ar laughed at the goat' }] });
  expect(onlyMineYear(look({ facts: facts as never })).out.moments.n).toBe(0);
});

it('nothing from before 1 January 2027 is in it', () => {
  const d = '2026-12-31';
  const y = look({
    facts: [fact(d, 'world', 'vice'), fact(d, 'pushups', '20'), fact(d, 'asleep', at('2027-01-01', '00:30')), fact(d, 'heart', '1')],
    tasks: [task(d, '23:59')], logs: [{ book_id: 'b', day: d, pages: 300, created_at: at('2027-01-01', '00:10') }],
    ledger: [{ kind: 'habit', day: d, pts_delta: 50 }], habitDays: [{ day: d, steps: 20_000, pushups_done: true, plank_done: true, pages_read: 30, status: 'full' }],
    books: [{ id: 'b', title: 'Old', status: 'finished', finished_at: at(d, '23:50') }], slips: [slip(d, 'forgot')], sessions: [{ game_id: 'g', started_at: at(d, '22:00'), minutes: 300 }],
    plans: [plan({ start_date: d, kind: 'dinner' })], days: [special({ date: d })], tries: [tried('cut', '2026-12-20')],
  });
  expect(cardsOf(y)).toEqual(['open', 'name', 'next', 'keep']);
  expect([y.steps, y.ideas, y.doneDays, litDays(y), y.world]).toEqual([0, 0, 0, 0, 'skyline']);
});

it('a year with one day', () => {
  const y = look({ facts: [fact('2027-06-06', 'world', 'firstlight')], tasks: [task('2027-06-06')], ledger: [{ kind: 'habit', day: '2027-06-06', pts_delta: 50 }] });
  expect(litDays(y)).toBe(1);
  expect(y.world).toBe('firstlight');
  expect(cardsOf(y)).toEqual(['open', 'world', 'name', 'next', 'keep']);
  // What was taken back counts for nothing.
  expect(litDays(look({ ledger: [{ kind: 'habit', day: '2027-06-06', pts_delta: 50 }, { kind: 'habit', day: '2027-06-06', pts_delta: -50 }] }))).toBe(0);
});

it('a year that starts in November: no month is called empty that was not there', () => {
  const on = days('2027-11-01', '2027-12-31');
  const y = look({ facts: on.map((d) => fact(d, 'asleep', at(addDays(d, 1), d < '2027-12-01' ? '02:00' : '00:30'))), tasks: on.map((d) => task(d)) });
  expect(y.sleep.months).toEqual([{ month: 11, n: 0 }, { month: 12, n: 31 }]);
  expect(y.back).toBe(0);
  expect(y.lit.slice(0, 10).flat()).toEqual([]);
});

it('a leap year has a window more', () => {
  const y = look({ year: 2028, tasks: days('2028-01-01', '2028-12-31').map((d) => task(d)) }, '2029-01-01');
  expect(litDays(y)).toBe(366);
  expect(y.lit[1]).toHaveLength(29);
  expect(daysIn(2028, '2029-01-01')).toBe(366);
});

it('another world in December does not change the world of the wrap, equal ones do', () => {
  const vice = days('2027-01-01', '2027-11-30').map((d) => fact(d, 'world', 'vice'));
  expect(look({ facts: [...vice, ...days('2027-12-01', '2027-12-31').map((d) => fact(d, 'world', 'skyline'))], world: 'skyline' }).world).toBe('vice');
  expect(look({ facts: [fact('2027-01-01', 'world', 'vice'), fact('2027-01-02', 'world', 'firstlight')] }).world).toBe('firstlight');
});

it('on 31 December it says "so far", and what comes later is not in it', () => {
  const y = look({ tasks: [task('2027-12-31', '17:00')], days: [special({ date: '2027-12-31' })], plans: [plan({ start_date: '2027-12-30', end_date: '2028-01-03', kind: 'trip' })] }, '2027-12-31');
  expect([y.soFar, y.tasks.n, y.out.days]).toEqual([true, 1, 2]);
  expect(look().soFar).toBe(false);
});

it('one day to remember: a plan for both, else the most done, else the most stops', () => {
  const stops = [{ title: 'Breakfast' }, { title: 'The museum' }];
  const out = [special({ date: '2027-03-03', plan: stops })];
  expect(look({ days: out }).day).toMatchObject({ day: '2027-03-03', heart: false, stops: ['Breakfast', 'The museum'] });
  const hearts = [fact('2027-04-04', 'heart', '1'), fact('2027-04-05', 'heart', '1')];
  expect(look({ days: out, facts: hearts, tasks: [task('2027-04-04'), task('2027-04-04')] }).day).toMatchObject({ day: '2027-04-04', heart: true, stops: [], done: 2, picture: 'walk' });
  expect(look({ facts: hearts, plans: [plan({ start_date: '2027-04-05', kind: 'dinner', title: 'Dinner by the sea' })] }).day).toMatchObject({ day: '2027-04-05', picture: 'dinner', stops: ['Dinner by the sea'] });
  expect(look({ days: [special({ date: '2027-03-03' })] }).day).toBeNull();
});

it('what helped needs four weeks on both sides, and has to be true for all that slipped', () => {
  const s = (n: number, from: string, r: SlipReason | null = 'too_big') => Array.from({ length: n }, (_, k) => slip(addDays(from, k), r));
  const one = [...s(10, '2027-02-10'), ...s(3, '2027-03-05')];
  expect(look({ slips: one, tries: [tried('cut', '2027-03-01')] }).helped).toMatchObject({ before: 10, after: 3 });
  // Too early in the year, or too late in it.
  expect(look({ slips: one, tries: [tried('cut', '2027-01-20')] }).helped).toBeNull();
  expect(look({ slips: one, tries: [tried('cut', '2027-03-01')] }, '2027-03-20').helped).toBeNull();
  // He only stopped saying why.
  expect(look({ slips: [...one, ...s(9, '2027-03-05', null)], tries: [tried('cut', '2027-03-01')] }).helped).toBeNull();
  // Not kept.
  expect(look({ slips: one, tries: [tried('cut', '2027-03-01', { verdict: 'else' })] }).helped).toBeNull();
});

it('how far that is from Mumbai', () => {
  expect(walkTo(2070)).toEqual({ name: 'Goa', times: 3.5 });
  expect(walkTo(100)).toEqual({ name: 'Alibaug', times: 1 });
  expect(walkTo(580)).toEqual({ name: 'Pune', times: 4 });
  expect(walkTo(950)).toEqual({ name: 'Goa', times: 1.5 });
  expect(walkTo(4000)).toEqual({ name: 'Bengaluru', times: 4 });
  expect(walkTo(20_000)).toEqual({ name: 'Kolkata', times: 10 });
  expect(walkTo(50)).toBeNull();
});

describe('when it opens', () => {
  const t = (iso: string) => Date.parse(iso);
  const now = (iso: string, more = {}) => wrapOpens({ now: t(iso), opened: false, both: [], busy: false, ...more });
  it('by itself from 18:00 on 31 December 2027 on, once, and not in 2026', () => {
    expect(now('2026-12-31T20:00:00+05:30')).toBeNull();
    expect(now('2027-01-01T10:00:00+05:30')).toBeNull();
    expect(now('2027-12-31T17:59:00+05:30')).toBeNull();
    expect(now('2027-12-31T18:00:00+05:30')).toBe(2027);
    expect(now('2028-01-01T00:10:00+05:30')).toBe(2027);
    expect(now('2028-01-31T10:00:00+05:30')).toBe(2027);
    expect(now('2028-02-01T10:00:00+05:30')).toBeNull();
    expect(now('2027-12-31T19:00:00+05:30', { opened: true })).toBeNull();
    expect(now('2027-12-31T19:00:00+05:30', { busy: true })).toBeNull();
  });
  it('never while something for both of them is on', () => {
    const both = [{ from: t('2027-12-31T19:00:00+05:30'), to: t('2028-01-01T01:00:00+05:30') }];
    expect(now('2027-12-31T20:00:00+05:30', { both })).toBeNull();
    expect(now('2028-01-01T01:00:00+05:30', { both })).toBe(2027);
  });
  it('which year he can look back on', () => {
    expect(wrapYear(t('2027-12-31T17:00:00+05:30'))).toBeNull();
    expect(wrapYear(t('2028-12-31T17:00:00+05:30'))).toBe(2027);
    expect(wrapYear(t('2028-12-31T18:00:00+05:30'))).toBe(2028);
    expect([daysIn(2027, '2026-12-27'), daysIn(2027, '2027-01-01'), daysIn(2027, '2027-07-31'), daysIn(2027, '2028-05-01')]).toEqual([0, 1, 212, 365]);
  });
  it('what he said about next year is read back, and nonsense is nothing', () => {
    expect(readWrapNote('{"opened":"x","more":"out"}')).toEqual({ opened: 'x', more: 'out' });
    expect([readWrapNote('nope'), readWrapNote(null), readWrapNote('3')]).toEqual([{}, {}, {}]);
  });
});

describe('chapters of manga and comics', () => {
  const read = (day: string, pages: number, time = '21:10') => ({ book_id: null, day, pages, created_at: at(day, time) });
  const chapter = (day: string, pages = 5) => ({ day, chapters: 1, pages });
  it('have a number of their own, and are no pages of books', () => {
    const y = look({ logs: [read('2027-03-01', 25), read('2027-03-02', 5, '08:10')], comics: [chapter('2027-03-01'), chapter('2027-03-02'), chapter('2026-12-31')] });
    expect([y.chapters, y.books.pages, y.books.hour]).toEqual([2, 20, 21]);
  });
  it('someone who only reads comics has the year he had before: no books, no pages', () => {
    const y = look({ logs: [read('2027-03-01', 15)], comics: [chapter('2027-03-01'), chapter('2027-03-01', 10)] });
    expect([y.chapters, y.books]).toEqual([2, { titles: [], n: 0, pages: 0, hour: null }]);
    expect(cardsOf(y)).not.toContain('books');
  });
});
