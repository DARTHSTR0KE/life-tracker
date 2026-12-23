// What the widgets show from now on, worked out ahead: the app can stay closed for weeks, so the
// snapshot carries every change (midnight, quiet hours, the end of a film) with its time, and
// Android only picks the last one that has started.
import { addDays, dayKey, daysBetween, dayStart, type DayRule } from './day';
import { changesAt, settlesAt, type MyDay } from './myDay';
import type { EventPlan } from './calendar';
import { occurrences } from './notify';
import { nowScene, liveDay, MOVIE_MAX_MIN, READING_MIN, type Activity, type LiveDay, type SceneInput } from './scene';
import { titleOn, type SpecialDayData } from './specialDays';
import { KIND_NAME, kindOf } from './planKinds';
import { dayOff, planMoment, planSpan, shortName, spellOut, type PlanMoment, type TimedPlan } from './planTime';

/** How far ahead the changes are worked out. */
export const AHEAD_DAYS = 30;
const HOUR = 3_600_000;

/** Which picture (src/scenes/widgetArt.ts). 'street' is the walk: day or night, and which stretch, is picked when drawn. */
export type WidgetArt = 'street' | 'work' | 'read' | 'game' | 'sleep' | 'booked' | 'date' | 'movie' | 'apart' | `plan_${string}`;
const ART: Record<Exclude<Activity, 'plan'>, WidgetArt> = { date: 'date', movie: 'movie', movie_apart: 'apart', sleep: 'sleep', work: 'work', game: 'game', read: 'read', ready: 'booked', walk: 'street' };

