// The yearly wrap in numbers (docs/FEATURE-YEARLY-WRAP.md § 2 to 4). Counting only: the same rows give
// the same numbers on every device. The sentences are in src/content/year.ts.
import { withoutComics } from './comics';
import type { ThemeId } from '../theme/vocabulary';
import { RULES } from './config';
import { addDays, dayKey, dayStart, daysBetween, istClock } from './day';
import type { FactKind } from './dayFacts';
import type { HabitState } from './habits';
import { MY_DAY, mins, type MyDay } from './myDay';
import { asAr } from './onlyMine';
import { listOf, type Moment } from './remoteAnswer';
import type { SpecialKind } from './notify';
import { manyDays, spellOut, type TimedPlan } from './planTime';
import { planPicture, type Picture } from './scene';
import { stonesOf } from './slipWeeks';
import type { SlipReason } from './slips';
import { daysTogether, type SpecialDayData } from './specialDays';
import type { TryRow } from './tries';
import { whoOfPlan, whoOfSpecial, type Who } from './who';

const W = RULES.wrap;
const HOUR = 3_600_000;
export const firstOf = (year: number): string => `${year}-01-01`;
export const lastOf = (year: number): string => `${year}-12-31`;
const monthOf = (day: string) => Number(day.slice(5, 7));
const weekdayOf = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();
type Gone = { deleted_at?: string | null };
const alive = <T extends Gone>(rows: readonly T[]) => rows.filter((r) => !r.deleted_at);
const sum = (ns: readonly number[]) => ns.reduce((a, b) => a + b, 0);
/** The ones that have the most; none when nothing has any. */
const tops = (ns: readonly number[]): number[] => {
  const most = Math.max(0, ...ns);
  return most ? ns.flatMap((n, i) => (n === most ? [i] : [])) : [];
};

export interface YearInput {
  year: number;
  /** Now, and the day it is. What comes after is not over yet. */
  now: number;
  today: string;
  /** His hours, or null: the usual ones. */
  myDay: Pick<MyDay, 'wake' | 'sleep'> | null;
  /** The world of now, for a year in which none was written down. */
  world: ThemeId;
  partner: string;
  facts: readonly (Gone & { day: string; kind: FactKind; value: string })[];
  tasks: readonly (Gone & { status: string; completed_at: string | null })[];
  habitDays: readonly (Gone & HabitState & { day: string; status: string })[];
  /** What a habit gave says that it was done: his target may have been another one then. */
  ledger: readonly { kind: string; day: string; pts_delta: number }[];
  books: readonly (Gone & { id: string; title: string; status: string; finished_at: string | null })[];
  logs: readonly (Gone & { book_id: string | null; day: string; pages: number; created_at: string })[];
  /** Chapters of manga and comics: not pages of books. */
  comics?: readonly (Gone & { day: string; chapters: number; pages: number })[];
  games: readonly (Gone & { id: string; title: string; cover_url: string | null; status: string; finished_at: string | null })[];
  sessions: readonly (Gone & { game_id: string; started_at: string; minutes: number | null })[];
  slips: readonly (Gone & { day: string; reason: SlipReason | null })[];
  tries: readonly TryRow[];
  plans: readonly (TimedPlan & { id: string; who?: Who | null })[];
  days: readonly (SpecialDayData & { id: string; kind: SpecialKind; date: string | null; who?: Who | null; apart?: boolean; plan?: readonly { title: string }[] })[];
}

