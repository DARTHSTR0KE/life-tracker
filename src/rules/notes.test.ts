import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { habitPicture } from './notePicture';
import { habitWords, morningNotes, notesAhead, reminderNote, stepsWords, talkNote, watchAsks, type HabitLeft, type NotesInput } from './notes';
import { istAt } from './notify';

// Thursday 17 December 2026, the day of the design pages.
const D = '2026-12-17';
const t = (hm: string, day = D) => istAt(day, hm);
const min = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3));
const task = (o: object) => ({ id: 't', title: 'Edit the reel', status: 'open', plan_day: D, plan_time: '15:00', estimate_min: 90, step: { title: 'Open last week’s draft', first: true }, ...o }) as NotesInput['tasks'][number];
const plan = (o: Partial<NotesInput['plans'][number]>) => ({ id: 'p', title: 'Dinner', start_date: '2026-12-18', end_date: null, time: '20:00', place: null, kind: 'dinner', going_by: null, leave_at: '19:35', deleted_at: null, travel_min: 25, ...o }) as NotesInput['plans'][number];
const input = (o: Partial<NotesInput> = {}): NotesInput => ({
  now: t('12:00'), day: D, rule: 0, m: { start: min('10:00'), end: min('19:00'), share: 0.7, lunch: min('13:00'), events: [], off: false }, gaps: [], quiet: [{ from: t('02:00', '2026-12-18'), to: t('09:00', '2026-12-18') }], from: '09:30', inMeetings: false,
  tasks: [], running: null, plans: [], outings: [], events: [], active: null, ask: null, small: null, steps: { have: 10_000, goal: 10_000 }, walked: false, closeAt: null, habits: [], packMorning: null, wake: (d) => istAt(d, '09:00'), remindPlans: true, ...o,
});
const notes = (o: Partial<NotesInput>) => notesAhead(input(o));
/** Without the ones that are the watch's. */
const here = (o: Partial<NotesInput>) => notes(o).filter((n) => !n.only);
const hm = (ms: number) => new Date(ms + 330 * 60_000).toISOString().slice(11, 16);
const labels = (n: { buttons: { label: string }[] }) => n.buttons.map((b) => b.label);

describe('a task with a time', () => {
  it('ten minutes before and at the time, as one notification, with its first step and how long he kept for it', () => {
    const [n, then, ...rest] = notes({ tasks: [task({})] });
    expect(rest).toEqual([]);
    expect(n).toMatchObject({ at: t('14:50'), until: t('15:00'), clock: t('15:00'), title: 'Edit the reel in {left}', body: 'First step: open last week’s draft. 90 minutes.', target: 't' });
    expect(then).toMatchObject({ at: t('15:00'), clock: t('15:00'), title: 'Edit the reel, now', body: n.body, target: 't' });
    expect(then.tag).toBe(n.tag);
    expect(then.key).not.toBe(n.key);
    // He set the time himself: it is not one of the six.
    for (const x of [n, then]) expect([x.counts, ...labels(x)]).toEqual([false, 'Start now', 'Move 1 hour']);
  });
  it('says what it knows', () => {
    expect(notes({ tasks: [task({ step: null })] })[0].body).toBe('90 minutes.');
    expect(notes({ tasks: [task({ step: { title: 'PDF for Asha.', first: false }, estimate_min: null })] })[0].body).toBe('Next step: PDF for Asha.');
    expect(notes({ tasks: [task({ step: null, estimate_min: null })] })[0].body).toBe('You kept this time for it.');
  });
  it('not while its clock runs, not when it is done, and a new time is a new note', () => {
    expect(notes({ tasks: [task({})], running: 't' })).toEqual([]);
    expect(notes({ tasks: [task({ status: 'done' })] })).toEqual([]);
    const moved = notes({ tasks: [task({ plan_time: '16:00' })] });
    expect(moved.map((n) => hm(n.at))).toEqual(['15:50', '16:00']);
    expect(moved[0].key).not.toBe(notes({ tasks: [task({})] })[0].key);
    expect(moved[0].tag).toBe(notes({ tasks: [task({})] })[0].tag);
  });
  // The phone rings for what lies ahead, and at once for "now" up to five minutes late (NotesTest.kt).
  it.each([[12, ['14:50', '15:00']], [9, ['14:50', '15:00']], [1, ['14:50', '15:00']], [-3, ['15:00']], [-20, []]])('made %i minutes before its time', (before, want) => {
    expect(notes({ now: t('15:00') - before * 60_000, tasks: [task({})] }).map((n) => hm(n.at))).toEqual(want);
  });
  it('tomorrow’s are known too, for a phone that isn’t opened', () => {
    expect(notes({ tasks: [task({ plan_day: '2026-12-18' }), task({ id: 'x', plan_day: '2026-12-25' })] }).map((n) => n.at)).toEqual([t('14:50', '2026-12-18'), t('15:00', '2026-12-18')]);
  });
});

