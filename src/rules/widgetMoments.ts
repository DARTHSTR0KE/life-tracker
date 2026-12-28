// What the widgets show from now on, worked out ahead: the app can stay closed for weeks, so the
// snapshot carries every change (midnight, sunset, lunch, the end of a film) with its time, and
// Android only picks the last one that has started.
import type { Lunch, Lunches } from './lunch';
import type { EventPlan } from './calendar';
import { addDays, dayFrom, dayKey, daysBetween, dayStart, istClock, minuteOfDay, type DayRule } from './day';
import { doingNow } from './doing';
import { changesAt, dayPart, mins, MY_DAY, settlesAt, type MyDay } from './myDay';
import { occurrences } from './notify';
import { kindOf } from './planKinds';
import { dayOff, planMoment, planSpan, shortName, spellOut, type PlanMoment, type TimedPlan } from './planTime';
import { isLunch, lightOf, liveDay, MOVIE_MAX_MIN, pictureNow, planPicture, READING_MIN, type LiveDay, type Picture, type PictureInput } from './scene';
import { titleOn, type SpecialDayData } from './specialDays';
import { lightAt, sunTimes, type Light, type LightMode } from './sun';
import { soloOf } from './onlyMine';
import type { Who } from './who';

/** How far ahead the changes are worked out. */
export const AHEAD_DAYS = 30;
const MIN = 60_000;
const HOUR = 3_600_000;
/** "Leave at 10:20" is said from this long before. */
const LEAVE_SOON = 60 * MIN;

/** The file: art/phone/<world>/<light>/<picture>.webp. */
export type WidgetArt = `${Picture}-${Light}`;

/** Instead of the first task. until: "Now, 38 min left" counts down to it. */
export interface LiveWords {
  title: string;
  line: string;
  until?: number;
  route: string;
}
export interface SceneMoment {
  /** From when (ms). */
  from: number;
  art: WidgetArt;
  live?: LiveWords;
  /** From a calendar event ("event@begin" on this phone): gone from the calendar, gone from here (WidgetModel.withoutGone). */
  event?: string;
}
export interface NextPlanMoment {
  from: number;
  art: WidgetArt;
  /** "Saturday", "Today, 19:00". */
  line: string;
  /** "Day out". {days} is filled in when drawn. */
  title: string;
  /** Where a tap goes (lifetracker://<route>). */
  route: string;
}

export type WidgetDay = SpecialDayData & LiveDay & { time?: string | null; who?: Who | null; with_name?: string | null };

/** When a day starts, in ms. */
export const startOf = (day: string, rule?: DayRule): number => dayStart(day, rule).getTime();
const atTime = (day: string, hm: string): number => Date.parse(`${day}T${hm}:00+05:30`);
const atMin = (day: string, min: number): number => Date.parse(`${day}T00:00:00+05:30`) + min * MIN;

/** When what is on now would be over by itself. */
const liveEnds = (days: readonly LiveDay[], rule: DayRule = 0, my: MyDay | null = null): number[] =>
  days.filter((d) => d.started_at).map((d) => (d.kind === 'movie_night' ? Date.parse(d.started_at!) + MOVIE_MAX_MIN * MIN : settlesAt(dayKey(d.started_at!, rule), rule, my)));

/** When the plans change what is shown. */
const planTimes = (plans: readonly TimedPlan[], now: number, rule?: DayRule): number[] => {
  const today = dayKey(now, rule);
  return spellOut(plans, today, addDays(today, AHEAD_DAYS)).flatMap((p) => {
    const s = planSpan(p, rule);
    return [...(s.leave < s.from ? [s.leave - LEAVE_SOON] : []), s.leave, s.from, s.to].filter((t) => t < now + AHEAD_DAYS * 24 * HOUR);
  });
};

/** The times in order from now, without repeats. */
const ahead = (now: number, times: readonly number[]) => [now, ...[...new Set(times)].filter((t) => t > now).sort((a, b) => a - b)];
/** Drops a moment that says the same as the one before it. */
function joined<T extends { from: number }>(list: T[]): T[] {
  const says = (m: T) => JSON.stringify({ ...m, from: 0 });
  return list.filter((m, i) => i === 0 || says(m) !== says(list[i - 1]));
}
const daysFrom = (now: number, rule?: DayRule) => Array.from({ length: AHEAD_DAYS }, (_, k) => addDays(dayKey(now, rule), k));