export interface Played {
  /** Only in the example: which drawn cover it has. */
  look?: number;
  id: string;
  title: string;
  cover: string | null;
  min: number;
  finished: boolean;
}
export interface DayTogether {
  /** What was drawn for it, and how often. */
  picture: Picture;
  n: number;
}
export interface BigDay {
  day: string;
  heart: boolean;
  picture: Picture;
  /** Where they were, in order; empty: `done` says it. */
  stops: string[];
  done: number;
}
export interface Year {
  year: number;
  /** Before 1 January the numbers can still change. */
  soFar: boolean;
  /** The one the whole wrap plays in, and his days in each, the most first. */
  world: ThemeId;
  worlds: { id: ThemeId; n: number }[];
  /** January first: the days of the month with something finished. */
  lit: number[][];
  tasks: { n: number; hours: { h: number; n: number }[]; when: 'morning' | 'afternoon' | 'evening' | null; weekdays: number[] };
  slips: { n: number; stones: { code: SlipReason; n: number }[] };
  helped: { idea: string; own: string | null; month: number; before: number; after: number } | null;
  back: number;
  steps: number;
  pushups: { n: number; days: number; plankS: number };
  sleep: { known: number; byOne: number; months: { month: number; n: number }[] };
  play: { min: number; games: Played[]; month: number | null };
  /** The first one he finished first; while there is none, what he reads. */
  books: { titles: string[]; n: number; pages: number; hour: number | null };
  /** Of manga and comics, on a line of their own. */
  chapters: number;
  out: { days: number; kinds: DayTogether[]; movies: number; apart: number; together: number | null; moments: { n: number; list: { day: string; words: string }[] } };
  day: BigDay | null;
  doneDays: number;
  ideas: number;
}
/** The minutes he kept with Ar ("Keep this" on the watch): the newest with words, and how many there are. */
function momentsOf(facts: readonly { day: string; value: string }[], partner: string): Year['out']['moments'] {
  const all = facts.flatMap((f) => listOf<Moment>(f.value).map((m) => ({ day: f.day, at: m.at, words: asAr(m.w?.trim() ?? '', partner) })));
  return { n: all.length, list: all.filter((m) => m.words).sort((a, b) => b.at - a.at).slice(0, W.moments).map(({ day, words }) => ({ day, words })) };
}

export function yearOf(i: YearInput): Year {
  const from = firstOf(i.year);
  const to = lastOf(i.year);
  const upTo = i.today < to ? i.today : to;
  const inYear = (day: string) => day >= from && day <= upTo;
  const at = (iso: string | null) => (iso ? dayKey(iso, 0) : '');
  const facts = alive(i.facts).filter((f) => inYear(f.day));
  const of = (kind: FactKind) => facts.filter((f) => f.kind === kind);
  const habitDays = alive(i.habitDays).filter((h) => inYear(h.day));
  const books = alive(i.books).filter((b) => b.status === 'finished' && inYear(at(b.finished_at)));
  const comics = alive(i.comics ?? []).filter((c) => inYear(c.day));
  const logs = withoutComics(alive(i.logs).filter((l) => inYear(l.day)), comics).filter((l) => l.pages > 0);
  const tasks = alive(i.tasks).filter((t) => t.status === 'done' && inYear(at(t.completed_at)));
  const worlds = worldsOf(of('world'));

  // Every day with something finished.
  const habits = new Map<string, number>();
  for (const l of i.ledger) if (l.kind === 'habit' && inYear(l.day)) habits.set(l.day, (habits.get(l.day) ?? 0) + l.pts_delta);
  const days = new Set<string>([
    ...tasks.map((t) => at(t.completed_at)),
    ...[...habits].filter(([, pts]) => pts > 0).map(([day]) => day),
    ...habitDays.filter((h) => h.pushups_done || h.plank_done || h.pages_read > 0).map((h) => h.day),
    ...logs.map((l) => l.day),
    ...books.map((b) => at(b.finished_at)),
    ...alive(i.games).filter((g) => g.status === 'finished' && inYear(at(g.finished_at))).map((g) => at(g.finished_at)),
  ]);
  const lit = Array.from({ length: 12 }, (_, m) => [...days].filter((d) => monthOf(d) === m + 1).map((d) => Number(d.slice(8))).sort((a, b) => a - b));

  const plank = of('plank_s').map((f) => Number(f.value) || 0);
  const pushed = of('pushups').map((f) => Number(f.value) || 0).filter((n) => n > 0);
  const reasons = alive(i.slips).filter((s) => inYear(s.day));
  const stones = stonesOf(reasons);
  return {
    year: i.year,
    soFar: i.today <= to,
    world: worlds[0]?.id ?? i.world,
    worlds,
    lit,
    tasks: { n: tasks.length, ...whenDone(tasks.map((t) => t.completed_at!), i.myDay ?? MY_DAY) },
    slips: { n: sum(stones.map((s) => s.n)), stones: stones.map(({ code, n }) => ({ code, n })) },
    helped: helpedOf(i, from, upTo),
    back: backs([...days].sort()),
    steps: sum(habitDays.map((h) => Math.max(0, h.steps))),
    pushups: { n: sum(pushed), days: pushed.length, plankS: Math.max(0, ...plank) },
    sleep: nights(of('asleep')),
    play: playOf(i, inYear),
    books: {
      titles: (books.length ? [...books].sort((a, b) => a.finished_at!.localeCompare(b.finished_at!)) : alive(i.books).filter((b) => logs.some((l) => l.book_id === b.id))).map((b) => b.title),
      n: books.length,
      pages: sum(logs.map((l) => l.pages)),
      hour: readingHour(logs),
    },
    chapters: sum(comics.map((c) => c.chapters)),
    ...together(i, from, upTo, momentsOf(of('moment'), i.partner), new Set(of('heart').filter((f) => f.value === '1').map((f) => f.day)), tasks.map((t) => at(t.completed_at))),
    doneDays: habitDays.filter((h) => h.status === 'done' || h.status === 'full').length,
    ideas: new Set(alive(i.tries).filter((t) => inYear(t.started_on)).map((t) => (t.idea === 'own' ? `own:${(t.own_words ?? '').trim().toLowerCase()}` : t.idea))).size,
  };
}