describe('when nothing may ring', () => {
  it('waits for the end of a meeting, or doesn’t come', () => {
    const m = { ...input().m, events: [{ title: 'Client call', from: min('14:30'), to: min('15:10') }] };
    expect(notes({ m, tasks: [task({})] }).map((n) => [hm(n.at), n.title])).toEqual([['15:10', 'Edit the reel, from 3:00 pm']]);
    // However long it was, and the next one straight after it too.
    const long = { ...m, events: [{ title: 'Client call', from: min('14:30'), to: min('16:00') }, { title: 'Review', from: min('16:00'), to: min('17:30') }] };
    expect(notes({ m: long, tasks: [task({})] })).toMatchObject([{ at: t('17:30'), until: t('17:50'), clock: t('15:00'), title: 'Edit the reel, from 3:00 pm' }]);
    expect(hm(notes({ m, tasks: [task({})], inMeetings: true })[0].at)).toBe('14:50');
  });
  it('“Keep reminding me”: three times more, ten minutes apart, as the same notification', () => {
    const all = notes({ tasks: [task({ remind_again: true })] });
    expect(all.map((n) => [hm(n.at), n.title])).toEqual([['14:50', 'Edit the reel in {left}'], ['15:00', 'Edit the reel, now'], ['15:10', 'Edit the reel, from 3:00 pm'], ['15:20', 'Edit the reel, from 3:00 pm'], ['15:30', 'Edit the reel, from 3:00 pm']]);
    expect([new Set(all.map((n) => n.tag)).size, new Set(all.map((n) => n.key)).size]).toEqual([1, 5]);
  });
  it('never before 9:30, not while he sleeps', () => {
    expect(notes({ now: t('07:00'), tasks: [task({ plan_time: '09:20' })] }).map((n) => hm(n.at))).toEqual(['09:30']);
    expect(notes({ tasks: [task({ plan_day: '2026-12-18', plan_time: '03:00' })] })).toEqual([]);
  });
});

describe('how it is going', () => {
  it('the question with its answers', () => {
    const [n] = notes({ tasks: [task({ plan_time: null })], ask: { why: 'round', at: t('16:10'), id: 't', body: '25 minutes on the reel.' } });
    expect([n.title, n.body, ...labels(n)]).toEqual(['How’s it going?', '25 minutes on the reel.', '+15 min', 'Done', 'Stuck']);
    // He started that clock himself: it is not one of the six.
    expect(n.counts).toBe(false);
  });
  it('something it holds', () => {
    const [n] = notes({ tasks: [task({ plan_time: null })], ask: { why: 'held', at: t('16:10'), id: 't', body: 'You were at: the second half.' } });
    expect([n.title, n.body, ...labels(n)]).toEqual(['Back to “Edit the reel”?', 'You were at: the second half.', 'Get back in', 'Later']);
  });
  it('after a quiet hour there is no task to be stuck on', () => {
    const [n] = notes({ ask: { why: 'quiet', at: t('16:10'), id: null, body: 'A quiet hour.' } });
    expect([n.counts, ...labels(n)]).toEqual([true, 'Good', 'What fits now?']);
  });
  it('the watch asks at its time; the phone has the same question for when it can’t', () => {
    const ask = { why: 'round' as const, at: t('16:10'), id: 't', body: '25 minutes on the reel.' };
    const all = notes({ tasks: [task({ plan_time: null })], ask: { ...ask, at: t('16:12') }, askWatch: ask });
    expect(all.map((n) => [hm(n.at), n.only])).toEqual([['16:10', 'watch'], ['16:12', undefined]]);
    expect(all[0].tag).toBe(all[1].tag);
    const [w] = watchAsks({ ask: { ...ask, title: 'Edit the reel' }, notes: all, other: null, on: { ask: true, leave: true, clock: true, tasks: true, meetings: true }, now: t('12:00') });
    expect(w.key).toBe(all[0].key);
  });
});

