// What the widgets show from now on, worked out ahead: the app can stay closed for weeks, so the
// snapshot carries every change (midnight, quiet hours, the end of a film) with its time, and
// Android only picks the last one that has started.
import { addDays, dayKey, daysBetween, dayStart, type DayRule } from './day';
import { changesAt } from './myDay';
import { occurrences } from './notify';
import { activityNow, liveDay, MOVIE_MAX_MIN, READING_MIN, type Activity, type LiveDay, type SceneInput } from './scene';
import { titleOn, type SpecialDayData } from './specialDays';

/** How far ahead the changes are worked out. */
export const AHEAD_DAYS = 30;
const HOUR = 3_600_000;

/** Which picture (src/scenes/widgetArt.ts). 'street' is the walk: day or night, and which stretch, is picked when drawn. */
export type WidgetArt = 'street' | 'work' | 'read' | 'game' | 'sleep' | 'booked' | 'date' | 'movie' | 'apart';
const ART: Record<Activity, WidgetArt> = { date: 'date', movie: 'movie', movie_apart: 'apart', sleep: 'sleep', work: 'work', game: 'game', read: 'read', ready: 'booked', walk: 'street' };

export interface SceneMoment {
  /** From when (ms). */
  from: number;
  art: WidgetArt;
  /** A date day or movie night going on: these words instead of the task. */
  live?: { title: string; line: string; route: string };
}
export interface DateMoment {
  from: number;
  art: WidgetArt;
  /** One or two lines. {days} is filled in when drawn. */
  title: string;
  line: string;
  /** Where a tap goes (lifetracker://<route>). */
  route: string;
  /** Nothing is booked: Ar may lean in and ask. */
  ask?: boolean;
}

export type WidgetDay = SpecialDayData & LiveDay & { time?: string | null };

/** When a day starts, in ms. */
export const startOf = (day: string, rule?: DayRule): number => dayStart(day, rule).getTime();
const atTime = (day: string, hm: string): number => Date.parse(`${day}T${hm}:00+05:30`);

const LIVE_WORDS = { date: ['Date day', 'Enjoy it'], movie: ['Movie night', 'Phone away'], apart: ['Movie night', 'Enjoy the film'] } as const;
const liveWords = (d: LiveDay) => {
  const art = d.kind === 'date_day' ? 'date' : d.apart ? 'apart' : 'movie';
  return { art, words: { title: LIVE_WORDS[art][0], line: LIVE_WORDS[art][1], route: `live/${d.id}` } } as const;
};
/** When what is on now would be over by itself. */
const liveEnds = (days: readonly LiveDay[]): number[] => days.filter((d) => d.started_at && d.kind === 'movie_night').map((d) => Date.parse(d.started_at!) + MOVIE_MAX_MIN * 60_000);

/** The times in order from now, without repeats. */
const ahead = (now: number, times: readonly number[]) => [now, ...[...new Set(times)].filter((t) => t > now).sort((a, b) => a - b)];
/** Drops a moment that says the same as the one before it. */
function joined<T extends { from: number }>(list: T[]): T[] {
  const says = (m: T) => JSON.stringify({ ...m, from: 0 });
  return list.filter((m, i) => i === 0 || says(m) !== says(list[i - 1]));
}

/** What Ro is doing on the Today widget. */
export function sceneMoments(i: Omit<SceneInput, 'now' | 'focusRunning'> & { now: number; focusEndsAt: number | null; specialDays: readonly WidgetDay[] }): SceneMoment[] {
  const today = dayKey(i.now, i.rolloverMin);
  const days = Array.from({ length: AHEAD_DAYS }, (_, k) => addDays(today, k));
  const times = ahead(i.now, [
    ...(i.focusEndsAt ? [i.focusEndsAt] : []),
    ...(i.lastPagesAt ? [Date.parse(i.lastPagesAt) + READING_MIN * 60_000] : []),
    ...(i.gameRunning ? [i.now + 4 * HOUR] : []),
    ...liveEnds(i.specialDays),
    ...days.flatMap((d) => [startOf(d, i.rolloverMin), ...(i.myDay ? changesAt(i.myDay) : [i.quiet.start, i.quiet.end]).map((t) => atTime(d, t))]),
  ]);
  return joined(
    times.map((t): SceneMoment => {
      const art = ART[activityNow({ ...i, now: t, focusRunning: !!i.focusEndsAt && t < i.focusEndsAt, gameRunning: i.gameRunning && t < i.now + 4 * HOUR })];
      const live = liveDay(i.specialDays, t, i.rolloverMin);
      return live ? { from: t, art, live: liveWords(live).words } : { from: t, art };
    }),
  );
}

const WEEKDAY = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
/** "Sunday, 17:00" this week, "Sun 17 Jan, 17:00" later. */
const whenLine = (date: string, inDays: number, time?: string | null) => {
  const at = new Date(`${date}T12:00:00Z`);
  const day = inDays < 7 ? WEEKDAY.format(at) : SHORT.format(at).replace(',', '');
  return time ? `${day}, ${time}` : day;
};
const inWords = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

/** The Date day widget: on now, the next one, or the days together. */
export function dateMoments(i: { now: number; rolloverMin?: DayRule; specialDays: readonly WidgetDay[]; partner: string }): DateMoment[] {
  const today = dayKey(i.now, i.rolloverMin);
  const last = addDays(today, 366);
  const booked = i.specialDays
    .filter((d) => !d.deleted_at)
    .flatMap((d) => {
      const theirs = (d.kind === 'birthday' && d.group === 'partner') || d.kind === 'anniversary';
      if (d.kind !== 'date_day' && d.kind !== 'movie_night' && !theirs) return [];
      return occurrences(d, today, last).map((date) => ({ d, date, theirs }));
    })
    .sort((a, b) => a.date.localeCompare(b.date) || Number(a.theirs) - Number(b.theirs));
  const times = ahead(i.now, [...liveEnds(i.specialDays), ...Array.from({ length: AHEAD_DAYS }, (_, k) => startOf(addDays(today, k + 1), i.rolloverMin))]);
  return joined(
    times.map((t): DateMoment => {
      const live = liveDay(i.specialDays, t, i.rolloverMin);
      if (live) {
        const { art, words } = liveWords(live);
        return { from: t, art, ...words };
      }
      const day = dayKey(t, i.rolloverMin);
      // Her birthday and your anniversaries show on the day itself, dates and films before too.
      const next = booked.find((b) => (b.theirs ? b.date === day : b.date >= day));
      if (!next) return { from: t, art: 'street', title: '{days}', line: 'together', route: 'us', ask: true };
      const { d, date } = next;
      const n = daysBetween(day, date);
      if (next.theirs) return { from: t, art: 'date', title: titleOn(d, date, i.partner), line: 'today', route: 'us/days' };
      const film = d.kind === 'movie_night';
      return {
        from: t,
        art: 'date',
        title: `${film ? 'Movie night' : 'Date day'}\n${inWords(n)}`,
        line: n === 0 ? (d.time ?? (film && d.film ? d.film : 'All day')) : whenLine(date, n, d.time),
        route: film ? 'us/days' : `us/days/${d.id}/plan`,
      };
    }),
  );
}
