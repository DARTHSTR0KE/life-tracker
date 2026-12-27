// What he does on the watch, done here by the same functions as a tap in the app
// (docs/FEATURE-WATCH-INPUT.md § 11). Every answer has its own name and the time it happened, so one that
// arrives late lands where it belongs, and one that arrives twice counts once.
import { eventAt, eventLink, looksWork } from '../rules/calendar';
import { captureDefaults } from '../rules/capture';
import { dayKey } from '../rules/day';
import { eveningOf } from '../rules/myDay';
import type { RemoteClock } from '../rules/remote';
import { listOf, readRemote, saidTask, withOne, type FilmSeen, type Forgot, type Moment, type RemoteAnswer } from '../rules/remoteAnswer';
import { getSettings, now, updateSettings } from './base';
import { setPage } from './booksRepo';
import { CALENDARS, type CalendarState } from './calendarState';
import { endClock, startReadClock, takeTurn, type ClockKind } from './clocksRepo';
import { db } from './db';
import { factOf, setFact } from './factsRepo';
import { startPlaying, startSession } from './gamesRepo';
import { updateHabits } from './habitsRepo';
import { closeAsk, holdTask } from './mentorRepo';
import { closeFromWatch } from './nightRepo';
import { answerDone } from './noteActions';
import { NOTHING, type Outcome } from './outcome';
import { ruleOf, workOf } from './settings';
import { endLive, startLive } from './specialDaysRepo';
import { addNote, addTask, BoxFullError, pauseFocus, startFocus } from './tasksRepo';

/** In the queue of answers: "r:" and the rest as JSON. */
export const REMOTE_TARGET = 'r:';
const MIN = 60_000;
type Of<A extends RemoteAnswer['a']> = Extract<RemoteAnswer, { a: A }>;

const kindOf = (k: Of<'start'>['k']): ClockKind => (k === 'game' || k === 'read' ? k : k === 'film' || k === 'walk' ? 'out' : 'work');
const filmNight = async (id: string | null | undefined) => {
  const d = id ? await db.special_days.get(id) : undefined;
  return d && !d.deleted_at && d.kind === 'movie_night' ? d : null;
};

async function start(a: Of<'start'>, tap: Date): Promise<void> {
  const from = new Date(Math.min(a.from, tap.getTime()));
  if (a.k === 'work' || a.k === 'five') {
    const t = await db.tasks.get(a.id);
    if (t?.status === 'open' && !t.deleted_at) await startFocus(a.id, a.min ?? 20, undefined, from, a.run);
    return closeAsk();
  }
  if (a.k === 'game') {
    if (!(await db.games.get(a.id))) return;
    await startPlaying(a.id);
    await startSession(a.id, from, a.run);
    return limit({ a: 'limit', run: a.run, at: a.limit ?? null });
  }
  if (a.k === 'read') return void ((await db.books.get(a.id)) && (await startReadClock(a.id, a.limit ? Math.round((a.limit - from.getTime()) / MIN) : null, from, a.run)));
  const was = (await getSettings()).outing;
  if (await takeTurn(from, a.run)) return;
  await updateSettings({ outing: { k: a.k, run: a.run, id: a.id || null, title: a.t ?? '', started_at: from.toISOString(), min: a.min ?? null } });
  const film = a.k === 'film' ? await filmNight(a.id) : null;
  if (!film) return;
  if (!film.started_at) return startLive(film.id, from);
  // On again: what the pause took is not part of the film, as with Pause on its page.
  const { film: page } = await getSettings();
  if (was?.paused && page?.id === film.id && page.pausedAt) await updateSettings({ film: { id: film.id, pausedAt: null, lostMin: page.lostMin + (tap.getTime() - Date.parse(page.pausedAt)) / MIN } });
}

async function pause(a: Of<'pause'>, at: Date): Promise<void> {
  const kind = kindOf(a.k);
  if (kind === 'work') return pauseFocus(a.run, at);
  if (kind !== 'out') return endClock(kind, a.run, at);
  const { outing, film } = await getSettings();
  if (outing?.run !== a.run) return;
  await updateSettings({ outing: { ...outing, paused: true } });
  const night = a.k === 'film' ? await filmNight(outing.id) : null;
  if (night?.started_at) await updateSettings({ film: { id: night.id, pausedAt: at.toISOString(), lostMin: film?.id === night.id ? film.lostMin : 0 } });
}