describe('meetings', () => {
  it('one with a way to get there: "Time to leave" when it begins, also out of another one, and nothing five minutes before', () => {
    const gym = { ...meet({ title: 'Gym' }), way: 30 };
    const long = meet({ id: 'cal:0', key: 'x', title: 'Long call', from: t('14:00'), to: t('15:15') });
    const [n] = notes({ meetings: [long, gym] }).filter((x) => x.name === 'Gym');
    expect(n).toMatchObject({ kind: 'meeting', at: t('14:30'), clock: t('15:00'), title: 'Time to leave', body: 'Gym at 3:00 pm. 30 minutes to get there.' });
    expect(labels(n)).toEqual(['On my way']);
    const asks = watchAsks({ ask: null, notes: notes({ meetings: [gym] }), other: null, on: { ask: true, leave: true, clock: true, tasks: true, meetings: true }, now: t('12:00') });
    expect(asks).toMatchObject([{ key: n.key, kind: 'leave', at: t('14:30'), line: 'Gym at 3:00 pm', to: 'Gym', start: t('15:00') }]);
  });
  const meet = (o: object = {}) => ({ id: 'cal:1', key: 'review@1', title: 'Design review', from: t('15:00'), to: t('15:30'), ...o });
  it('five minutes before, with its times, and never one of the six', () => {
    expect(notes({ meetings: [meet()] })).toMatchObject([{ kind: 'meeting', at: t('14:55'), until: t('15:10'), clock: t('15:00'), title: 'Design review in {left}', body: '3:00 to 3:30 pm.', target: 'cal:1', counts: false, name: 'Design review' }]);
    expect(labels(notes({ meetings: [meet()] })[0])).toEqual(['I’m there']);
  });
  it('not while he is in the one before it that ends later, and not while he sleeps', () => {
    expect(notes({ meetings: [meet(), meet({ id: 'cal:0', key: 'x', title: 'Long call', from: t('14:00'), to: t('15:15') })] }).map((n) => n.name)).toEqual(['Long call']);
    // One that ends as the next begins is no reason.
    expect(notes({ meetings: [meet(), meet({ id: 'cal:0', key: 'x', title: 'Call', from: t('14:00'), to: t('15:00') })] }).map((n) => n.name)).toEqual(['Call', 'Design review']);
    expect(notes({ meetings: [meet({ from: t('03:00', '2026-12-18'), to: t('04:00', '2026-12-18') })] })).toEqual([]);
  });
  it('on the watch with its name and its beginning', () => {
    const run = (meetings: boolean) => watchAsks({ ask: null, notes: notes({ meetings: [meet()] }), other: null, on: { ask: true, leave: true, clock: true, tasks: true, meetings }, now: t('12:00') });
    expect(run(true)).toMatchObject([{ kind: 'meeting', at: t('14:55'), line: 'Design review', target: 'cal:1', start: t('15:00') }]);
    expect(run(false)).toEqual([]);
  });
});

describe('a call that ran over', () => {
  const call = (o: object = {}) => ({ id: 'c', title: 'Client call', start_date: D, end_date: null, time: '14:00', end_time: '14:45', kind: 'other', deleted_at: null, event: true, ...o }) as unknown as NotesInput['events'][number];
  it('ten minutes after it should have ended, with nothing done since', () => {
    const [n] = notes({ events: [call()] });
    expect([hm(n.at), n.title, n.body, ...labels(n)]).toEqual(['14:55', 'Still on the client call?', 'It was meant to end at 2:45 pm.', 'It’s over', '30 more minutes']);
    expect(notes({ now: t('14:50'), events: [call()], active: t('14:47') })).toEqual([]);
  });
  it('not when the next one has begun, and not for a whole afternoon', () => {
    expect(notes({ events: [call(), call({ id: 'd', title: 'Review', time: '14:45', end_time: '15:30' })] }).map((n) => n.target)).toEqual(['d']);
    expect(notes({ events: [call({ end_time: '18:30' })] })).toEqual([]);
  });
});