export type SceneAhead = Omit<PictureInput, 'lunch' | 'now' | 'focusOn' | 'onClock' | 'specialDays' | 'plans' | 'mentor' | 'exercising'> & {
  now: number;
  /** The clock that runs: its task, and when it ends. */
  focus: { title: string; ends: number } | null;
  /** The clock of a book, a film or a walk. */
  clock?: { picture: Picture; ends: number } | null;
  specialDays: readonly WidgetDay[];
  /** Plans, and events from the calendar (they carry `cal`). */
  plans: readonly (TimedPlan & { who?: Who | null; bag?: readonly { done: boolean }[] | null })[];
  lunch?: Lunches;
  /** The days he has lunch on his list already. */
  lunchDays?: ReadonlySet<string>;
  light?: LightMode;
  hideTitles?: boolean;
  /** "Only my own things": only him in every picture. */
  onlyMine?: boolean;
};

/** A game that nobody ended is over after this. */
export const GAME_MAX_MIN = 180;

const lunchTimes = (l: Lunch | null | undefined, d: string): number[] => (l ? [atTime(d, l.at), atTime(d, l.at) + l.min * MIN] : []);

/** When the picture can change by itself. */
export function sceneTimes(i: SceneAhead): number[] {
  const { rolloverMin: rule = 0 } = i;
  const my = i.myDay ?? null;
  const perDay = (d: string): number[] => {
    const sun = sunTimes(d);
    return [
      startOf(d, rule),
      ...(my ? changesAt(my) : [i.quiet.start, i.quiet.end]).map((t) => atTime(d, t)),
      ...(my ? [atMin(d, (mins(my.sleep) - 120 + 1440) % 1440)] : []),
      ...lunchTimes(i.lunch?.(d), d),
      ...((i.light ?? 'sun') === 'sun' ? [atMin(d, sun.rise), atMin(d, sun.set)] : []),
      atMin(d, 720),
      atMin(d, 1080),
    ];
  };
  return ahead(i.now, [
    ...(i.focus ? [i.focus.ends] : []),
    ...(i.clock ? [i.clock.ends] : []),
    ...(i.lastPagesAt ? [Date.parse(i.lastPagesAt) + READING_MIN * MIN] : []),
    ...(i.gameRunning ? [i.now + GAME_MAX_MIN * MIN] : []),
    ...liveEnds(i.specialDays, rule, my),
    ...planTimes(i.plans, i.now, rule),
    ...daysFrom(i.now, rule).flatMap(perDay),
  ]);
}

/** The picture at one moment from now on: what runs now ends when it would, and tomorrow is a new day. */
export function sceneAt(i: SceneAhead, t: number): { picture: Picture; light: Light; day: string; focusOn: string | null; lunch: Lunch | null } {
  const { rolloverMin: rule = 0 } = i;
  const my = i.myDay ?? null;
  const day = dayKey(t, rule);
  const still = day === dayKey(i.now, rule);
  const plans = i.plans.filter((p) => !p.event);
  const focusOn = i.focus && t < i.focus.ends ? i.focus.title : null;
  const off = i.specialDays.some((d) => !d.deleted_at && d.kind === 'date_day' && d.date === day) || !!dayOff(plans, t, rule);
  const lunch = off || i.lunchDays?.has(day) || i.plans.some((p) => p.start_date === day && isLunch(p.title)) ? null : (i.lunch?.(day) ?? null);
  const p = pictureNow({
    ...i, now: t, focusOn, lunch,
    onClock: i.clock && t < i.clock.ends ? i.clock.picture : null,
    gameRunning: i.gameRunning && t < i.now + GAME_MAX_MIN * MIN,
    unplanned: still && !!i.unplanned && dayPart(t, my ?? MY_DAY) === 'work',
    allDone: still && !!i.allDone,
    stepsMissing: still ? i.stepsMissing : true,
  });
  const picture = i.onlyMine ? soloOf(p) : p;
  return { picture, light: lightOf(picture, lightAt(t, i.light)), day, focusOn, lunch };
}

