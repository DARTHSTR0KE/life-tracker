// The watch as a remote (docs/FEATURE-WATCH-INPUT.md): what the phone hands over, so that the watch can
// start, stop and plan by itself for a day. Everything carries its time; no name is longer than the
// watch can show. The watch reads it in android/wear (Remote.kt).
import type { CalEvent } from './calendar';
import { addDays, dayKey, dayStart, type DayRule } from './day';
import { dayPart, eveningOf, isWorkDay, mins, sleepsFrom, until, type MyDay } from './myDay';
import { theEvent } from './mentor';
import { kindOf } from './planKinds';
import { manyDays, planSpan, spellOut, type TimedPlan } from './planTime';
import type { WorkHours } from './panel';
import { freeGaps, minutesLeft, taskView, todayTasks, type RouteTask } from './route';
import type { Lunches } from './lunch';
import { isCall, planPicture, type Picture } from './scene';
import { fillPartner, type SpecialDayData } from './specialDays';
import type { StepLike } from './steps';
import { pictureNumber } from './watchPictures';
import { forBoth, whoOfPlan, whoOfSpecial, type Who } from './who';

/** The ring, in its order. */
export const RING = ['game', 'read', 'film', 'keep', 'say', 'day', 'five', 'walk', 'move', 'night'] as const;
export type RingKey = (typeof RING)[number];
/** What has a clock. five: the short one on a task. */
export type ClockKey = 'work' | 'five' | 'game' | 'read' | 'film' | 'walk';

export interface Span {
  from: number;
  to: number;
}
export interface RemoteTask {
  id: string;
  t: string;
  /** When it is planned for (ms), or null. */
  at: number | null;
  min: number | null;
  /** The line where he was. */
  line?: string;
}
export interface RemoteEvent {
  id: string;
  t: string;
  /** What a task made from it is called. */
  as: string;
  at: number;
  to: number;
}
/** A gap in his day; `next`: what ends it. `eve`: after work, only offered once the day's own are gone. */
export interface RemoteFree extends Span {
  next?: string;
  eve?: true;
}
export interface RemoteFilm {
  id: string;
  t: string;
  at: number;
  min: number;
}
export interface RemoteClock {
  k: ClockKey;
  /** The row of its clock: a stop on the watch ends this one. */
  run: string;
  /** The task, game, book or film. */
  id: string;
  t: string;
  from: number;
  /** How long it was meant to run; null: it runs up. */
  min: number | null;
  /** When he wants to stop. */
  limit?: number;
  paused?: true;
}
export interface RemotePart {
  /** Which one is on top, from when on, known until `to`. */
  guess: { from: number; k: RingKey }[];
  to: number;
  tasks: RemoteTask[];
  events: RemoteEvent[];
  free: RemoteFree[];
  /** "Five minutes" is on this one. */
  first: string | null;
  games: { id: string; t: string }[];
  book: { id: string; t: string; page: number; of: number | null } | null;
  films: RemoteFilm[];
  /** When he is with Ar. */
  ar: Span[];
  /** His own numbers, and what this day has already. */
  goal: { ups: number; plank: number; pages: number };
  have: { day: string; ups: number; pages: number };
  /** How long it usually is, when he forgot to stop. */
  usual: { game: number; read: number; walk: number };
  /** Real moments to bring something back at. */
  came: { k: 'lunch' | 'stop' | 'morning'; at: number }[];
  /** What runs now, on whichever device it was started. */
  clock: RemoteClock | null;
  /** The evening he has said good night to. */
  closed: string | null;
  /** From when to when he sleeps, tonight and tomorrow. */
  sleep: Span[];
  /** "Only my own things": nothing says Ar. */
  plain: boolean;
  /** The picture on the face for a clock the watch started by itself, and for a day it closed (watchPictures.ts). */
  pics: Record<ClockKey | 'night', number>;
  /** The watch's last answers that are in his data by now: from then on the phone knows better. */
  got: readonly string[];
}

