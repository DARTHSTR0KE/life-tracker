import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import type { RemoteAnswer } from '../rules/remoteAnswer';
import { listOf } from '../rules/remoteAnswer';
import { getSettings, now, pointsBalance, setClock, updateSettings } from './base';
import { ensureSeeded } from './base';
import { addBook, setPage } from './booksRepo';
import { startReadClock } from './clocksRepo';
import { db, type Row } from './db';
import { factOf, setHeart } from './factsRepo';
import { addGame, play, playOn, stopSession } from './gamesRepo';
import { updateHabits } from './habitsRepo';
import { holdTask, takeBack } from './mentorRepo';
import { giveTimes, sayGoodnight, slipOfNight, slipToAsk } from './nightRepo';
import { forgotOn, REMOTE_TARGET } from './remoteActions';
import { slippedOnce } from './slipped.fixture';
import { addSpecialDay, startLive } from './specialDaysRepo';
import { addTask, completeTask, finishFocus, startFocus } from './tasksRepo';
import { todayTasks } from '../rules/route';
import { applyWidgetActions } from './widgetActions';

// Tuesday 22 December 2026. He works 11 to 20, sleeps at 02:00, and is up at 09:00.
const D = '2026-12-22';
const NEXT = '2026-12-23';
const at = (hm: string, day = D) => new Date(`${day}T${hm}:00+05:30`);
const ms = (hm: string, day = D) => at(hm, day).getTime();
let current = at('14:00');
setClock(() => current);

let n = 0;
type Said = [RemoteAnswer, Date];
/** As it comes from the watch: a queue of answers, each with its name and its time. `heard`: when the app reads them. */
async function fromWatch(said: Said[], heard?: Date, twice = false) {
  const rows = said.map(([a, ts]) => ({ id: `w${n++}`, type: 'note', target: REMOTE_TARGET + JSON.stringify({ i: `i${n}`, ...a }), day: D, ts: ts.getTime() }));
  current = heard ?? said.at(-1)![1];
  await applyWidgetActions(rows);
  // The same ones once more, under other names in the queue: sent again after a restart.
  if (twice) await applyWidgetActions(rows.map((r) => ({ ...r, id: `again-${r.id}` })));
}

const TABLES = ['tasks', 'task_steps', 'focus_sessions', 'game_sessions', 'games', 'books', 'reading_logs', 'habit_days', 'ledger', 'day_facts', 'slips', 'special_days', 'brain_dump', 'inventory', 'achievements'] as const;
/** Everything that is saved, without the names and times the rows get by themselves. */
async function saved() {
  const out: Record<string, unknown> = {};
  const names = new Map<string, string>();
  const plain = (v: unknown): unknown => {
    if (typeof v !== 'string') return Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'updated_at' && k !== 'field_at').map(([k, x]) => [k, plain(x)])) : v;
    let s = v;
    for (const [id, name] of names) s = s.split(id).join(name);
    return s;
  };
  for (const t of ['tasks', 'games', 'books', 'special_days', 'slips'] as const) for (const r of await db[t].toArray()) names.set(r.id, `<${r.title}>`);
  for (const t of TABLES) {
    const rows = (await db.table(t).toArray()) as (Row & Record<string, unknown>)[];
    out[t] = rows
      .map(({ id: _id, created_at: _c, updated_at: _u, sort_order: _s, _dirty: _d, ts: _t, field_at: _f, ...rest }) => plain(rest))
      .map((r) => JSON.stringify(r, Object.keys(r as object).sort()))
      .sort();
  }
  const { reading, ...settings } = await getSettings();
  return { ...out, points: await pointsBalance(), settings: plain({ ...settings, playLimit: settings.playLimit && settings.playLimit.at }), reading: reading && plain(reading.book) };
}