/** The days in each world, the most first; equal ones: the one of the later day. */
function worldsOf(facts: readonly { day: string; value: string }[]): Year['worlds'] {
  const by = new Map<ThemeId, { n: number; last: string }>();
  for (const f of facts) {
    const id = f.value as ThemeId;
    const was = by.get(id) ?? { n: 0, last: '' };
    by.set(id, { n: was.n + 1, last: f.day > was.last ? f.day : was.last });
  }
  return [...by].sort(([, a], [, b]) => b.n - a.n || b.last.localeCompare(a.last)).map(([id, { n }]) => ({ id, n }));
}

/** At which hours, in which part of the day, and on which weekday. */
function whenDone(done: readonly string[], my: Pick<MyDay, 'wake' | 'sleep'>): Pick<Year['tasks'], 'hours' | 'when' | 'weekdays'> {
  const at = done.map((iso) => istClock(new Date(iso)).hour);
  const first = Math.floor(mins(my.wake) / 60);
  const last = Math.floor(mins(my.sleep) / 60);
  const hours = Array.from({ length: ((last - first + 24) % 24) + 1 }, (_, k) => ({ h: (first + k) % 24, n: at.filter((h) => h === (first + k) % 24).length }));
  const part = (h: number) => (h >= 17 || h < 5 ? 'evening' : h >= 12 ? 'afternoon' : 'morning');
  const when = (['morning', 'afternoon', 'evening'] as const).find((p) => at.filter((h) => part(h) === p).length * 2 > at.length) ?? null;
  return { hours, when, weekdays: tops([0, 1, 2, 3, 4, 5, 6].map((d) => done.filter((iso) => weekdayOf(dayKey(iso, 0)) === d).length)) };
}

/** The idea he kept after which the most stopped slipping: four weeks before it, four weeks after. */
function helpedOf(i: YearInput, from: string, to: string): Year['helped'] {
  const span = W.least.weeks * 7;
  const slips = alive(i.slips);
  const count = (a: string, b: string, all: boolean) => slips.filter((s) => s.day >= a && s.day < b && (all || s.reason)).length;
  return (
    alive(i.tries)
      .filter((t) => (t.verdict === 'keep' || (t.verdict === 'ended' && daysBetween(t.started_on, t.ends_on) >= span)) && addDays(t.started_on, -span) >= from && addDays(t.started_on, span) <= addDays(to, 1))
      .map((t) => {
        const [a, b] = [addDays(t.started_on, -span), addDays(t.started_on, span)];
        // Tapping a reason less often is not slipping less: that has to be so for all of them.
        const really = count(t.started_on, b, true) < count(a, t.started_on, true);
        return { idea: t.idea, own: t.idea === 'own' ? t.own_words : null, month: monthOf(t.started_on), before: count(a, t.started_on, false), after: count(t.started_on, b, false), really };
      })
      .filter((t) => t.really && t.after < t.before)
      .sort((a, b) => b.before - b.after - (a.before - a.after))
      .map(({ really: _, ...t }) => t)[0] ?? null
  );
}