export const REMOTE = { tasks: 20, events: 12, games: 4, films: 3, name: 60, hours: 36, film: { before: 20, after: 15, min: 150 }, five: 5, night: 60, move: 120, least: 5, got: 120 } as const;
/** Forgot to stop? After so many minutes it asks (§ 6); a film: its length and a bit. Yes: asks again after an hour. */
export const FORGOT = { game: 180, read: 120, walk: 120, film: REMOTE.film.min, after: 30, again: 60 } as const;
const MIN = 60_000;
const HOUR = 60 * MIN;
const STEP = 5 * MIN;

/** At most 60 letters, cut at a word. */
export const short = (t: string): string => {
  const s = t.replace(/\s+/g, ' ').trim();
  return s.length <= REMOTE.name ? s : `${s.slice(0, REMOTE.name - 1).replace(/\s+\S*$/, '')}…`;
};
/** "Get ready for the client call" for something he talks in, else its own name. */
export const taskFor = (title: string): string => short(isCall(title) ? `Get ready for ${theEvent(title.trim())}` : title);

type Special = SpecialDayData & { id: string; who?: Who | null; with_name?: string | null; apart?: boolean; film?: string | null; quiet?: true };
type PlanRow = TimedPlan & { id: string; who?: Who | null; quiet?: true };

/* ---- What runs ---- */
interface Outing {
  k: 'film' | 'walk';
  run: string;
  id: string | null;
  title: string;
  started_at: string;
  min: number | null;
  paused?: boolean;
}
/** The one clock that runs, whatever it is for and wherever it was started. */
export function runningClock(i: {
  focus: { id: string; task_id: string | null; started_at: string; planned_min: number } | null;
  game: { id: string; game_id: string; started_at: string } | null;
  playLimit: { session: string; at: string } | null;
  reading: { book: string; started_at: string; min: number | null; run?: string } | null;
  outing: Outing | null;
  title: (of: 'task' | 'game' | 'book', id: string) => string | null;
}): RemoteClock | null {
  const { focus: f, game: g, reading: r, outing: o, playLimit: l } = i;
  const all: RemoteClock[] = [
    ...(f?.task_id ? [{ k: f.planned_min === REMOTE.five ? ('five' as const) : ('work' as const), run: f.id, id: f.task_id, t: short(i.title('task', f.task_id) ?? ''), from: Date.parse(f.started_at), min: f.planned_min }] : []),
    ...(g ? [{ k: 'game' as const, run: g.id, id: g.game_id, t: short(i.title('game', g.game_id) ?? ''), from: Date.parse(g.started_at), min: null, ...(l?.session === g.id ? { limit: Date.parse(l.at) } : {}) }] : []),
    ...(r ? [{ k: 'read' as const, run: r.run ?? r.started_at, id: r.book, t: short(i.title('book', r.book) ?? ''), from: Date.parse(r.started_at), min: null, ...(r.min ? { limit: Date.parse(r.started_at) + r.min * MIN } : {}) }] : []),
    ...(o ? [{ k: o.k, run: o.run, id: o.id ?? '', t: short(o.title), from: Date.parse(o.started_at), min: o.min, ...(o.paused ? { paused: true as const } : {}) }] : []),
  ];
  // Two from before there was one at a time: the later one.
  return all.sort((a, b) => b.from - a.from)[0] ?? null;
}
/** What Ro does while it runs, and until when at the most. A task and a game have their own rule in scene.ts. */
export function clockScene(c: RemoteClock | null, plans: readonly (TimedPlan & { id: string; who?: Who | null })[], partner: string): { picture: Picture; ends: number } | null {
  if (c?.k === 'read') return { picture: 'read', ends: c.limit ?? c.from + FORGOT.read * MIN };
  if (c?.k === 'walk') return { picture: 'steps', ends: c.from + FORGOT.walk * MIN };
  if (c?.k !== 'film') return null;
  const plan = plans.find((p) => p.id === c.id);
  return { picture: (plan && kindOf(plan) === 'movie' && planPicture(plan, partner)) || 'cinema_2', ends: c.from + ((c.min ?? FORGOT.film) + FORGOT.after) * MIN };
}