let ids: { report: string; printer: string; game: string; book: string } = { report: '', printer: '', game: '', book: '' };
async function begin() {
  current = at('10:00');
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeeded();
  await updateSettings({ myDay: { wake: '09:00', sleep: '02:00', work: { start: '11:00', end: '20:00' }, workDays: [1, 2, 3, 4, 5], weekend: 'game' } });
  const task = (title: string, min: number) => addTask({ title, list: 'work', quadrant: min > 15 ? 1 : 3, steps: [], estimate_min: min, due_date: null, plan_day: D });
  const report = await task('Annual report', 60);
  await slippedOnce(report, '2026-12-19');
  ids = { report: report.id, printer: (await task('Reply to the printer', 10)).id, game: '', book: '' };
  ids.game = (await addGame({ title: 'Harbour Lights', status: 'playing' } as never)).id;
  ids.book = (await addBook({ title: 'The Blue Door', pages_total: 320, status: 'reading' } as never)).id;
  await db.books.update(ids.book, { current_page: 84 });
}
beforeEach(begin);

/** The same evening twice: on the watch, and with taps in the app at the same moments. */
async function same(watch: () => Said[], app: () => Promise<void>, heard?: Date) {
  await fromWatch(watch(), heard);
  const one = await saved();
  await begin();
  await app();
  if (heard) current = heard;
  expect(one).toEqual(await saved());
  // And once more, sent twice and heard hours later.
  await begin();
  await fromWatch(watch(), heard ?? new Date(watch().at(-1)![1].getTime() + 90 * 60_000), true);
  return one;
}
const tap = async (hm: string | Date, go: () => Promise<unknown>) => {
  current = typeof hm === 'string' ? at(hm) : hm;
  await go();
};

