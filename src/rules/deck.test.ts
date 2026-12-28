import { describe, expect, it } from 'vitest';
import { at12 } from './clock12';
import { deckOf, inOrder, inWords, nextRows, partOfDay, readRow, spell, type DeckInput, type NextThing } from './deck';

const at = (hm: string) => Date.parse(`2026-12-24T${hm}:00+05:30`);
const clock = at12;
const base = (now: string, more: Partial<DeckInput> = {}): DeckInput => ({
  now: at(now), clock, running: null, on: [], leave: null, dateDay: null, task: null, next: [], unplanned: false, walk: null, read: null, late: false, allDone: false, doneToday: 0, hour: Number(now.slice(0, 2)), ...more,
});
const top = (now: string, more: Partial<DeckInput> = {}) => deckOf(base(now, more))[0];

describe('the card on top', () => {
  it('is the task whose clock runs, with the minutes left', () => {
    const c = top('11:52', { running: { id: 'a', title: 'Website copy', from: at('11:30'), planned: 60 }, on: [{ id: 'l', kind: 'lunch', title: 'Lunch', from: at('11:45'), to: at('12:30') }] });
    expect(c).toMatchObject({ id: 'a', sub: 'Now, 38 min left', act: 'done' });
    expect(c.f).toBeCloseTo(22 / 60);
  });
  it('counts up once the time is up, quietly, and stops with what counts', () => {
    const at2 = (t: string) => top(t, { running: { id: 'a', title: 'x', from: at('11:30'), planned: 60 } });
    expect(at2('12:30')).toMatchObject({ sub: 'Now', f: 1 });
    expect(at2('12:33')).toMatchObject({ sub: '3 min over', f: 1, act: 'done' });
    expect(at2('15:00').sub).toBe('30 min over');
  });
  it('is the way back when what he left waits and nothing is on', () => {
    expect(top('11:52', { task: { id: 'a', title: 'x', at: null, min: 60, waits: { line: 'page 3' } } })).toMatchObject({ id: 'a', sub: 'You were at: page 3', act: 'goon' });
    expect(top('11:52', { task: { id: 'a', title: 'x', at: null, min: 60, waits: { line: null } } }).sub).toBe('You were at the start');
  });
  it('a meal goes on until, a call has minutes left', () => {
    expect(top('13:10', { on: [{ id: 'l', kind: 'lunch', title: 'Lunch', from: at('13:00'), to: at('14:00') }] }).sub).toBe('Now, until 2:00 pm');
    expect(top('14:12', { on: [{ id: 'c', kind: 'event', title: 'Client call', from: at('14:00'), to: at('14:45'), counts: true }] }).sub).toBe('Now, 33 min left');
    expect(top('17:46', { on: [{ id: 'g', kind: 'plan', title: 'Gym', from: at('17:26'), to: at('18:56'), counts: true }] }).sub).toBe('Now, 1 hr 10 left');
  });
  it('a game, a book, a film or a walk that runs, with Stop', () => {
    const timer = (o: object) => ({ k: 'game' as const, run: 'r', id: 'g', t: 'Harbour Lights', from: at('21:10'), min: null, ...o });
    const task = { id: 'a', title: 'x', at: null, min: 10 };
    expect(top('21:35', { timer: timer({}), task })).toEqual({ id: 'r', kind: 'clock', sub: 'Playing, 25 min', title: 'Harbour Lights', f: null, act: 'stop' });
    expect(top('21:10', { timer: timer({ limit: at('21:45') }) }).sub).toBe('Playing, just now, till 9:45 pm');
    expect(top('21:35', { timer: timer({ limit: at('22:00') }) })).toMatchObject({ sub: 'Playing, 25 min, till 10:00 pm', f: 0.5 });
    expect(top('22:15', { timer: timer({ k: 'read', t: 'The Blue Door' }) })).toMatchObject({ sub: 'Reading, 1 hr 5', title: 'The Blue Door' });
    expect(top('21:20', { timer: timer({ k: 'walk', t: '' }) })).toMatchObject({ sub: '10 min', title: 'Out for a walk' });
    expect(top('22:10', { timer: timer({ k: 'film', t: 'Movie night', min: 120 }) })).toMatchObject({ sub: 'Nothing buzzes till you stop', f: 0.5 });
    expect(top('22:10', { timer: timer({ k: 'film', t: '', min: 120, paused: true }) })).toMatchObject({ sub: 'The film is paused', title: 'A film' });
    // The film of a plan is on once. After good night only what runs and the day that is over.
    expect(deckOf(base('22:10', { timer: timer({ k: 'film', id: 'p' }), on: [{ id: 'p', kind: 'plan', title: 'Cinema', from: at('21:00'), to: null }], task })).map((c) => c.id)).toEqual(['r', 'a']);
    expect(deckOf(base('23:50', { timer: timer({}), task, said: true })).map((c) => c.id)).toEqual(['r', 'close']);
  });
  it('what last night left to ask, once he is up: after what is on, before the plan of the day', () => {
    const morning = [{ kind: 'forgot' as const, id: 'forgot', title: '55 min of Harbour Lights?', sub: 'The clock ran on last night', act: 'yes' as const }];
    expect(top('10:00', { morning, unplanned: true })).toMatchObject({ kind: 'forgot', act: 'yes', f: null });
    expect(top('10:00', { morning, on: [{ id: 'c', kind: 'event', title: 'Client call', from: at('09:50'), to: at('10:20') }] }).id).toBe('c');
  });
  it('a task whose time has come can be ticked, the others start', () => {
    expect(top('11:52', { task: { id: 'a', title: 'x', at: at('11:30'), min: 60 } })).toMatchObject({ sub: 'Now, 38 min left', act: 'done' });
    expect(top('11:52', { task: { id: 'a', title: 'x', at: at('10:30'), min: 60 } })).toMatchObject({ sub: 'Now', f: null, act: 'done' });
    expect(top('11:52', { task: { id: 'a', title: 'x', at: null, min: 45 } })).toMatchObject({ sub: 'Next, about 45 min', act: 'start' });
    expect(top('11:52', { task: { id: 'a', title: 'x', at: at('18:00'), min: null } })).toMatchObject({ sub: 'Next, at 6:00 pm', act: 'start' });
  });
  it('shows the step he is on, and Done when all are ticked', () => {
    expect(top('11:52', { task: { id: 'a', title: 'x', at: null, min: 45, steps: { done: 1, of: 4, next: 'Add the captions' } } })).toMatchObject({ sub: 'Step 2 of 4, Add the captions', f: 0.25, act: 'start' });
    expect(top('11:52', { task: { id: 'a', title: 'x', at: null, min: 45, steps: { done: 4, of: 4, next: null } } })).toMatchObject({ sub: 'All steps done', act: 'done' });
  });
  it('is the way out when he has to leave within the hour', () => {
    const leave = { id: 'p', title: 'Dinner', at: at('19:40') };
    const task = { id: 'a', title: 'x', at: null, min: 10 };
    expect(top('18:41', { leave, task })).toMatchObject({ id: 'p', sub: 'Leave at 7:40 pm', act: 'leave' });
    expect(top('18:39', { leave, task }).id).toBe('a');
  });
  it('the talk about the week comes after what is on, and before the next task', () => {
    const talk = { title: 'Eleven things slipped this week', sub: 'Sunday, five minutes' };
    const task = { id: 'a', title: 'x', at: null, min: 10 };
    expect(top('19:00', { talk, task })).toMatchObject({ id: 'talk', title: talk.title, sub: talk.sub, act: 'talk', f: null });
    expect(top('19:00', { talk, running: { id: 'a', title: 'x', from: at('18:50'), planned: 60 } }).id).toBe('a');
    expect(deckOf(base('19:00', { talk, task })).map((c) => c.id)).toContain('a');
  });
  it('the evening before a trip the bag comes before what has no time, not before what is on', () => {
    const pack = { id: 'p', title: 'Pack for Alibaug', done: 1, of: 4 };
    expect(top('19:00', { pack, task: { id: 'a', title: 'x', at: null, min: 10 } })).toMatchObject({ title: 'Pack for Alibaug', f: 0.25, act: 'done' });
    expect(top('19:00', { pack, task: { id: 'a', title: 'x', at: at('18:50'), min: 30 } })).toMatchObject({ title: 'x' });
  });
  it('asks for his hours until he has answered', () => {
    expect(top('10:00', { askHours: '9:00 to 2:00', task: { id: 'a', title: 'x', at: null, min: 10 } })).toMatchObject({ sub: 'Is this your day?', title: '9:00 to 2:00', act: 'yes' });
  });
  it('a date day comes before work, a morning without a plan before a task', () => {
    expect(top('10:00', { dateDay: { id: 'd', title: 'Day out' }, task: { id: 'a', title: 'x', at: null, min: 10 } })).toMatchObject({ kind: 'date', act: 'live' });
    expect(top('11:05', { unplanned: true, task: { id: 'a', title: 'x', at: null, min: 10 } })).toMatchObject({ sub: '2 minutes', title: 'Plan your day', act: 'plan' });
  });
  it('suggests a walk or his book when nothing is on now', () => {
    const task = { id: 'a', title: 'Pack', at: at('21:30'), min: 30 };
    expect(top('19:20', { walk: 1400, task })).toMatchObject({ sub: '1,400 steps to go', title: 'Evening walk' });
    expect(top('19:20', { walk: 1400, task: { ...task, at: null } }).id).toBe('a');
    expect(top('22:40', { read: { title: 'The Long Tide', done: 5, of: 10 }, late: true })).toMatchObject({ sub: '5 of 10 pages', f: 0.5, act: 'pages' });
  });
  it('is never empty', () => {
    expect(top('18:40', { allDone: true, doneToday: 5 })).toMatchObject({ sub: 'All done for today', title: 'Free evening', act: 'ideas' });
    expect(top('15:00', { allDone: true }).title).toBe('Free afternoon');
    expect(top('00:52', { late: true, doneToday: 5 })).toMatchObject({ sub: 'Five things today', title: 'Good night', act: 'close' });
    expect(top('00:52', { late: true, doneToday: 1 }).sub).toBe('One thing today');
  });
  it('late at night says good night first, when the next thing is for tomorrow', () => {
    const task = { id: 'a', title: 'Update the tracker', at: at('11:00') + 86400_000, min: 30 };
    const night = { late: true, doneToday: 5, task };
    expect(deckOf(base('00:52', { ...night, task: { ...task, at: at('11:00') } })).map((c) => c.id)).toEqual(['close', 'a']);
    expect(top('23:20', { ...night, task: { ...task, at: at('23:50') } }).id).toBe('a');
    expect(top('23:20', { ...night, task: { ...task, at: null } }).id).toBe('a');
    expect(top('23:20', { ...night, read: { title: 'The Long Tide', done: 5, of: 10 } }).id).toBe('read');
    expect(top('19:00', { ...night, late: false }).id).toBe('a');
  });
  it('after good night nothing asks for anything any more, unless he starts something again', () => {
    const more = { said: true, doneToday: 2, walk: 3800, task: { id: 'a', title: 'Film', at: null, min: 30 } };
    expect(top('23:20', more)).toMatchObject({ title: 'Good night', act: null });
    expect(top('23:20', { ...more, running: { id: 'a', title: 'Film', from: at('23:10'), planned: 20 } })).toMatchObject({ title: 'Film', act: 'done' });
    expect(top('10:00')).toMatchObject({ sub: 'Nothing planned yet', act: 'add' });
  });
});