/** What Ro is doing on the Now widget, and what stands there instead of the first task. */
export function sceneMoments(i: SceneAhead): SceneMoment[] {
  const { rolloverMin: rule = 0, partner } = i;
  const my = i.myDay ?? null;
  const today = dayKey(i.now, rule);
  const [plans, calendar] = [i.plans.filter((p) => !p.event), i.plans.filter((p) => p.event)];
  return joined(
    sceneTimes(i).map((t): SceneMoment => {
      const { picture, light, day, focusOn, lunch } = sceneAt(i, t);
      const m: SceneMoment = { from: t, art: `${picture}-${light}` };
      if (focusOn !== null) return m;
      const said = wordsAt({ t, day, rule, my, plans, calendar, lunch, specialDays: i.specialDays, partner });
      if (!said) return day === today && i.unplanned && picture === 'plan' ? { ...m, live: { title: 'Plan your day', line: '2 minutes', route: 'plan' } } : m;
      const cal = said.event?.cal;
      return { ...m, live: cal && i.hideTitles ? { ...said.words, title: 'In your calendar' } : said.words, ...(cal ? { event: `${cal.event_id}@${Date.parse(cal.starts_at)}` } : {}) };
    }),
  );
}

const clock = (ms: number) => new Date(ms + 5.5 * HOUR).toISOString().slice(11, 16);

interface WordsInput {
  t: number;
  day: string;
  rule: DayRule;
  my: MyDay | null;
  plans: readonly TimedPlan[];
  calendar: readonly TimedPlan[];
  lunch: Lunch | null;
  specialDays: readonly WidgetDay[];
  partner: string;
}
/** What is on instead of a task: the way there, a date day, a plan, a call, lunch, a day away. */
function wordsAt(i: WordsInput): { words: LiveWords; event?: Partial<EventPlan> } | null {
  const { t, day, rule, plans } = i;
  const m = planMoment(plans, t, rule);
  const leave = m && (m.phase === 'today' || m.phase === 'now') ? planSpan(m.plan, rule) : null;
  if (leave && leave.leave < leave.from && t >= leave.leave - LEAVE_SOON && t < leave.from) {
    const off = t >= leave.leave || !!(m!.plan as { left_at?: string | null }).left_at;
    return { words: { title: m!.plan.title, line: off ? `At ${clock(leave.from)}` : `Leave at ${clock(leave.leave)}`, route: `us/plan/${m!.plan.id}` } };
  }
  const live = liveDay(i.specialDays, t, rule, i.my);
  const from = dayFrom(day, rule);
  const c = istClock(t);
  const [on] = doingNow({
    now: t, day, from, dayMin: minuteOfDay(c.hour * 60 + c.minute, from), lunch: i.lunch, plans, calendar: i.calendar, rule,
    live: live ? { id: live.id, kind: live.kind === 'date_day' ? 'date' : 'movie', title: titleOn(live, day, i.partner), from: t, to: null } : null,
  });
  if (on) {
    const route = on.kind === 'date' || on.kind === 'movie' ? `us/live/${on.id}` : on.kind === 'plan' ? `us/plan/${on.id}` : 'today';
    const words = { title: on.title, line: on.to === null || on.counts ? 'Now' : `Now, until ${clock(on.to)}`, ...(on.to !== null && on.counts ? { until: on.to } : {}), route };
    return { words, event: on.kind === 'event' ? (i.calendar.find((p) => p.id === on.id) as Partial<EventPlan>) : undefined };
  }
  return m ? awayWords(m, plans, t, rule) : null;
}

/** On a trip, or a day that belongs to a plan. */
function awayWords(m: PlanMoment<TimedPlan>, plans: readonly TimedPlan[], t: number, rule: DayRule): { words: LiveWords } | null {
  const { plan: p, phase } = m;
  const s = planSpan(p, rule);
  const route = `us/plan/${p.id}`;
  const last = WEEKDAY.format(new Date(`${s.last}T12:00:00Z`));
  if (phase === 'away') return { words: { title: `In ${shortName(p)}`, line: s.last === dayKey(t, rule) ? 'Home today' : `Until ${last}`, route } };
  if (phase === 'now') return { words: { title: p.title, line: kindOf(p) === 'trip' && s.last > s.first ? `Back on ${last}` : 'Now', route } };
  if (phase === 'today' && dayOff(plans, t, rule)?.id === p.id) return { words: { title: p.title, line: p.time && s.from > t ? `Today, ${p.time}` : 'Today', route } };
  return null;
}