describe('a gap', () => {
  const m = { ...input().m, events: [{ title: 'Client call', from: min('15:00'), to: min('16:30') }] };
  const small = { id: 's', title: 'Cancel the gym trial', min: 10 };
  it('something small that waited longest', () => {
    const [n] = notes({ m, gaps: [{ from: min('16:30'), to: min('17:30') }], small });
    expect([hm(n.at), n.title, n.body, ...labels(n)]).toEqual(['16:35', 'Free until 5:30 pm', 'Cancel the gym trial takes 10 minutes.', 'Do it now', 'Tomorrow']);
  });
  it('not for ten free minutes, a free morning, or a day off', () => {
    expect(notes({ m, gaps: [{ from: min('16:30'), to: min('16:45') }], small })).toEqual([]);
    expect(notes({ m, gaps: [{ from: min('10:00'), to: min('15:00') }], small })).toEqual([]);
    expect(notes({ m: { ...m, off: true }, gaps: [{ from: min('16:30'), to: min('17:30') }], small })).toEqual([]);
  });
});

describe('steps', () => {
  it('in the evening, in a window that is long enough', () => {
    const m = { ...input().m, events: [{ title: 'Dinner', from: min('20:30'), to: min('22:00') }] };
    const [n] = notes({ m, steps: { have: 8600, goal: 10_000 } });
    expect([hm(n.at), n.title, n.body, ...labels(n)]).toEqual(['19:00', '{n} steps to go', 'A {m} minute walk does it, with time to spare before dinner.', 'I’m walking']);
    expect(stepsWords(1400, 'Dinner')).toEqual({ title: '1,400 steps to go', body: 'A 15 minute walk does it, with time to spare before dinner.' });
  });
  it('not when it is far, nearly there, or he has gone already', () => {
    expect(notes({ steps: { have: 2000, goal: 10_000 } })).toEqual([]);
    expect(notes({ steps: { have: 9700, goal: 10_000 } })).toEqual([]);
    expect(notes({ steps: { have: 8600, goal: 10_000 }, walked: true })).toEqual([]);
  });
});

describe('plans', () => {
  it('and at the minute he leaves, which is the watch’s', () => {
    const list = notes({ now: t('12:00', '2026-12-18'), day: '2026-12-18', plans: [plan({})] });
    expect(list.map((n) => [hm(n.at), n.title, n.only])).toEqual([['19:20', 'Leave in {left}', undefined], ['19:35', 'Leave now', 'watch']]);
    expect(list[1].tag).toBe(list[0].key);
  });
  it('15 minutes before he leaves, whatever else is on, and not one of his six', () => {
    const list = here({ now: t('12:00', '2026-12-18'), day: '2026-12-18', plans: [plan({})], quiet: [{ from: t('19:00', '2026-12-18'), to: t('23:00', '2026-12-18') }] });
    expect(list).toHaveLength(1);
    expect([hm(list[0].at), list[0].title, list[0].body, list[0].counts, ...labels(list[0])]).toEqual(['19:20', 'Leave in {left}', 'Dinner is 25 minutes away.', false, 'On my way']);
  });
  it('the day before: when to leave the house', () => {
    const [n] = here({ plans: [plan({ title: 'Day out', start_date: '2026-12-19', leave_at: '10:20', time: '11:00' })] });
    expect([n.at, n.title, n.body, ...labels(n)]).toEqual([t('18:00', '2026-12-18'), 'Day out on Saturday', 'Leave the house at 10:20 am.', 'Got it']);
  });
  it('before a trip only the bag, and once more in the morning if he said so', () => {
    const trip = plan({ title: 'Alibaug', kind: 'trip', start_date: '2026-12-19', end_date: '2026-12-20', leave_at: '10:20', time: '11:00', bag: Array.from({ length: 9 }, (_, i) => ({ done: i === 0 })) });
    const [n, ...rest] = here({ plans: [trip] });
    expect([n.at, n.title, n.body, ...labels(n)]).toEqual([t('18:40', '2026-12-18'), 'Pack for Alibaug tonight?', 'Eight things on the list. You leave at 10:20 am on Saturday.', 'Tonight', 'Tomorrow']);
    expect(rest.map((x) => x.kind)).toEqual(['leave']);
    expect(here({ plans: [trip], packMorning: 'p' }).map((x) => [x.kind, hm(x.at)])).toEqual([['pack', '18:40'], ['pack', '08:50'], ['leave', '10:05']]);
    expect(here({ plans: [plan({ ...trip, bag: [{ done: true }] })] }).map((x) => x.kind)).toEqual(['eve', 'leave']);
  });
  it('on his way already, or switched off: nothing', () => {
    expect(here({ now: t('12:00', '2026-12-18'), day: '2026-12-18', plans: [plan({ left_at: new Date(t('19:10', '2026-12-18')).toISOString() })] })).toEqual([]);
    expect(here({ plans: [plan({})], remindPlans: false })).toEqual([]);
  });
  it('a date day with a way to get there', () => {
    const list = here({ outings: [{ id: 'd', title: 'Day out', day: '2026-12-19', at: t('11:00', '2026-12-19'), leave: t('10:20', '2026-12-19'), travel: 30 }] });
    expect(list.map((n) => [n.kind, n.title, n.body])).toEqual([['eve', 'Day out on Saturday', 'Leave the house at 10:20 am.'], ['leave', 'Leave in {left}', 'Day out is 30 minutes away.']]);
  });
});