/** How often there was something again after three days or more without. */
export const backs = (days: readonly string[]): number => days.filter((d, k) => k > 0 && daysBetween(days[k - 1], d) > W.awayDays).length;

/** Asleep by one, on how many nights; and the months of which enough nights are known. */
function nights(facts: readonly { day: string; value: string }[]): Year['sleep'] {
  const byOne = (f: { day: string; value: string }) => Date.parse(f.value) <= dayStart(addDays(f.day, 1), 0).getTime() + HOUR;
  const months = Array.from({ length: 12 }, (_, m) => facts.filter((f) => monthOf(f.day) === m + 1)).flatMap((of, m) => (of.length >= W.monthNights ? [{ month: m + 1, n: of.filter(byOne).length }] : []));
  return { known: facts.length, byOne: facts.filter(byOne).length, months };
}

function playOf(i: YearInput, inYear: (day: string) => boolean): Year['play'] {
  const played = alive(i.sessions).filter((s) => (s.minutes ?? 0) > 0 && inYear(dayKey(s.started_at, 0)));
  const by = new Map<string, number>();
  for (const s of played) by.set(s.game_id, (by.get(s.game_id) ?? 0) + s.minutes!);
  const games = [...by]
    .flatMap(([id, min]) => {
      const g = i.games.find((x) => x.id === id);
      return g ? [{ id, title: g.title, cover: g.cover_url, min, finished: g.status === 'finished' && !!g.finished_at && inYear(dayKey(g.finished_at, 0)) }] : [];
    })
    .sort((a, b) => b.min - a.min || a.title.localeCompare(b.title));
  const top = played.filter((s) => s.game_id === games[0]?.id);
  const most = tops(Array.from({ length: 12 }, (_, m) => sum(top.filter((s) => monthOf(dayKey(s.started_at, 0)) === m + 1).map((s) => s.minutes!))));
  return { min: sum(played.map((s) => s.minutes!)), games: games.slice(0, 2), month: most.length === 1 ? most[0] + 1 : null };
}

/** The hour of the day with the most pages, or null: two are equal. */
function readingHour(logs: readonly { pages: number; created_at: string }[]): number | null {
  const by = Array.from({ length: 24 }, () => 0);
  for (const l of logs) by[istClock(new Date(l.created_at)).hour] += l.pages;
  const most = tops(by);
  return most.length === 1 ? most[0] : null;
}