describe('the ten moments, each as in the app', () => {
  it('1. a game: play, a time to stop, 15 more minutes, stop', async () => {
    const one = await same(
      () => [
        [{ a: 'start', k: 'game', run: 'g1', id: ids.game, from: ms('21:10'), limit: null }, at('21:10')],
        [{ a: 'limit', run: 'g1', at: ms('21:45') }, at('21:12')],
        [{ a: 'limit', run: 'g1', at: ms('22:00') }, at('21:45')],
        [{ a: 'stop', k: 'game', run: 'g1', to: ms('21:58') }, at('21:58')],
      ],
      async () => {
        await tap('21:10', () => play(ids.game, 0));
        await updateSettings({ playMin: 60 });
        await tap('21:45', () => playOn(15));
        await tap('21:58', () => stopSession());
      },
    );
    expect(JSON.stringify(one)).toContain('\\"minutes\\":48');
    expect(await db.game_sessions.toArray()).toMatchObject([{ id: 'g1', minutes: 48, ended_at: at('21:58').toISOString() }]);
    expect((await db.games.get(ids.game))!.hours_logged).toBeCloseTo(0.8, 1);
  });
  it('2. a book: the page he is on, with its points', async () => {
    await same(
      () => [
        [{ a: 'start', k: 'read', run: 'r1', id: ids.book, from: ms('22:30') }, at('22:30')],
        [{ a: 'stop', k: 'read', run: 'r1', to: ms('23:05') }, at('23:05')],
        [{ a: 'pages', id: ids.book, page: 96 }, at('23:05')],
      ],
      async () => {
        await tap('22:30', () => startReadClock(ids.book, 20));
        await tap('23:05', () => updateSettings({ reading: null }));
        await setPage(ids.book, 96);
      },
    );
    expect((await db.books.get(ids.book))!.current_page).toBe(96);
    expect((await db.habit_days.where('day').equals(D).first())!.pages_read).toBe(12);
  });
  it('2b. after midnight the pages are still that evening’s', async () => {
    await fromWatch([[{ a: 'pages', id: ids.book, page: 95 }, at('00:40', NEXT)]]);
    expect((await db.habit_days.where('day').equals(D).first())!.pages_read).toBe(11);
  });
  it('3. a film night of his: started, paused, over, and how it was', async () => {
    const night = () => addSpecialDay({ kind: 'movie_night', title: 'Movie night', date: D, time: '21:30' } as never);
    const id = (await night()).id;
    await fromWatch([[{ a: 'start', k: 'film', run: 'f1', id, t: 'Movie night', from: ms('21:35'), min: 134 }, at('21:35')]]);
    expect(await db.special_days.get(id)).toMatchObject({ started_at: at('21:35').toISOString() });
    expect((await getSettings()).outing).toMatchObject({ k: 'film', run: 'f1', min: 134 });
    await fromWatch([[{ a: 'pause', k: 'film', run: 'f1' }, at('22:00')]]);
    expect((await getSettings()).film).toEqual({ id, pausedAt: at('22:00').toISOString(), lostMin: 0 });
    await fromWatch([[{ a: 'start', k: 'film', run: 'f1', id, t: 'Movie night', from: ms('21:45'), min: 134 }, at('22:10')]]);
    expect((await getSettings()).film).toEqual({ id, pausedAt: null, lostMin: 10 });
    await fromWatch([[{ a: 'stop', k: 'film', run: 'f1', to: ms('23:59') }, at('23:59')], [{ a: 'rate', run: 'f1', t: 'Movie night', from: ms('21:35'), min: 134, n: 4 }, at('23:59')]]);
    const s = await getSettings();
    expect([s.outing, s.film, s.liveEnded]).toEqual([null, null, { id, day: D }]);
    expect(listOf(await factOf(D, 'film'))).toEqual([{ id: 'f1', t: 'Movie night', from: ms('21:35'), min: 134, n: 4 }]);
    // The same as Start and End on its page.
    await begin();
    const again = (await night()).id;
    await tap('21:35', () => startLive(again));
    expect((await db.special_days.get(again))!.started_at).toBe(at('21:35').toISOString());
  });
  it('4. Keep this: the minute, and then what he said about it', async () => {
    const both: Said[] = [[{ a: 'moment', id: 'm1', at: ms('17:45') }, at('17:45')], [{ a: 'moment', id: 'm1', at: ms('17:45'), w: 'The dog stole Ar’s ice cream' }, at('17:46')], [{ a: 'moment', id: 'm2', at: ms('18:30') }, at('18:30')]];
    await fromWatch(both, at('19:00'), true);
    expect(listOf(await factOf(D, 'moment'))).toEqual([{ id: 'm1', at: ms('17:45'), w: 'The dog stole Ar’s ice cream' }, { id: 'm2', at: ms('18:30') }]);
  });
  it('5. a thought: his own day by the rules of Quick add, a chosen day, or To sort', async () => {
    const say = (id: string, t: string, day: string | null, set = false): Said => [{ a: 'task', id, t, day, said: true, set }, at('18:20')];
    await fromWatch([say('t1', 'Call the plumber on Monday', '2026-12-28'), say('t2', 'Call the plumber on Monday', '2026-12-24', true), say('t3', 'Buy a new lamp', null), say('t4', 'Order the present today at 9 pm ~5 min', D)], at('20:30'), true);
    expect(await db.tasks.bulkGet(['t1', 't2', 't4'])).toMatchObject([
      { title: 'Call the plumber', plan_day: '2026-12-28', plan_time: null, quadrant: 2 },
      { title: 'Call the plumber', plan_day: '2026-12-24', quadrant: 2 },
      { title: 'Order the present', plan_day: D, plan_time: '21:00', estimate_min: 5, quadrant: 3 },
    ]);
    expect(await db.tasks.get('t3')).toBeUndefined();
    expect((await db.brain_dump.toArray()).map((x) => x.text)).toEqual(['Buy a new lamp']);
  });
  it('5b. thirty others keep nothing out', async () => {
    for (let k = 0; k < 30; k++) await addTask({ title: `Small ${k}`, list: 'personal', quadrant: 3, steps: [], estimate_min: 5, due_date: null, plan_day: D });
    await fromWatch([[{ a: 'task', id: 'x', t: 'One more ~5 min', day: D, said: true }, at('20:45')]]);
    expect(await db.tasks.get('x')).toMatchObject({ title: 'One more', plan_day: D, quadrant: 3 });
  });
  it('6. my day: start a task, done, with its points', async () => {
    await same(
      () => [
        [{ a: 'start', k: 'work', run: 'w1', id: ids.printer, from: ms('14:05'), min: 10 }, at('14:05')],
        [{ a: 'done', id: ids.printer }, at('14:12')],
      ],
      async () => {
        await tap('14:05', () => startFocus(ids.printer, 10));
        await tap('14:12', () => completeTask(ids.printer));
      },
    );
    expect(await db.tasks.get(ids.printer)).toMatchObject({ status: 'done', completed_at: at('14:12').toISOString(), actual_min: 7 });
  });
  it('6b. a call becomes a task of its own; the call stays where it is', async () => {
    const e = { id: 'e1', calendar: 'c', calendar_name: 'me@work.example', colour: null, title: 'Client call', starts_at: at('14:30').toISOString(), ends_at: at('15:15').toISOString(), all_day: false, place: null };
    await db.calendar_events.bulkAdd([e, { ...e, id: 'e2', title: 'Send the cut list', starts_at: at('17:00').toISOString(), ends_at: at('17:15').toISOString() }]);
    await fromWatch([
      [{ a: 'task', id: 'a', t: 'Get ready for the client call', day: D, time: '14:05', min: 20, ev: 'e1' }, at('14:05')],
      [{ a: 'start', k: 'work', run: 'w2', id: 'a', from: ms('14:05'), min: 20 }, at('14:05')],
      [{ a: 'task', id: 'b', t: 'Send the cut list', day: D, time: '15:15', min: 15, ev: 'e2' }, at('14:06')],
    ]);
    expect(await db.tasks.bulkGet(['a', 'b'])).toMatchObject([{ list: 'work', plan_time: '14:05', calendar_event: null, quadrant: 3 }, { calendar_event: 'e2', plan_time: '15:15', quadrant: 3 }]);
    expect((await db.focus_sessions.filter((f) => f.actual_min === null).toArray()).map((f) => f.task_id)).toEqual(['a']);
    expect(await db.calendar_events.count()).toBe(2);
  });
  it('7. five minutes: stopping counts, and carrying on is a normal round', async () => {
    await same(
      () => [
        [{ a: 'start', k: 'five', run: 'v1', id: ids.report, from: ms('16:20'), min: 5 }, at('16:20')],
        [{ a: 'stop', k: 'five', run: 'v1', to: ms('16:25') }, at('16:25')],
        [{ a: 'start', k: 'work', run: 'v2', id: ids.report, from: ms('16:25'), min: 20 }, at('16:25')],
        [{ a: 'stop', k: 'work', run: 'v2', to: ms('16:45') }, at('16:45')],
      ],
      async () => {
        let s = '';
        await tap('16:20', async () => (s = await startFocus(ids.report, 5)));
        await tap('16:25', () => finishFocus(s, false));
        await tap('16:25', async () => (s = await startFocus(ids.report, 20)));
        await tap('16:45', () => finishFocus(s, false));
      },
    );
    expect(await db.tasks.get(ids.report)).toMatchObject({ status: 'open', actual_min: 25 });
  });
  it('8. a walk: its clock is nobody else’s; the steps come from the watch as always', async () => {
    await fromWatch([[{ a: 'start', k: 'walk', run: 'k1', id: '', from: ms('18:20') }, at('18:20')]]);
    expect((await getSettings()).outing).toMatchObject({ k: 'walk', run: 'k1', id: null });
    await fromWatch([[{ a: 'stop', k: 'walk', run: 'k1', to: ms('18:50') }, at('18:50')]]);
    expect((await getSettings()).outing).toBeNull();
    expect(await pointsBalance()).toBe(0);
  });
  it('9. push-ups and the plank tick his habits', async () => {
    await same(
      () => [[{ a: 'count', n: 20 }, at('19:40')], [{ a: 'plank', s: 90 }, at('19:42')]],
      async () => {
        await tap('19:40', () => updateHabits({ pushups_done: true }));
        await tap('19:42', () => updateHabits({ plank_done: true }, { plankS: 90 }));
      },
    );
    expect([await factOf(D, 'pushups'), await factOf(D, 'plank_s')]).toEqual(['20', '90']);
  });
  it('9b. twelve now and eight later are twenty', async () => {
    await fromWatch([[{ a: 'count', n: 12 }, at('19:40')]]);
    expect((await db.habit_days.where('day').equals(D).first())?.pushups_done ?? false).toBe(false);
    await fromWatch([[{ a: 'count', n: 8 }, at('21:00')]]);
    expect((await db.habit_days.where('day').equals(D).first())!.pushups_done).toBe(true);
    expect(await factOf(D, 'pushups')).toBe('20');
  });
  it('10. good night: a heart, times for tomorrow, and the question waits for the morning', async () => {
    await same(
      () => [[{ a: 'night', heart: true }, at('01:30', NEXT)]],
      async () => {
        current = at('01:30', NEXT);
        const since = now().toISOString();
        await setHeart(D, true);
        await giveTimes(todayTasks(await db.tasks.toArray(), D), D);
        const slip = await slipToAsk(D, since);
        await import('./factsRepo').then((f) => f.setFact(D, 'ask_later', slip!.id));
        await sayGoodnight(D);
      },
      at('01:30', NEXT),
    );
    expect((await getSettings()).goodnightDay).toBe(D);
    expect(await factOf(D, 'heart')).toBe('1');
    expect((await db.tasks.get(ids.report))!.plan_day).toBe(NEXT);
    expect([(await db.tasks.get(ids.printer))!.plan_time, (await db.tasks.get(ids.report))!.plan_time]).toEqual(['11:00', '11:15']);
    expect(await slipOfNight(NEXT)).toMatchObject({ title: 'Annual report', day: D });
    expect(await slipOfNight('2026-12-24')).toBeNull();
  });
  it('11. something came up: held, and back in it', async () => {
    await same(
      () => [
        [{ a: 'start', k: 'work', run: 'h1', id: ids.report, from: ms('16:00'), min: 20 }, at('16:00')],
        [{ a: 'hold', id: ids.report, at: ms('16:41') }, at('16:11')],
        [{ a: 'start', k: 'work', run: 'h2', id: ids.report, from: ms('16:41'), min: 20 }, at('16:41')],
      ],
      async () => {
        await tap('16:00', () => startFocus(ids.report, 20));
        await tap('16:11', () => holdTask(ids.report, at('16:41'), ''));
        await tap('16:41', () => startFocus(ids.report, 20));
        await takeBack(ids.report);
      },
    );
    expect(await db.tasks.get(ids.report)).toMatchObject({ hold_at: null, actual_min: 11 });
  });
});