/** "I want to stop at 21:45", also for a clock that was started on the phone. */
async function limit(a: Of<'limit'>): Promise<void> {
  const { reading, playLimit } = await getSettings();
  if (reading && (reading.run ?? reading.started_at) === a.run) return updateSettings({ reading: { ...reading, min: a.at ? Math.max(1, Math.round((a.at - Date.parse(reading.started_at)) / MIN)) : null } });
  if (!(await db.game_sessions.get(a.run))) return;
  if (a.at) await updateSettings({ playLimit: { session: a.run, at: new Date(a.at).toISOString() } });
  else if (playLimit?.session === a.run) await updateSettings({ playLimit: null });
}

async function stop(a: Of<'stop'>, tap: Date): Promise<void> {
  const to = new Date(Math.min(a.to, tap.getTime()));
  const settings = await getSettings();
  const { outing, reading, film } = settings;
  // On the evening it ended, however late he fell asleep.
  if (a.forgot) await forgot(a, to, eveningOf(to, ruleOf(settings), settings.myDay), reading);
  await endClock(kindOf(a.k), a.run, to);
  const night = a.k === 'film' && outing?.run === a.run ? await filmNight(outing.id) : null;
  if (!night?.started_at) return;
  await endLive(night.id);
  if (film?.id === night.id) await updateSettings({ film: null });
}
/** Nobody stopped it: written down for one question in the morning. Of a film or a walk nothing is left to ask. */
async function forgot(a: Of<'stop'>, to: Date, day: string, reading: { book: string; started_at: string } | null): Promise<void> {
  const s = a.k === 'game' ? await db.game_sessions.get(a.run) : null;
  const of = s?.game_id ?? (a.k === 'read' ? reading?.book : null);
  if (!of || (s && s.ended_at)) return;
  const t = (await db[s ? 'games' : 'books'].get(of))?.title ?? '';
  await setFact(day, 'forgot', JSON.stringify({ id: a.run, k: a.k, of, t, min: Math.round((to.getTime() - Date.parse(s?.started_at ?? reading!.started_at)) / MIN) } satisfies Forgot));
}

/** From the calendar, or what he said. A full box keeps nothing out: then it is a note to sort. */
async function task(a: Of<'task'>, at: Date): Promise<void> {
  if (await db.tasks.get(a.id)) return;
  const settings = await getSettings();
  const t = saidTask(a, at, ruleOf(settings), dayKey(at, ruleOf(settings)));
  if (!t) return addNote(a.t);
  const e = a.ev ? await db.calendar_events.get(a.ev) : undefined;
  const calendar = e && (((await db.meta.get(CALENDARS))?.value ?? null) as CalendarState | null)?.calendars.find((c) => c.key === e.calendar);
  const work = e ? (calendar?.work ?? looksWork(e)) : captureDefaults(at, workOf(settings)).list === 'work';
  try {
    // The task is the entry itself only when it is called like it: "Get ready for the call" leaves the call on his day.
    await addTask({ id: a.id, title: t.title, list: work ? 'work' : 'personal', quadrant: t.box, estimate_min: t.min, due_date: null, plan_day: t.day, plan_time: t.time, steps: [], event: e && e.title.trim() === t.title ? { link: eventLink(e), at: eventAt(e) } : null });
  } catch (x) {
    if (!(x instanceof BoxFullError)) throw x;
    await addNote(a.t);
  }
}

/** Push-ups add up over the day; his number ticks them, as in the app. */
async function count(n: number, day: string, at: Date): Promise<Outcome> {
  if (n <= 0) return NOTHING;
  const { pushupsADay } = await getSettings();
  const [had, row] = [Number(await factOf(day, 'pushups')) || 0, await db.habit_days.where('day').equals(day).first()];
  // Ticked on the phone already: these are the same ones.
  const all = row?.pushups_done ? Math.max(had, n) : had + n;
  const out = !row?.pushups_done && all >= pushupsADay ? await updateHabits({ pushups_done: true }, { day, madeAt: at.getTime() }) : NOTHING;
  await setFact(day, 'pushups', String(all));
  return out;
}