export interface SceneMoment {
  /** From when (ms). */
  from: number;
  art: WidgetArt;
  /** A date day or movie night going on: these words instead of the task. */
  live?: { title: string; line: string; route: string };
  /** From a calendar event ("event@begin" on this phone): gone from the calendar, gone from here (WidgetModel.withoutGone). */
  event?: string;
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

/** A plan's picture: plan_flight, plan_two_wheeler_pair. */
export const planArt = (m: Pick<PlanMoment<TimedPlan>, 'scene' | 'pair'>): WidgetArt => (m.scene ? `plan_${m.scene.replace('-', '_')}${m.pair ? '_pair' : ''}` : 'street');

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
const liveEnds = (days: readonly LiveDay[], rule: DayRule = 0, my: MyDay | null = null): number[] =>
  days.filter((d) => d.started_at).map((d) => (d.kind === 'movie_night' ? Date.parse(d.started_at!) + MOVIE_MAX_MIN * 60_000 : settlesAt(dayKey(d.started_at!, rule), rule, my)));

/** When the plans change what is shown. */
const planTimes = (plans: readonly TimedPlan[], now: number, rule?: DayRule): number[] => {
  const today = dayKey(now, rule);
  return spellOut(plans, today, addDays(today, AHEAD_DAYS)).flatMap((p) => {
    const s = planSpan(p, rule);
    return [s.leave, s.from, s.to].filter((t) => t < now + AHEAD_DAYS * 24 * HOUR);
  });
};

/** The times in order from now, without repeats. */
const ahead = (now: number, times: readonly number[]) => [now, ...[...new Set(times)].filter((t) => t > now).sort((a, b) => a - b)];
/** Drops a moment that says the same as the one before it. */
function joined<T extends { from: number }>(list: T[]): T[] {
  const says = (m: T) => JSON.stringify({ ...m, from: 0 });
  return list.filter((m, i) => i === 0 || says(m) !== says(list[i - 1]));
}

/** What Ro is doing on the Today widget. */
export function sceneMoments(i: Omit<SceneInput, 'now' | 'focusRunning'> & { now: number; focusEndsAt: number | null; specialDays: readonly WidgetDay[]; hideTitles?: boolean }): SceneMoment[] {
  const today = dayKey(i.now, i.rolloverMin);
  const days = Array.from({ length: AHEAD_DAYS }, (_, k) => addDays(today, k));
  const times = ahead(i.now, [
    ...(i.focusEndsAt ? [i.focusEndsAt] : []),
    ...(i.lastPagesAt ? [Date.parse(i.lastPagesAt) + READING_MIN * 60_000] : []),
    ...(i.gameRunning ? [i.now + 4 * HOUR] : []),
    ...liveEnds(i.specialDays, i.rolloverMin, i.myDay),
    ...planTimes(i.plans ?? [], i.now, i.rolloverMin),
    ...days.flatMap((d) => [startOf(d, i.rolloverMin), ...(i.myDay ? changesAt(i.myDay) : [i.quiet.start, i.quiet.end]).map((t) => atTime(d, t))]),
  ]);
  return joined(
    times.map((t): SceneMoment => {
      const { activity, plan } = nowScene({ ...i, anyEve: true, now: t, focusRunning: !!i.focusEndsAt && t < i.focusEndsAt, gameRunning: i.gameRunning && t < i.now + 4 * HOUR });
      const art = activity === 'plan' ? planArt(plan!) : ART[activity];
      const live = liveDay(i.specialDays, t, i.rolloverMin, i.myDay ?? null);
      if (live) return { from: t, art, live: liveWords(live).words };
      const words = plan && (activity === 'plan' || activity === 'walk') ? planWordsAt(plan, i.plans!, t, i.rolloverMin) : null;
      if (!words) return { from: t, art };
      const cal = (plan!.plan as Partial<EventPlan>).cal;
      return cal ? { from: t, art, live: i.hideTitles ? { ...words, title: 'In your calendar' } : words, event: `${cal.event_id}@${Date.parse(cal.starts_at)}` } : { from: t, art, live: words };
    }),
  );
}

const clock = (ms: number) => new Date(ms + 5.5 * HOUR).toISOString().slice(11, 16);
/** Instead of the task: a plan that is on, or a day that belongs to it. */
function planWordsAt(m: PlanMoment<TimedPlan>, plans: readonly TimedPlan[], t: number, rule?: DayRule): SceneMoment['live'] | null {
  const { plan: p, phase } = m;
  const s = planSpan(p, rule);
  const trip = kindOf(p) === 'trip';
  const last = WEEKDAY.format(new Date(`${s.last}T12:00:00Z`));
  if (phase === 'away') return { title: `In ${shortName(p)}`, line: s.last === dayKey(t, rule) ? 'Home today' : `Until ${last}`, route: 'today' };
  if (phase === 'now') return { title: p.title, line: trip ? (s.last > s.first ? `Back on ${last}` : 'Have a good trip') : s.to - t < 12 * HOUR && p.time ? `Until ${clock(s.to)}` : 'Enjoy it', route: 'today' };
  if (phase === 'today' && dayOff(plans, t, rule)?.id === p.id) return { title: p.title, line: p.time && s.from > t ? `Today, ${p.time}` : 'The rest can wait', route: 'today' };
  return null;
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
export function dateMoments(i: { now: number; rolloverMin?: DayRule; myDay?: MyDay | null; specialDays: readonly WidgetDay[]; plans?: readonly TimedPlan[]; partner: string }): DateMoment[] {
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
  const plans = i.plans ?? [];
  const times = ahead(i.now, [...liveEnds(i.specialDays, i.rolloverMin, i.myDay), ...planTimes(plans, i.now, i.rolloverMin), ...Array.from({ length: AHEAD_DAYS }, (_, k) => startOf(addDays(today, k + 1), i.rolloverMin))]);
  return joined(
    times.map((t): DateMoment => {
      const live = liveDay(i.specialDays, t, i.rolloverMin, i.myDay ?? null);
      if (live) {
        const { art, words } = liveWords(live);
        return { from: t, art, ...words };
      }
      const day = dayKey(t, i.rolloverMin);
      // Her birthday and your anniversaries show on the day itself, dates and films before too.
      const next = booked.find((b) => (b.theirs ? b.date === day : b.date >= day));
      const m = planMoment(plans, t, i.rolloverMin, true);
      if (m?.scene && !(next && next.date <= planSpan(m.plan, i.rolloverMin).first)) {
        const { plan: p, phase } = m;
        const name = kindOf(p) === 'trip' ? shortName(p) : KIND_NAME[kindOf(p)];
        return { from: t, art: planArt(m), title: `${name}\n${phase === 'eve' ? 'tomorrow' : 'today'}`, line: p.time ?? 'All day', route: `us/plans?open=${p.id}` };
      }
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