describe('what comes after it', () => {
  const next = [{ id: 'l', kind: 'lunch', title: 'Lunch', time: '13:00' }, { id: 'c', kind: 'event', title: 'Client call', time: '14:00' }, { id: 't', kind: 'task', title: 'Read', time: null }] as const;
  it('peeks out behind it, two at most, never twice', () => {
    expect(deckOf(base('11:52', { task: { id: 'a', title: 'x', at: null, min: 5 }, next })).map((c) => c.id)).toEqual(['a', 'l', 'c']);
    expect(deckOf(base('13:10', { on: [{ id: 'l', kind: 'lunch', title: 'Lunch', from: at('13:00'), to: at('14:00') }], next })).map((c) => c.id)).toEqual(['l', 'c', 't']);
  });
  it('comes by time: a plan is not before lunch, and after midnight is behind the evening', () => {
    const t = (id: string, time: string | null, late = false): NextThing => ({ id, kind: 'task', title: id, time, late });
    expect(inOrder([t('gym', '17:30'), t('film', '00:30', true), t('x', null), t('lunch', '13:00'), t('y', null), t('pack', '21:30')], 0).map((n) => n.id)).toEqual(['lunch', 'gym', 'pack', 'film', 'x', 'y']);
  });
  it('the pages of tonight are a line too', () => {
    expect([readRow(0, 10), readRow(5, 10), readRow(9, 10)].map((r) => r.title)).toEqual(['Read 10 pages', 'Read 5 more pages', 'Read 1 more page']);
    expect(nextRows([readRow(0, 10)], 'a').map((r) => `${r.time} ${r.title}`)).toEqual(['Then Read 10 pages', 'Last Close the day']);
    expect(nextRows([readRow(0, 10)], 'read').map((r) => r.title)).toEqual(['Close the day']);
  });
  it('is two lines, and closing the day is the last', () => {
    expect(nextRows(next, 'a')).toEqual([{ id: 'l', time: '1:00 pm', title: 'Lunch' }, { id: 'c', time: '2:00 pm', title: 'Client call' }]);
    expect(nextRows(next, 'c').map((r) => r.time)).toEqual(['1:00 pm', 'Then']);
    expect(nextRows([], 'a')).toEqual([{ id: 'close', time: 'Last', title: 'Close the day' }]);
    expect(nextRows([], 'close')).toEqual([]);
  });
});

it('writes times and numbers as he would say them', () => {
  expect([spell(5), spell(60), spell(70)]).toEqual(['5 min', '1 hr', '1 hr 10']);
  expect([inWords(3), inWords(14)]).toEqual(['Three', '14']);
  expect([partOfDay(3), partOfDay(9), partOfDay(12), partOfDay(17)]).toEqual(['evening', 'morning', 'afternoon', 'evening']);
});