/** Where the names of the answers are that were done. */
export const SEEN = 'watch-answers';
/** The answers that were done already, the newest last. */
const KEEP = 500;

const seenNow = async () => ((await db.meta.get(SEEN))?.value ?? []) as string[];
export async function applyRemote(json: string, ts: number): Promise<Outcome> {
  const a = readRemote(json);
  if (!a || (await seenNow()).includes(a.i)) return NOTHING;
  const out = await apply(a, new Date(Math.min(ts, now().getTime())));
  await seen([a.i]);
  return out;
}
async function seen(ids: readonly string[]): Promise<void> {
  if (ids.length) await db.meta.put({ key: SEEN, value: [...new Set([...(await seenNow()), ...ids])].slice(-KEEP) });
}
export function taskOfRemote(json: string): string | null {
  const a = readRemote(json);
  return a?.a === 'done' || (a?.a === 'start' && (a.k === 'work' || a.k === 'five')) ? a.id : null;
}
/** Answers another app has done (answers.ts): the watch may let go of them. */
export const noteSeen = (targets: readonly string[]): Promise<void> => seen(targets.filter((t) => t.startsWith(REMOTE_TARGET)).flatMap((t) => readRemote(t.slice(REMOTE_TARGET.length))?.i ?? []));

async function apply(a: RemoteAnswer, at: Date): Promise<Outcome> {
  const settings = await getSettings();
  /** The day it belongs to: before he sleeps, the evening before still. */
  const day = eveningOf(at, ruleOf(settings), settings.myDay);
  switch (a.a) {
    case 'start':
      await start(a, at);
      return NOTHING;
    case 'pause':
      await pause(a, at);
      return NOTHING;
    case 'limit':
      await limit(a);
      return NOTHING;
    case 'stop':
      await stop(a, at);
      return NOTHING;
    case 'done':
      return answerDone(a.id, at);
    case 'task':
      await task(a, at);
      return NOTHING;
    case 'pages':
      return setPage(a.id, a.page, day, at.getTime());
    case 'count':
      return count(Math.round(a.n), day, at);
    case 'plank':
      return updateHabits({ plank_done: true }, { day, madeAt: at.getTime(), plankS: a.s });
    case 'rate':
      await setFact(day, 'film', withOne<FilmSeen>(await factOf(day, 'film'), { id: a.run, t: a.t, from: a.from, min: a.min, n: Math.max(0, Math.min(5, Math.round(a.n))) }));
      return NOTHING;
    case 'moment':
      await setFact(day, 'moment', withOne<Moment>(await factOf(day, 'moment'), { id: a.id, at: a.at, ...(a.w?.trim() ? { w: a.w.trim().slice(0, 200) } : {}) }));
      return NOTHING;
    case 'hold': {
      const t = await db.tasks.get(a.id);
      await closeAsk();
      if (t?.status === 'open' && !t.deleted_at) await holdTask(a.id, new Date(a.at), t.hold_line ?? '', at);
      return NOTHING;
    }
    case 'night':
      await closeFromWatch(at, a.heart === true);
      return NOTHING;
  }
}

/** Stop on the card of Today, the laptop or the pop-up. Says which page is next, if any: a book asks for his. */
export async function stopClock(c: Pick<RemoteClock, 'k' | 'run' | 'id'>): Promise<string | null> {
  const at = now();
  await stop({ a: 'stop', k: c.k, run: c.run, to: at.getTime() }, at);
  return c.k === 'read' ? `/shelf/book/${c.id}` : null;
}

/** What was forgotten last night, for the question on Today. */
export const forgotOn = async (day: string): Promise<Forgot | null> => {
  const v = await factOf(day, 'forgot');
  return v ? (listOf<Forgot>(`[${v}]`)[0] ?? null) : null;
};