const WEEKDAY = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
/** "Today, 19:00", "Tomorrow", "Saturday", "Sat 17 Jan". */
const whenLine = (date: string, inDays: number, time?: string | null) => {
  const at = new Date(`${date}T12:00:00Z`);
  if (inDays === 0) return time ? `Today, ${time}` : 'Today';
  return inDays === 1 ? 'Tomorrow' : inDays < 7 ? WEEKDAY.format(at) : SHORT.format(at).replace(',', '');
};

/** The next-plan widget: what is on, the next one, or the days together. */
export function nextPlanMoments(i: { now: number; rolloverMin?: DayRule; myDay?: MyDay | null; specialDays: readonly WidgetDay[]; plans?: readonly (TimedPlan & { who?: Who | null })[]; partner: string; light?: LightMode; onlyMine?: boolean }): NextPlanMoment[] {
  const { rolloverMin: rule = 0, partner, onlyMine } = i;
  const only = <P extends Picture>(p: P): P => (onlyMine ? soloOf(p) : p);
  const plans = i.plans ?? [];
  const today = dayKey(i.now, rule);
  const last = addDays(today, 366);
  /** By day or by night: when it begins; without a time as it looks best. */
  const art = (p: Picture, date: string, time: string | null | undefined, else_: Light): WidgetArt => `${p}-${lightOf(p, i.light && i.light !== 'sun' ? i.light : time ? lightAt(atTime(date, time)) : else_)}`;
  const booked = i.specialDays
    .filter((d) => !d.deleted_at)
    .flatMap((d) => {
      const theirs = (d.kind === 'birthday' && d.group === 'partner') || d.kind === 'anniversary';
      if (d.kind !== 'date_day' && d.kind !== 'movie_night' && !theirs) return [];
      return occurrences(d, today, last).map((date) => ({ d, date, theirs }));
    })
    .sort((a, b) => a.date.localeCompare(b.date) || Number(a.theirs) - Number(b.theirs));
  const coming = spellOut(plans, today, addDays(today, AHEAD_DAYS * 2)).filter((p) => !p.deleted_at).map((p) => ({ p, s: planSpan(p, rule) }));
  const times = ahead(i.now, [...liveEnds(i.specialDays, rule, i.myDay), ...planTimes(plans, i.now, rule), ...daysFrom(i.now, rule).map((d) => startOf(addDays(d, 1), rule))]);
  return joined(
    times.map((t): NextPlanMoment => {
      const day = dayKey(t, rule);
      const live = liveDay(i.specialDays, t, rule, i.myDay ?? null);
      if (live) return { from: t, art: `${only<Picture>(live.kind === 'date_day' ? 'date' : live.apart ? 'apart' : 'movie')}-${lightAt(t, i.light)}` as WidgetArt, title: titleOn(live, day, partner), line: 'Now', route: `us/live/${live.id}` };
      // Her birthday and your anniversaries show on the day itself, dates and films before too.
      const next = booked.find((b) => (b.theirs ? b.date === day : b.date >= day));
      const plan = coming.filter(({ s }) => s.to > t).sort((a, b) => a.s.leave - b.s.leave)[0];
      if (plan && !(next && next.date <= plan.s.first)) {
        const { p, s } = plan;
        const on = s.leave <= t;
        const title = kindOf(p) === 'trip' ? shortName(p) : p.title;
        const picture = only(planPicture(p, partner) ?? 'walk');
        return { from: t, art: art(picture, s.first, p.time, 'day'), title, line: on ? (s.last > day ? `Until ${WEEKDAY.format(new Date(`${s.last}T12:00:00Z`))}` : 'Now') : whenLine(s.first, daysBetween(day, s.first), p.time), route: `us/plan/${p.id}` };
      }
      if (!next && onlyMine) return { from: t, art: `walk-${lightAt(t, i.light)}`, title: 'Nothing planned yet', line: 'Add a plan', route: 'us/plans/new' };
      if (!next) return { from: t, art: `date-${lightAt(t, i.light)}`, title: '{days}', line: 'Together', route: 'us' };
      const { d, date } = next;
      if (next.theirs) return { from: t, art: `date-${lightAt(t, i.light)}`, title: titleOn(d, date, partner), line: 'Today', route: `us/days/${d.id}` };
      return { from: t, art: art(only<Picture>(d.kind === 'date_day' ? 'date' : d.apart ? 'apart' : 'movie'), date, d.time, 'night'), title: titleOn(d, date, partner), line: whenLine(date, daysBetween(day, date), d.time), route: `us/plan/${d.id}` };
    }),
  );
}