/* ---- The guess (§ 2) ---- */
export interface GuessInput {
  now: number;
  rule: DayRule;
  my: MyDay;
  goodnightDay: string | null;
  /** A date day or film for both of them. */
  ar: readonly Span[];
  films: readonly RemoteFilm[];
  /** Days without work: a date day, a trip. */
  away: ReadonlySet<string>;
  /** A task is chosen for now and no clock runs; he put one off today. */
  chosen: boolean;
  putOff: boolean;
  /** He is out for steps, until about then. */
  walking: number | null;
  /** Push-ups or the plank are still open today. */
  open: boolean;
  lastFun: 'game' | 'read' | null;
}
/** What he most likely wants at a moment. The first match wins, in the order of the document. */
export function guessAt(i: GuessInput, t: number): RingKey {
  const { my, rule } = i;
  const day = dayKey(t, rule);
  const today = day === dayKey(i.now, rule);
  if (i.ar.some((s) => t >= s.from && t < s.to)) return 'keep';
  if (i.films.some((f) => t >= f.at - REMOTE.film.before * MIN && t < f.at + REMOTE.film.after * MIN)) return 'film';
  const evening = eveningOf(t, rule, my);
  const sleep = sleepsFrom(evening, my);
  const asleep = dayPart(t, my) === 'sleep';
  if ((asleep || (t >= sleep - REMOTE.night * MIN && t < sleep)) && i.goodnightDay !== nightOf(t, my, rule)) return 'night';
  if (dayPart(t, my) === 'work' && !i.away.has(day)) {
    if (today && i.putOff) return 'five';
    if (!today || i.chosen) return 'day';
  }
  if (i.walking !== null && t < i.walking) return 'say';
  // After his work, or from five on a day without any.
  const m = Math.floor((t - dayStart(day, 0).getTime()) / MIN);
  const evenings = !asleep && (evening !== day || (isWorkDay(day, my) && !i.away.has(day) ? until(mins(my.work.end), m) < until(mins(my.work.end), mins(my.sleep)) : m >= 17 * 60));
  if (!evenings) return 'day';
  if ((evening === eveningOf(i.now, rule, my) ? i.open : true) && t >= sleep - REMOTE.move * MIN && t < sleep) return 'move';
  return i.lastFun ?? 'game';
}
/** The night a moment before he wakes belongs to. */
const nightOf = (t: number, my: MyDay, rule: DayRule): string => {
  const e = eveningOf(t, rule, my);
  return dayPart(t, my) === 'sleep' && t < sleepsFrom(e, my) && e === dayKey(t, rule) ? addDays(e, -1) : e;
};
/** The guesses from now on, with when each begins. The end is a round one, so the same day again says the same. */
export function guesses(i: GuessInput): { list: RemotePart['guess']; to: number } {
  const to = Math.ceil((i.now + REMOTE.hours * HOUR) / (6 * HOUR)) * 6 * HOUR;
  const list: RemotePart['guess'] = [{ from: 0, k: guessAt(i, i.now) }];
  for (let t = Math.floor(i.now / STEP) * STEP + STEP; t < to; t += STEP) {
    const k = guessAt(i, t);
    if (k !== list.at(-1)!.k) list.push({ from: t, k });
  }
  return { list, to };
}

/* ---- Everything together ---- */
export interface RemoteInput {
  now: number;
  day: string;
  rule: DayRule;
  my: MyDay;
  hasHours: boolean;
  work: WorkHours;
  goodnightDay: string | null;
  /** The day what he did tonight belongs to. */
  evening: string;
  lunch: Lunches;
  partner: string;
  plain: boolean;
  tasks: readonly (RouteTask & { hold_line?: string | null; hold_at?: string | null })[];
  steps: readonly (StepLike & { est_min?: number | null })[];
  /** The one that is now, or null. */
  first: string | null;
  plans: readonly PlanRow[];
  specialDays: readonly Special[];
  events: readonly CalEvent[];
  hideTitles?: boolean;
  /** What stands on a day with a time (useWhen.ts "busy"). */
  busy: (day: string) => readonly { time: string; minutes: number | null; title: string }[];
  away: ReadonlySet<string>;
  games: readonly { id: string; title: string }[];
  book: { id: string; title: string; current_page: number; pages_total: number | null } | null;
  goal: RemotePart['goal'];
  have: { ups: number; pages: number };
  usual: RemotePart['usual'];
  clock: RemoteClock | null;
  putOff: boolean;
  open: boolean;
  walking: number | null;
  lastFun: 'game' | 'read' | null;
  got?: readonly string[];
}
const atTime = (day: string, hm: string) => dayStart(day, 0).getTime() + mins(hm) * MIN;