const H: Record<string, HabitLeft> = { pushups: { id: 'pushups', label: 'Push-ups', min: 3 }, plank: { id: 'plank', label: 'Plank', min: 1 }, read: { id: 'read', label: 'Read', min: 12 }, walk: { id: 'walk', label: 'Walk', min: 30 } };
describe('what the watch says by itself', () => {
  const on = { ask: true, leave: true, clock: true, tasks: true, meetings: true };
  const list = notes({ now: t('08:00', '2026-12-19'), day: '2026-12-19', plans: [plan({ title: 'Alibaug', kind: 'trip', going_by: 'ferry', start_date: '2026-12-19', end_date: '2026-12-20', leave_at: '10:20', time: '11:00', bag: [{ done: true }] })] });
  const run = (o: Partial<Parameters<typeof watchAsks>[0]> = {}) => watchAsks({ ask: null, notes: list, other: null, on, now: t('08:00', '2026-12-19'), ...o });
  it('leaving, at the minute he leaves', () => {
    expect(run()).toMatchObject([{ kind: 'leave', at: t('10:20', '2026-12-19'), line: 'Ferry at 11:00 am', to: 'the ferry', start: t('11:00', '2026-12-19'), target: 'p' }]);
    expect(run({ on: { ...on, leave: false } })).toEqual([]);
  });
  it('a task with a time, both times, unless he wants that only on the phone', () => {
    const list = notes({ tasks: [task({ title: 'Call the bank' })] });
    expect(run({ now: t('12:00'), notes: list })).toMatchObject([
      { kind: 'task', at: t('14:50'), until: t('15:00'), start: t('15:00'), line: 'Call the bank', target: 't' },
      { kind: 'task', at: t('15:00'), until: t('15:20'), start: t('15:00'), line: 'Call the bank', target: 't' },
    ]);
    expect(run({ now: t('12:00'), notes: list, on: { ...on, tasks: false } })).toEqual([]);
  });
  it('the mentor’s question without waiting, and the other clocks only when he wants them', () => {
    const at = t('09:00', '2026-12-19');
    const ask = { why: 'round' as const, at, id: 'r', title: 'Annual report' };
    expect(run({ notes: [], ask })).toMatchObject([{ kind: 'ask', at, target: 'r' }]);
    expect(run({ notes: [], ask: { ...ask, why: 'held' } })[0].kind).toBe('held');
    expect(run({ notes: [], ask, on: { ...on, ask: false } })).toEqual([]);
    const other = { id: 'f', line: '20 min of reading', end: at };
    expect(run({ notes: [], other })).toMatchObject([{ kind: 'clock', at, line: '20 min of reading' }]);
    expect(run({ notes: [], other, on: { ...on, clock: false } })).toEqual([]);
  });
});

it('a film in his plans: the watch asks at its time, for a quarter of an hour, and not when he wants no questions there', () => {
  const films = [{ id: 'p', t: 'The night film', at: t('19:00') }];
  const run = (now: string, ask = true) => watchAsks({ ask: null, notes: [], other: null, films, on: { ask, leave: true, clock: true, tasks: true, meetings: true }, now: t(now) });
  expect(run('18:00')).toEqual([{ key: `film:p:${t('19:00')}`, kind: 'film', at: t('19:00'), until: t('19:15'), line: 'The night film, 7:00 pm', target: 'p', start: t('19:00') }]);
  expect(run('19:16')).toEqual([]);
  expect(run('18:00', false)).toEqual([]);
});