describe('exactly what the watch sent in its own test', () => {
  // Written by FlowTest.kt from the taps on the watch.
  const sent = JSON.parse(readFileSync('android/wear/src/test/resources/remote-answers.json', 'utf8')) as Record<string, (RemoteAnswer & { i: string; ts: number })[]>;
  const NAMES: Record<string, () => string> = { GAME: () => ids.game, BOOK: () => ids.book, REPORT: () => ids.report, PRINTER: () => ids.printer };
  const from = (moment: string) => (): Said[] => sent[moment].map(({ ts, ...a }) => [{ ...a, ...('id' in a && NAMES[a.id] ? { id: NAMES[a.id]() } : {}) } as RemoteAnswer, new Date(ts)]);
  let s = '';
  const APP: Record<string, [() => Promise<void>, Date?]> = {
    game: [async () => {
      await tap('21:35', () => play(ids.game, 0));
      await updateSettings({ playMin: 60 });
      await tap('22:00', () => playOn(15));
      await tap('22:13', () => stopSession());
    }],
    read: [async () => {
      await tap('22:40', () => startReadClock(ids.book, 20));
      await tap('23:15', () => updateSettings({ reading: null }));
      await setPage(ids.book, 96);
    }],
    move: [async () => {
      await tap('23:05', () => updateHabits({ pushups_done: true }));
      await tap('23:07', () => updateHabits({ plank_done: true }, { plankS: 90 }));
    }],
    five: [async () => {
      await tap('16:20', async () => (s = await startFocus(ids.report, 5)));
      await tap('16:25', () => finishFocus(s, false));
      await tap('16:25', () => startFocus(ids.report, 20));
    }],
    came: [async () => {
      await tap('16:00', () => startFocus(ids.report, 25));
      await tap('16:11', () => holdTask(ids.report, at('16:26'), ''));
      await tap('16:26', () => holdTask(ids.report, at('16:41'), ''));
      await tap('16:41', () => startFocus(ids.report, 14));
      await takeBack(ids.report);
    }],
    night: [async () => {
      current = at('01:30', NEXT);
      const since = now().toISOString();
      await setHeart(D, true);
      await giveTimes(todayTasks(await db.tasks.toArray(), D), D);
      const slip = await slipToAsk(D, since);
      await import('./factsRepo').then((f) => f.setFact(D, 'ask_later', slip!.id));
      await sayGoodnight(D);
    }, at('01:30', NEXT)],
  };
  it('what becomes a row has a name the server takes', () => {
    const made = Object.values(sent).flat().flatMap((a) => (a.a === 'task' ? [a.id] : 'run' in a ? [a.run] : []));
    expect(made.length).toBeGreaterThan(10);
    for (const id of made) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
  it.each(Object.keys(APP))('%s: the same as with taps in the app, also sent twice', async (moment) => {
    await same(from(moment), ...APP[moment]);
  });
  it('film, Keep this, a thought, my day and a walk, twice and hours later', async () => {
    await db.calendar_events.add({ id: 'CUT', calendar: 'c', calendar_name: 'me@work.example', colour: null, title: 'Send the cut list', starts_at: at('17:00').toISOString(), ends_at: at('17:15').toISOString(), all_day: false, place: null });
    await fromWatch(['day', 'keep', 'walk', 'say', 'film'].flatMap((m) => from(m)().map(([a, ts]): Said => [{ ...a, i: `${m}-${(a as { i?: string }).i}` } as unknown as RemoteAnswer, ts])), at('23:30'), true);
    expect(await db.tasks.get(ids.printer)).toMatchObject({ status: 'done', completed_at: at('14:12').toISOString() });
    expect((await db.tasks.toArray()).filter((t) => t.title === 'Send the cut list')).toMatchObject([{ plan_day: D, plan_time: '15:15', calendar_event: 'CUT' }]);
    expect((await db.tasks.toArray()).filter((t) => t.title === 'Call the plumber')).toMatchObject([{ plan_day: '2026-12-28' }]);
    expect((await db.brain_dump.toArray()).map((x) => x.text)).toEqual(['Buy a new lamp']);
    expect(listOf(await factOf(D, 'moment'))).toMatchObject([{ at: ms('17:45'), w: 'The dog stole Ar’s ice cream' }]);
    expect(listOf(await factOf(D, 'film'))).toMatchObject([{ t: 'Cinema', from: ms('19:00'), min: 136, n: 4 }]);
    expect((await getSettings()).outing).toBeNull();
  });
});

describe('one clock at a time, and everything in its order', () => {
  it('a clock on the watch ends the one that ran, whatever it was for', async () => {
    await tap('20:00', () => startFocus(ids.report, 60));
    await fromWatch([[{ a: 'start', k: 'game', run: 'g', id: ids.game, from: ms('20:20') }, at('20:20')]]);
    expect((await db.focus_sessions.toArray()).map((f) => f.actual_min)).toEqual([20]);
    await fromWatch([[{ a: 'start', k: 'walk', run: 'k', id: '', from: ms('20:50') }, at('20:50')]]);
    expect(await db.game_sessions.get('g')).toMatchObject({ minutes: 30 });
    // And the app does the same to the watch's.
    await tap('21:00', () => startFocus(ids.report, 20));
    expect((await getSettings()).outing).toBeNull();
  });
  it('both started while apart: the later start wins, and the earlier ends there', async () => {
    await tap('21:30', () => startFocus(ids.report, 20));
    // Only now the phone hears that he played from 21:00.
    await fromWatch([[{ a: 'start', k: 'game', run: 'g', id: ids.game, from: ms('21:00') }, at('21:00')]], at('21:40'));
    expect(await db.game_sessions.get('g')).toMatchObject({ ended_at: at('21:30').toISOString(), minutes: 30 });
    expect((await db.focus_sessions.toArray()).map((f) => f.actual_min)).toEqual([null]);
    // He had stopped before: then that counts, and its hours are put right.
    await fromWatch([[{ a: 'stop', k: 'game', run: 'g', to: ms('21:15') }, at('21:15')]], at('21:41'));
    expect(await db.game_sessions.get('g')).toMatchObject({ minutes: 15 });
    expect((await db.games.get(ids.game))!.hours_logged).toBeCloseTo(0.3, 1);
    // A stop that is later than the end changes nothing.
    await fromWatch([[{ a: 'stop', k: 'game', run: 'g', to: ms('21:39') }, at('21:39')]], at('21:42'));
    expect(await db.game_sessions.get('g')).toMatchObject({ minutes: 15 });
  });
  it('one that was over on the laptop when the watch started is made shorter', async () => {
    await tap('20:00', () => startFocus(ids.report, 60));
    await tap('21:00', async () => finishFocus((await db.focus_sessions.toCollection().first())!.id, false));
    await fromWatch([[{ a: 'start', k: 'read', run: 'r', id: ids.book, from: ms('20:30') }, at('20:30')]], at('21:05'));
    expect((await db.focus_sessions.toArray())[0].actual_min).toBe(30);
    expect((await db.tasks.get(ids.report))!.actual_min).toBe(30);
    expect((await getSettings()).reading).toMatchObject({ run: 'r', min: null });
  });
  it('a whole evening without the phone, sent twice and out of order, arrives once', async () => {
    const evening: Said[] = [
      [{ a: 'start', k: 'game', run: 'g', id: ids.game, from: ms('21:10') }, at('21:10')],
      [{ a: 'pause', k: 'game', run: 'g' }, at('21:40')],
      [{ a: 'start', k: 'game', run: 'g2', id: ids.game, from: ms('21:55') }, at('21:55')],
      [{ a: 'stop', k: 'game', run: 'g2', to: ms('22:25') }, at('22:25')],
      [{ a: 'count', n: 20 }, at('22:30')],
      [{ a: 'pages', id: ids.book, page: 90 }, at('23:10')],
      [{ a: 'night' }, at('01:10', NEXT)],
    ];
    await fromWatch([...evening].reverse(), at('08:30', NEXT), true);
    expect((await db.game_sessions.orderBy('id').toArray()).map((s) => s.minutes)).toEqual([30, 30]);
    expect((await db.games.get(ids.game))!.hours_logged).toBeCloseTo(1, 1);
    expect(await db.habit_days.where('day').equals(D).first()).toMatchObject({ pushups_done: true, pages_read: 6 });
    expect((await db.ledger.where('kind').equals('habit').toArray()).length).toBeLessThanOrEqual(1);
    expect(await factOf(D, 'asleep')).toBe(at('01:10', NEXT).toISOString());
  });
  it('an answer nobody knows, or a broken one, does nothing', async () => {
    const was = await saved();
    current = at('15:00');
    await applyWidgetActions(['{', '{}', '{"a":"fly","i":"1"}', '{"a":"count","i":"2","n":"x"}'].map((t, k) => ({ id: `b${k}`, type: 'note', target: REMOTE_TARGET + t, day: D, ts: ms('15:00') })));
    expect(await saved()).toEqual(was);
  });
});

describe('forgotten clocks', () => {
  it('a game nobody stopped gets his usual length, and the phone asks in the morning', async () => {
    await fromWatch([
      [{ a: 'start', k: 'game', run: 'g', id: ids.game, from: ms('21:10') }, at('21:10')],
      [{ a: 'stop', k: 'game', run: 'g', to: ms('22:05'), forgot: true }, at('02:00', NEXT)],
    ]);
    expect(await db.game_sessions.get('g')).toMatchObject({ minutes: 55 });
    expect(await forgotOn(D)).toEqual({ id: 'g', k: 'game', of: ids.game, t: 'Harbour Lights', min: 55 });
  });
  it('a book the same; a walk is just over', async () => {
    await fromWatch([
      [{ a: 'start', k: 'read', run: 'r', id: ids.book, from: ms('22:00') }, at('22:00')],
      [{ a: 'stop', k: 'read', run: 'r', to: ms('22:30'), forgot: true }, at('02:00', NEXT)],
    ]);
    expect(await forgotOn(D)).toMatchObject({ k: 'read', of: ids.book, min: 30 });
    expect((await getSettings()).reading).toBeNull();
    await begin();
    await fromWatch([[{ a: 'start', k: 'walk', run: 'k', id: '', from: ms('18:00') }, at('18:00')], [{ a: 'stop', k: 'walk', run: 'k', to: ms('18:30'), forgot: true }, at('02:00', NEXT)]]);
    expect(await forgotOn(D)).toBeNull();
    expect((await getSettings()).outing).toBeNull();
  });
});