/** The films in his plans until tomorrow night, and when he is with Ar. */
export function filmsAndAr(i: Pick<RemoteInput, 'now' | 'day' | 'rule' | 'my' | 'plans' | 'specialDays' | 'partner'>): { films: RemoteFilm[]; ar: Span[] } {
  const films: RemoteFilm[] = [];
  const ar: Span[] = [];
  const last = addDays(i.day, 1);
  for (const p of spellOut(i.plans, addDays(i.day, -1), last) as PlanRow[]) {
    if (p.deleted_at || p.event || manyDays(p) || p.start_date > last) continue;
    const s = planSpan(p, i.rule);
    if (s.to <= i.now) continue;
    const film = kindOf(p) === 'movie' && s.timed;
    if (film) films.push({ id: p.id, t: short(p.title), at: s.from, min: p.end_time ? Math.round((s.to - s.from) / MIN) : REMOTE.film.min });
    if (forBoth(whoOfPlan(p, i.partner), p) && (film || kindOf(p) === 'day_out')) ar.push({ from: s.from, to: s.to });
  }
  for (const d of i.specialDays) {
    if (d.deleted_at || (d.kind !== 'date_day' && d.kind !== 'movie_night')) continue;
    const day = d.date;
    const started = d.started_at ? Date.parse(d.started_at) : null;
    if (d.kind === 'movie_night') {
      const at = started ?? (day && d.time ? atTime(day, d.time) : null);
      if (at === null || at + REMOTE.film.min * MIN <= i.now || dayKey(at, i.rule) > last) continue;
      films.push({ id: d.id, t: short(fillPartner(d.film || d.title, 'Ar')), at, min: REMOTE.film.min });
      if (forBoth(whoOfSpecial(d, i.partner), d) && !d.apart) ar.push({ from: at, to: at + REMOTE.film.min * MIN });
    } else if (day && day >= addDays(i.day, -1) && day <= last) {
      const first = (d as { plan?: readonly { time: string | null }[] | null }).plan?.map((s) => s.time).filter((x): x is string => !!x).sort()[0] ?? d.time;
      const planned = first ? atTime(day, first) : null;
      const from = started !== null && planned !== null ? Math.min(started, planned) : (started ?? planned);
      const to = sleepsFrom(day, i.my);
      if (from !== null && to > i.now) ar.push({ from, to });
    }
  }
  return { films: films.sort((a, b) => a.at - b.at).slice(0, REMOTE.films), ar: ar.sort((a, b) => a.from - b.from) };
}

/** His open tasks for today and this week: by time, the ones without a time after, today's first. */
function tasksOf(i: RemoteInput): RemoteTask[] {
  const today = todayTasks(i.tasks, i.day);
  const week = i.tasks.filter((t) => t.status === 'open' && !t.deleted_at && !today.includes(t) && taskView(t, i.day) === 'week' && !(t.plan_day && t.plan_day > addDays(i.day, 6)) && !(t.hold_at && Date.parse(t.hold_at) > i.now && dayKey(t.hold_at) > i.day));
  const row = (t: RemoteInput['tasks'][number]): RemoteTask => ({
    id: t.id, t: short(t.title), at: t.plan_day && t.plan_time ? atTime(t.plan_day, t.plan_time) : null, min: t.estimate_min ?? minutesLeft(t, i.steps), ...(t.hold_line ? { line: short(t.hold_line) } : {}),
  });
  const all = [...today, ...week].map(row);
  const first = all.filter((t) => t.id === i.first);
  // The ones for today and the one that is on never fall off the end.
  const kept = [...first, ...all.filter((t) => t.id !== i.first)].slice(0, REMOTE.tasks);
  return [...kept.filter((t) => t.at !== null).sort((a, b) => a.at! - b.at!), ...kept.filter((t) => t.at === null)];
}