describe('habits before the day closes', () => {
  const at = (habits: HabitLeft[], close = '22:15', o: Partial<NotesInput> = {}) => notes({ closeAt: t(close), habits, ...o })[0];
  it('45 minutes before, with how long both take', () => {
    const n = at([H.pushups, H.plank]);
    expect([hm(n.at), n.title, n.body, ...labels(n)]).toEqual(['21:30', 'Two habits left', 'Plank and push-ups. Four minutes for both.', 'Start both', 'Skip today']);
    expect(n.buttons[0].route).toBe('/?habits=plank,pushups');
    expect([n.until, n.closes]).toEqual([t('22:15'), t('22:15')]);
  });
  it('offers only what still fits, and starts only that', () => {
    const n = at([H.read, { ...H.walk, min: 60 }]);
    expect([n.title, n.body, n.buttons[0]]).toEqual(['One habit still fits', 'Read. Twelve minutes. The rest can wait until tomorrow.', { act: 'open', label: 'Start', route: '/?habits=read' }]);
    // Together they are too long.
    expect(habitWords([{ ...H.read, min: 20 }, { ...H.walk, min: 30 }], 45)!.start).toEqual(['read']);
    // It rings late: less room.
    expect(habitWords([H.pushups, H.read], 10)!.start).toEqual(['pushups']);
  });
  it('never offers more than 45 minutes, nor more than two', () => {
    const mins = [1, 3, 12, 20, 30, 44, 45, 46, 60, 120];
    for (const a of mins) for (const b of mins) for (const c of mins) for (const room of [0, 5, 30, 45, 90]) {
      const w = habitWords([{ ...H.walk, min: a }, { ...H.read, min: b }, { ...H.pushups, min: c }], room);
      const sum = [a, b, c].sort((x, y) => x - y).slice(0, w?.start.length ?? 0).reduce((x, y) => x + y, 0);
      expect(sum).toBeLessThanOrEqual(Math.min(45, room));
      expect(w?.start.length ?? 0).toBeLessThanOrEqual(2);
      if (!w) expect(Math.min(a, b, c)).toBeGreaterThan(Math.min(45, room));
    }
    expect(at([{ ...H.walk, min: 60 }]).title).toBe('');
  });
});

describe('reminders with a time of their own', () => {
  it('get their buttons', () => {
    const r = { key: 'k', kind: 'reminder' as const, at: 1, title: 'a', body: 'b', route: '/us/plan/d' };
    expect(labels(reminderNote(r))).toEqual(['Open the plan', 'Got it']);
    expect(labels(reminderNote({ ...r, kind: 'bedtime', route: '/goodnight' }))).toEqual(['Goodnight', 'Not yet']);
    expect(labels(reminderNote({ ...r, route: '/' }))).toEqual(['Got it']);
  });
});

describe('what he tries this week', () => {
  const day = (o: object = {}) => ({ day: D, wake: t('09:00'), tasks: [{ title: 'Annual report', time: '11:00' }, { title: 'Call the bank', time: null }], off: false, ...o });
  const morning = (o: object = {}) => morningNotes({ now: t('08:00'), days: [day()], threeOut: true, own: [], ...o } as Parameters<typeof morningNotes>[0]);
  it('says his three things half an hour after he is up', () => {
    expect(morning()).toEqual([expect.objectContaining({ kind: 'today', at: t('09:30'), title: 'Two things today', body: '11:00 am Annual report.\nCall the bank.', counts: false })]);
    expect(morning({ days: [day({ tasks: [{ title: 'Annual report', time: null }] })] })[0].title).toBe('One thing today');
    expect(morning({ days: [day({ tasks: ['a', 'b', 'c', 'd'].map((title) => ({ title, time: null })) })] })[0]).toMatchObject({ title: 'Three things today', body: 'A.\nB.\nC.'.toLowerCase() });
  });
  it('without any it offers to pick them, but not on a day off', () => {
    expect(morning({ days: [day({ tasks: [] })] })[0]).toMatchObject({ title: 'Three things today?', route: '/plan' });
    expect(morning({ days: [day({ tasks: [], off: true })] })).toEqual([]);
  });
  it('his own line comes along, or alone', () => {
    expect(morning({ own: ['phone in the other room'] })[0].body).toContain('Phone in the other room.');
    expect(morning({ threeOut: false, own: ['phone in the other room'] })[0]).toMatchObject({ title: 'You wanted to try this', body: 'Phone in the other room.' });
    expect(morning({ threeOut: false })).toEqual([]);
  });
  it('is gone four hours later', () => {
    expect(morning({ now: t('13:31') })).toEqual([]);
    expect(morning({ now: t('13:29') })).toHaveLength(1);
  });
  it('the talk has two answers, and never counts as a question', () => {
    const n = talkNote(D, t('18:30'), 'Sunday, five minutes', 'Eleven things slipped this week.');
    expect(labels(n)).toEqual(['Five minutes', 'Not today']);
    expect(n).toMatchObject({ route: '/why', target: D, counts: false, until: t('22:30') });
  });
});

