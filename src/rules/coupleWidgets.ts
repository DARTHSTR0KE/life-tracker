// The special-day widgets (docs/FEATURE-CHARACTERS-V2.md "Special-day widgets",
// design/characters-v2/PairWidgets.dc.html): "Date day tomorrow", the movie-night countdown and
// "N days together". Pure: built into the widget snapshot, Kotlin only lays it out.
import { addDays, istClock } from './day';
import { clock12, currentStop, daysTogether, fillPartner, MOVIE_PAUSE_MIN, onDate, upcoming, type SpecialDayData } from './specialDays';

/** Pre-rendered couple pictures (scripts/widget-art.mjs → couple_<theme>_<scene>.png). */
export const COUPLE_SCENES = ['sway', 'highfive', 'movie', 'together'] as const;
export type CoupleWidgetScene = (typeof COUPLE_SCENES)[number];

export interface CoupleCard {
  title: string;
  line: string;
  scene: CoupleWidgetScene;
  /** Route the tap opens (lifetracker://<route>). */
  route: string;
  /** Movie night: when it starts (ms), for the countdown; null once started. */
  startsAt: number | null;
}

export interface CoupleWidgets {
  /** The 4×2: date day tomorrow (from 17:00 the day before), the date day itself, or the next special day. */
  date: CoupleCard;
  /** The 2×2 countdown: tonight's movie night, or the next one. */
  movie: CoupleCard;
  /** The small one: "224 days together". */
  together: { n: number | null; line: string };
}

interface PlanDay extends SpecialDayData {
  id: string;
  plan?: readonly { time: string | null; title: string }[];
  plan_final?: boolean;
  started_at?: string | null;
}

const TOMORROW_FROM_H = 17;
const hmOf = (now: Date) => {
  const c = istClock(now);
  return `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`;
};
const inWords = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

/** Start of a movie night in ms: date + time in IST. */
export const movieStartMs = (date: string, time: string | null) => new Date(`${date}T${time ?? '21:00'}:00+05:30`).getTime();

export function coupleWidgets(days: readonly PlanDay[], today: string, now: Date, partner: string): CoupleWidgets {
  const hour = istClock(now).hour;
  const together = daysTogether(days, today);
  const togetherLine = together === null ? `Add “made it official” in Special days` : `${together.toLocaleString('en-IN')} ${together === 1 ? 'day' : 'days'} together`;

  // Date day widget.
  let date: CoupleCard;
  const dateToday = onDate(days, today).find((d) => d.kind === 'date_day');
  const dateTomorrow = onDate(days, addDays(today, 1)).find((d) => d.kind === 'date_day');
  if (dateToday) {
    const plan = dateToday.plan ?? [];
    const i = currentStop(plan, hmOf(now));
    const stop = i >= 0 ? plan[i] : null;
    date = {
      title: fillPartner(dateToday.title, partner),
      line: stop ? `${stop.time ? `${clock12(stop.time)} · ` : ''}${stop.title}` : 'All day, together',
      scene: 'highfive',
      route: '',
      startsAt: null,
    };
  } else if (dateTomorrow && hour >= TOMORROW_FROM_H) {
    date = {
      title: 'Date day tomorrow',
      line: dateTomorrow.plan_final ? `Plan’s final. See you, ${partner}` : 'Finalise the plan',
      scene: 'sway',
      route: `special/${dateTomorrow.id}/plan`,
      startsAt: null,
    };
  } else {
    const next = upcoming(days, today, partner).find((u) => u.day.kind === 'date_day' || u.day.kind === 'movie_night' || u.day.group === 'partner' || u.day.kind === 'anniversary');
    date = next
      ? { title: next.title, line: inWords(next.inDays).replace(/^./, (c) => c.toUpperCase()), scene: 'together', route: next.day.kind === 'date_day' ? `special/${next.day.id}/plan` : 'special', startsAt: null }
      : { title: togetherLine, line: 'Plan a date day in Special days', scene: 'together', route: 'special', startsAt: null };
  }

  // Movie night widget.
  let movie: CoupleCard;
  const movieToday = onDate(days, today).find((d) => d.kind === 'movie_night');
  const movieEnds = movieToday ? (movieToday.started_at ? Date.parse(movieToday.started_at) : movieStartMs(today, movieToday.time ?? null)) + MOVIE_PAUSE_MIN * 60_000 : 0;
  if (movieToday && now.getTime() < movieEnds) {
    const start = movieStartMs(today, movieToday.time ?? null);
    const on = !!movieToday.started_at || now.getTime() >= start;
    movie = {
      title: movieToday.film ? `Movie night · ${movieToday.film}` : 'Movie night',
      line: on ? `On now with ${partner}` : `With ${partner} at ${clock12(movieToday.time ?? '21:00')}`,
      scene: 'movie',
      route: '',
      startsAt: on ? null : start,
    };
  } else {
    const next = upcoming(days, addDays(today, 1), partner).find((u) => u.day.kind === 'movie_night');
    movie = next
      ? { title: 'Movie night', line: `${inWords(next.inDays + 1).replace(/^./, (c) => c.toUpperCase())}, ${clock12(next.day.time ?? '21:00')}`, scene: 'movie', route: 'special', startsAt: null }
      : { title: 'Movie night', line: 'None planned yet. Add one in Special days', scene: 'movie', route: 'special', startsAt: null };
  }

  return { date, movie, together: { n: together, line: togetherLine } };
}