/** The days for both of them: how many, what kind, and the one to remember. */
function together(i: YearInput, from: string, to: string, moments: Year['out']['moments'], hearts: ReadonlySet<string>, done: readonly string[]): Pick<Year, 'out' | 'day'> {
  interface Out { days: string[]; picture: Picture; stops: string[]; film?: boolean }
  const outs: Out[] = [];
  for (const p of spellOut(alive(i.plans), from, to)) {
    if (whoOfPlan(p, i.partner) !== 'both') continue;
    // A show that ends after midnight is one evening; a trip is all its days.
    const last = manyDays(p) ? p.end_date! : p.start_date;
    const days = [];
    for (let d = p.start_date < from ? from : p.start_date; d <= last && d <= to; d = addDays(d, 1)) days.push(d);
    if (days.length) outs.push({ days, picture: planPicture(p, i.partner) ?? 'date', stops: [p.title] });
  }
  const films = [];
  for (const d of alive(i.days)) {
    if (!d.date || d.date < from || d.date > to || whoOfSpecial(d, i.partner) !== 'both') continue;
    if (d.kind === 'movie_night') {
      films.push(d);
      outs.push({ days: [d.date], picture: d.apart ? 'apart' : 'movie', stops: [d.film || d.title], film: true });
    } else if (d.kind === 'date_day') outs.push({ days: [d.date], picture: 'date', stops: (d.plan ?? []).map((s) => s.title) });
  }
  const real = outs.filter((o) => !o.film);
  const kindsOf = (of: readonly Out[]) => {
    const by = new Map<Picture, number>();
    for (const o of of) by.set(o.picture, (by.get(o.picture) ?? 0) + 1);
    return [...by].map(([picture, n]) => ({ picture, n })).sort((a, b) => b.n - a.n || a.picture.localeCompare(b.picture));
  };
  // The days out first; where there are fewer than four kinds, the films fill up.
  const kinds = [...kindsOf(real), ...kindsOf(outs.filter((o) => o.film))].slice(0, 4);
  const doneOn = (day: string) => done.filter((d) => d === day).length;
  const best = (of: readonly Out[]) => [...of].sort((a, b) => b.stops.length - a.stops.length || Number(!!a.film) - Number(!!b.film) || b.days[0].localeCompare(a.days[0]))[0];
  const big = (o: Out, day: string, heart: boolean): BigDay => ({ day, heart, picture: o.picture, stops: o.stops, done: doneOn(day) });
  const loved = best(outs.filter((o) => o.days.some((d) => hearts.has(d))));
  const alone = [...hearts].sort((a, b) => doneOn(b) - doneOn(a) || b.localeCompare(a))[0];
  const most = best(real.filter((o) => o.stops.length > 1));
  return {
    out: { days: new Set(real.flatMap((o) => o.days)).size, kinds, movies: films.length, apart: films.filter((d) => d.apart).length, together: daysTogether(i.days, to), moments },
    day: loved ? big(loved, loved.days.find((d) => hearts.has(d))!, true) : alone ? { day: alone, heart: true, picture: 'walk', stops: [], done: doneOn(alone) } : most ? big(most, most.days[0], false) : null,
  };
}

/* ---- Which pictures, and the name of the year ---- */
export const WRAP_CARDS = [
  { id: 'open', part: 'The year' },
  { id: 'world', part: 'The year' },
  { id: 'lights', part: 'The year' },
  { id: 'work', part: 'Work' },
  { id: 'rocks', part: 'Work' },
  { id: 'slabs', part: 'Work' },
  { id: 'back', part: 'Work' },
  { id: 'map', part: 'You' },
  { id: 'push', part: 'You' },
  { id: 'sleep', part: 'You' },
  { id: 'game', part: 'Shelf' },
  { id: 'books', part: 'Shelf' },
  { id: 'out', part: 'Together' },
  { id: 'day', part: 'Together' },
  { id: 'name', part: 'Next year' },
  { id: 'next', part: 'Next year' },
  { id: 'keep', part: 'Next year' },
] as const;
export type WrapCard = (typeof WRAP_CARDS)[number]['id'];
export const partOf = (id: WrapCard): string => WRAP_CARDS.find((c) => c.id === id)!.part;

export const litDays = (y: Pick<Year, 'lit'>): number => sum(y.lit.map((m) => m.length));
export const kmOf = (steps: number): number => Math.round(steps / W.stepsPerKm);
/** A year without what they did together ("Only my own things"): its two cards, its name and its number go. */
export const onlyMineYear = (y: Year): Year => ({ ...y, out: { days: 0, kinds: [], movies: 0, apart: 0, together: null, moments: { n: 0, list: [] } }, day: null });
/** What there is something to tell about. */
export function cardsOf(y: Year): WrapCard[] {
  const has: Partial<Record<WrapCard, boolean>> = {
    world: y.worlds.length > 0,
    lights: litDays(y) >= W.least.days,
    work: y.tasks.n >= W.least.tasks,
    rocks: y.slips.n >= W.least.slips,
    slabs: !!y.helped,
    back: y.back > 0,
    map: kmOf(y.steps) >= W.least.km,
    push: y.pushups.n > 0,
    sleep: y.sleep.known >= W.least.nights && y.sleep.byOne > 0,
    game: y.play.min >= W.least.playMin,
    books: y.books.n > 0 || y.books.pages >= W.least.pages,
    out: y.out.days + y.out.movies + y.out.moments.n > 0,
    day: !!y.day,
  };
  return WRAP_CARDS.map((c) => c.id).filter((id) => has[id] ?? true);
}