/** The phone puts these together itself (android/app/src/test/…/NotesTest.kt). UPDATE_WIDGET_FIXTURES=1 rewrites it. */
const PATH = 'android/app/src/test/resources/notes.json';
describe('the words the phone says by itself', () => {
  it('are the same there', () => {
    const cases = [
      ...[[H.pushups, H.plank], [H.walk], [H.read, H.walk], [H.plank], [], [H.pushups, H.plank, H.read]].map((habits) => ({ habits, room: 45, says: habitWords(habits, 45) })),
      { habits: [H.read, { ...H.walk, min: 60 }], room: 45, says: habitWords([H.read, { ...H.walk, min: 60 }], 45) },
      { habits: [{ ...H.walk, min: 60 }], room: 45, says: habitWords([{ ...H.walk, min: 60 }], 45) },
      { habits: [H.pushups, H.read], room: 10, says: habitWords([H.pushups, H.read], 10) },
      ...['read', 'pushups', 'plank', 'walk'].map((of) => ({ of, pic: habitPicture(of) })),
      ...[500, 1400, 1501, 4000].map((left) => ({ left, says: stepsWords(left, 'Dinner') })),
    ];
    const text = JSON.stringify(cases, null, 2) + '\n';
    if (process.env.UPDATE_WIDGET_FIXTURES || !existsSync(PATH)) writeFileSync(PATH, text);
    expect(readFileSync(PATH, 'utf8')).toBe(text);
  });
});

describe('new chapters', () => {
  const one = { day: D, ids: ['f'], title: 'Chapter 214 is out', body: 'The Last Ferryman. About five minutes.', at: t('19:30'), until: t('02:00', '2026-12-18') };
  it('one note in the evening, with the way to it', () => {
    const [n, ...rest] = notes({ news: [one] });
    expect(rest).toEqual([]);
    expect([hm(n.at), n.title, n.body, n.route, n.counts, ...labels(n)]).toEqual(['19:30', 'Chapter 214 is out', 'The Last Ferryman. About five minutes.', '/shelf/comic/f', true, 'Read it', 'Later']);
    expect(n.buttons[0].route).toBe('/shelf/comic/f');
  });
  it('several: the list, and one key for the day, so it rings once', () => {
    const [n] = notes({ news: [{ ...one, ids: ['f', 'k'], title: 'Two new chapters' }] });
    expect([n.route, n.key]).toEqual(['/shelf/all?kind=comics', `chapters:${D}`]);
    expect(n.key).toBe(notes({ news: [one] })[0].key);
  });
  it('not in a film, not while he sleeps, not when the evening is over', () => {
    expect(hm(notes({ news: [one], quiet: [{ from: t('19:00'), to: t('21:15') }] })[0].at)).toBe('21:15');
    expect(notes({ news: [one], quiet: [{ from: t('19:00'), to: t('09:00', '2026-12-18') }] })).toEqual([]);
    expect(notes({ now: t('03:00', '2026-12-18'), news: [one] })).toEqual([]);
  });
});

describe('a gap without a small task', () => {
  const m = { ...input().m, events: [{ title: 'Client call', from: min('15:30'), to: min('16:30') }] };
  const chapter = { id: 'f', line: 'Chapter 214 of The Last Ferryman takes about five minutes.', min: 5 };
  it('offers one chapter; a task goes first', () => {
    const [n] = notes({ m, gaps: [{ from: min('16:30'), to: min('17:30') }], chapter });
    expect([n.title, n.body, n.route, ...labels(n)]).toEqual(['Free until 5:30 pm', chapter.line, '/shelf/comic/f', 'Read it', 'Not now']);
    expect(notes({ m, gaps: [{ from: min('16:30'), to: min('17:30') }], chapter, small: { id: 's', title: 'Send the bill', min: 10 } })[0].target).toBe('s');
  });
});