export function buildRemote(i: RemoteInput): RemotePart {
  const { films, ar } = filmsAndAr(i);
  const [today, tomorrow] = [i.day, addDays(i.day, 1)];
  const off = (day: string) => (i.hasHours && !isWorkDay(day, i.my)) || i.away.has(day);
  const zero = (day: string) => dayStart(day, 0).getTime();
  const gaps = (day: string, from: number, eve?: true): RemoteFree[] =>
    freeGaps(i.busy(day), i.work, from, { off: off(day) }).map((g) => ({ from: zero(day) + g.from * MIN, to: zero(day) + g.to * MIN, ...(g.next ? { next: short(theEvent(fillPartner(g.next, 'Ar'))) } : {}), ...(eve ? { eve } : {}) }));
  const nowMin = Math.floor((i.now - zero(today)) / STEP) * 5;
  const end = mins(i.work.end) > mins(i.work.start) ? mins(i.work.end) : 24 * 60;
  const working = !off(today) && nowMin < end - 15;
  const { list, to } = guesses({
    now: i.now, rule: i.rule, my: i.my, goodnightDay: i.goodnightDay, ar, films, away: i.away, chosen: !!i.first && !i.clock, putOff: i.putOff, walking: i.walking, open: i.open,
    lastFun: i.lastFun === 'read' && !i.book ? 'game' : i.lastFun === 'game' && !i.games.length && i.book ? 'read' : (i.lastFun ?? (i.games.length || !i.book ? 'game' : 'read')),
  });
  const nights = [addDays(today, -1), today, tomorrow].map((d) => ({ from: sleepsFrom(d, i.my), to: nextWake(sleepsFrom(d, i.my), i.my) })).filter((s) => s.to > i.now);
  return {
    guess: list,
    to,
    tasks: tasksOf(i),
    events: i.events
      .filter((e) => !e.all_day && Date.parse(e.ends_at) > i.now && dayKey(e.starts_at, i.rule) <= tomorrow)
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
      .slice(0, REMOTE.events)
      .map((e) => ({ id: e.id, t: i.hideTitles ? 'Busy' : short(e.title), as: i.hideTitles ? 'Get ready' : taskFor(e.title), at: Date.parse(e.starts_at), to: Date.parse(e.ends_at) })),
    free: [...gaps(today, nowMin), ...(working && i.work.sleep ? gaps(today, end - 15, true) : []), ...gaps(tomorrow, 0)],
    first: i.first,
    games: i.games.slice(0, REMOTE.games).map((g) => ({ id: g.id, t: short(g.title) })),
    book: i.book && { id: i.book.id, t: short(i.book.title), page: i.book.current_page, of: i.book.pages_total },
    films,
    ar: ar.slice(0, 4),
    goal: i.goal,
    have: { day: i.evening, ...i.have },
    usual: i.usual,
    came: [today, tomorrow, addDays(today, 2)]
      .flatMap((d): RemotePart['came'] => [
        { k: 'morning', at: atTime(d, off(d) ? i.my.wake : i.work.start) + (off(d) ? HOUR : 0) },
        ...[i.lunch(d)].flatMap((l) => (l ? [{ k: 'lunch' as const, at: atTime(d, l.at) + l.min * MIN }] : [])),
        ...(off(d) ? [] : [{ k: 'stop' as const, at: zero(d) + end * MIN - 30 * MIN }]),
      ])
      .filter((c) => c.at > i.now),
    clock: i.clock,
    closed: i.goodnightDay,
    sleep: nights,
    plain: i.plain,
    pics: PICS(i.plain),
    got: (i.got ?? []).slice(-REMOTE.got),
  };
}
const PICS = (plain: boolean): RemotePart['pics'] => {
  const n = { game: 'game', read: 'read', film: plain ? 'cinema_1' : 'cinema_2', walk: 'steps', work: 'work', five: 'work', night: 'sleep' } as const;
  return Object.fromEntries(Object.entries(n).map(([k, p]) => [k, pictureNumber(p)])) as RemotePart['pics'];
};
/** The next time he wakes after a moment. */
function nextWake(t: number, my: Pick<MyDay, 'wake'>): number {
  const at = atTime(dayKey(t, 0), my.wake);
  return at > t ? at : at + 24 * HOUR;
}

/** The middle one of the last few, so one long evening doesn't count for every other. */
export function usualOf(minutes: readonly number[], else_: number, last = 9): number {
  const some = minutes.filter((m) => m >= REMOTE.least).slice(-last).sort((a, b) => a - b);
  return some.length >= 3 ? some[Math.floor(some.length / 2)] : else_;
}