export type YearName = 'back' | 'walker' | 'books' | 'out' | 'finisher' | 'steady' | 'sleeper' | 'player' | 'tried' | 'began';
export function nameOf(y: Year): YearName {
  const n = W.names;
  const is: [YearName, boolean][] = [
    ['back', y.back >= n.back],
    ['walker', y.steps >= n.steps],
    ['books', y.books.n >= n.books],
    ['out', y.out.days >= n.out],
    ['finisher', y.tasks.n >= n.tasks],
    ['steady', y.doneDays >= n.doneDays],
    ['sleeper', y.sleep.known >= W.least.nights && y.sleep.byOne / y.sleep.known >= n.sleepShare],
    ['player', y.play.min >= n.playMin],
    ['tried', y.ideas >= n.ideas],
  ];
  return is.find(([, yes]) => yes)?.[0] ?? 'began';
}

/** From Mumbai by road, rounded. */
export const PLACES = [
  { name: 'Alibaug', km: 95 },
  { name: 'Pune', km: 150 },
  { name: 'Goa', km: 590 },
  { name: 'Bengaluru', km: 980 },
  { name: 'Delhi', km: 1420 },
  { name: 'Kolkata', km: 1960 },
] as const;
/** The nearest place that is between one and six times as far, in halves. */
export function walkTo(km: number): { name: string; times: number } | null {
  const p = PLACES.find((x) => km >= x.km && km / x.km <= 6) ?? (km > 0 && km / PLACES[5].km > 6 ? PLACES[5] : null);
  return p ? { name: p.name, times: Math.round((km / p.km) * 2) / 2 } : null;
}

/* ---- When it comes ---- */
export interface WrapNote {
  /** It has been open, by itself or by hand. */
  opened?: string;
  /** "More of what next year?" */
  more?: WrapWish;
}
export const WISHES = [
  { id: 'out', words: 'Days out', line: 'more days out' },
  { id: 'sleep', words: 'Early nights', line: 'more early nights' },
  { id: 'done', words: 'Finished things', line: 'more finished things' },
  { id: 'good', words: 'Nothing, it was good', line: null },
] as const;
export type WrapWish = (typeof WISHES)[number]['id'];
export function readWrapNote(value: string | null | undefined): WrapNote {
  try {
    const x = JSON.parse(value || '{}') as WrapNote;
    return x && typeof x === 'object' ? x : {};
  } catch {
    return {};
  }
}
/** The year that can be looked back on now: this one from 18:00 on 31 December, else the last. */
export function wrapYear(now: number): number | null {
  const day = dayKey(now, 0);
  const year = Number(day.slice(0, 4));
  const here = day === lastOf(year) && now >= dayStart(day, 0).getTime() + W.opensAt * 60_000 ? year : year - 1;
  return here >= W.firstYear ? here : null;
}
/** Does it open by itself now? Once, not long after, and never while something for both is on. */
export function wrapOpens(i: { now: number; opened: boolean; both: readonly { from: number; to: number }[]; busy: boolean }): number | null {
  const year = wrapYear(i.now);
  if (!year || i.opened || i.busy) return null;
  if (daysBetween(lastOf(year), dayKey(i.now, 0)) > W.opensDays) return null;
  return i.both.some((s) => i.now >= s.from && i.now < s.to) ? null : year;
}
/** "212 days in": how many days of a year are over, today included. */
export const daysIn = (year: number, today: string): number => (today < firstOf(year) ? 0 : daysBetween(firstOf(year), today > lastOf(year) ? lastOf(year) : today) + 1);
export const daysOfMonth = (year: number, month: number): number => Number(new Date(Date.UTC(year, month, 0)).getUTCDate());
