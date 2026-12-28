// What the watch needs (docs/FEATURE-WATCH-FACE.md): today's and tomorrow's timed plans, and what
// Ro does by day or at night (watchNow.ts). Everything carries its time, so the watch can go on
// by itself for as long as the phone is away. The phone's 15-minute job puts new calendar events in
// by itself (WidgetModel.withEvents), so what an event looks like here is the same there.
import { addDays, dayKey, dayStart, type DayRule } from './day';
import type { CalEvent, EventPlan } from './calendar';
import { eveningOf, lateUntil, settlesAt, type MyDay } from './myDay';
import type { WatchAsk, WatchClock } from './notes';
import { occurrences } from './notify';
import { kindOf, namelessPlan } from './planKinds';
import { dayOff, manyDays, plansOfDay, planSpan, shortName, type TimedPlan } from './planTime';
import type { RemotePart } from './remote';
import { todayTasks, type RouteTask } from './route';
import { MOVIE_MAX_MIN } from './scene';
import { daysTogether, fillPartner, MOVIE_PAUSE_MIN, sortPlan, type SpecialDayData } from './specialDays';
import { ROAD, SCENES, type WatchKind } from './watchHours';
import type { WatchNow } from './watchNow';
import { faceOf } from './watchPictures';
import type { ThemeId } from '../theme/vocabulary';

export interface WatchPlan {
  id: string;
  title: string;
  /** When it starts (ms). */
  at: number;
  /** Done from then on; null: not (yet). A plan is done when it is over, a task when he ticked it. */
  doneAt: number | null;
  /** Its words stay on the face until then (a date, a film). */
  until: number | null;
  /** Said instead of the title and its time once it is on: "Together". */
  on?: string;
  /** Where a tap goes on the phone. */
  route: string;
}
export interface WatchDay {
  /** When this day starts and ends (ms): nothing of it is shown after that. */
  from: number;
  to: number;
  plans: WatchPlan[];
}
/** A date's tasks, from its midnight on. open: their ids, so a tick on a widget can take one off. */
export interface WatchCount {
  from: number;
  open: string[];
  /** Its meetings that he hasn't ticked (meetings.ts). */
  meets: string[];
  /** Something was done. */
  done: boolean;
}
export interface WatchPart {
  theme: ThemeId;
  days: WatchDay[];
  /** The phone's picture and its light, from when on, known until `nowTo`. */
  now: WatchNow[];
  nowTo: number;
  /** Which of the two faces, from when on. */
  faces: { from: number; kind: WatchKind }[];
  /** Hours: where the road starts and ends, and when he sleeps. */
  road: { from: number; to: number; angle: number; sweep: number; sleep: number; wake: number };
  counts: WatchCount[];
  /** `free` and `done` are for a watch app from before round 2: the phone puts "4 to do" there. */
  words: { done: string; free: string; night: string };
  /** {n}: how many are open. */
  say: { todo: string; left: string; done: string; free: string };
  /** What it asks and says by itself, and the clock that runs (notes.ts). */
  asks: WatchAsk[];
  clock: WatchClock | null;
  /** How long his short clock is, in minutes: "Good" on the watch starts one there. */
  round: number;
  /** The watch as a remote (remote.ts). */
  remote: RemotePart | null;
}

const MIN = 60_000;
/** No name in a title: what it is, and once it is on, that they are at it. */
type SpecialKind = 'date' | 'movie' | 'apart';
const CALLED = { date: 'Date day', movie: 'Movie night', apart: 'Movie night' } as const;
const CALLED_PLAIN = { date: 'Day out', movie: 'Film', apart: 'Film' } as const;
function saidOf(kind: SpecialKind, together: number | null): string {
  if (kind === 'apart') return 'Each at home';
  return kind === 'date' && together ? `Day ${together.toLocaleString('en-IN')} together` : 'Together';
}
/** "Dinner with {partner}" is "Dinner" there. */
const stopTitle = (title: string): string => fillPartner(namelessPlan({ title, with_name: title.includes('{partner}') ? 'x' : null }).title, 'Ar');
const atTime = (day: string, hm: string) => Date.parse(`${day}T${hm}:00+05:30`);
/** A stop of a date day only has a time: 00:30 is that night, not the morning before. */
const thatNight = (day: string, hm: string, my: MyDay | null) => {
  const t = atTime(day, hm);
  return t < atTime(day, '00:00') + lateUntil(my) * MIN ? t + 24 * 60 * MIN : t;
};

export type WatchSpecial = SpecialDayData & { apart?: boolean; plan?: readonly { id: string; time: string | null; title: string }[] | null };
/** A date day or film that was ended by hand, so its planned time doesn't bring it back. */
export interface Ended {
  id: string;
  day: string;
}
export interface WatchInput {
  now: Date;
  /** What the phone shows from now on (watchNow.ts). */
  pictures?: { list: readonly WatchNow[]; to: number };
  day: string;
  rolloverMin?: DayRule;
  myDay?: MyDay | null;
  theme: ThemeId;
  tasks: readonly (RouteTask & { completed_at?: string | null })[];
  plans: readonly TimedPlan[];
  specialDays: readonly WatchSpecial[];
  /** From the calendars he shows, without the ones that are his plans or tasks. */
  events?: readonly CalEvent[];
  /** The timed events still to come or not ticked yet: the second number of a day. */
  meetings?: readonly EventPlan[];
  /** "Hide titles on the lock screen". */
  hideTitles?: boolean;
  ended?: Ended | null;
  partner: string;
  /** "Only my own things": a day out and a film are just that. */
  onlyMine?: boolean;
  asks?: readonly WatchAsk[];
  clock?: WatchClock | null;
  round?: number;
  remote?: RemotePart | null;
}

interface Special {
  d: WatchSpecial;
  day: string;
  kind: SpecialKind;
  from: number;
  to: number;
}
/** Date days and films with their times: when he started them, else when they are planned. */
function specials(i: WatchInput): Special[] {
  const my = i.myDay ?? null;
  // A date day that is still on at 00:30 is last night's.
  const tonight = eveningOf(i.now, i.rolloverMin ?? 0, my);
  return i.specialDays
    .filter((d) => !d.deleted_at && (d.kind === 'date_day' || d.kind === 'movie_night'))
    .flatMap((d) => occurrences(d, tonight, addDays(i.day, 2)).map((day) => ({ d, day })))
    .flatMap(({ d, day }): Special[] => {
      // Ended after midnight, it is still the one from the evening before.
      if (i.ended?.id === d.id && (i.ended.day === day || i.ended.day === addDays(day, 1))) return [];
      const dayEnd = settlesAt(day, i.rolloverMin ?? 0, my);
      const started = d.started_at && (day === i.day || day === tonight) && [day, addDays(day, 1)].includes(dayKey(d.started_at, i.rolloverMin)) ? Date.parse(d.started_at) : null;
      if (d.kind === 'date_day') {
        const first = sortPlan(d.plan ?? [], lateUntil(my)).find((p) => p.time)?.time ?? d.time;
        // Without a time the whole day is theirs, from when the road starts.
        const planned = first ? thatNight(day, first, my) : atTime(day, `${String(ROAD.from).padStart(2, '0')}:00`);
        return [{ d, day, kind: 'date', from: started === null ? planned : Math.min(started, planned), to: dayEnd }];
      }
      const kind = d.apart ? 'apart' : 'movie';
      if (started !== null) return [{ d, day, kind, from: started, to: started + MOVIE_MAX_MIN * MIN }];
      if (!d.time) return [];
      const from = atTime(day, d.time);
      return [{ d, day, kind, from, to: from + MOVIE_PAUSE_MIN * MIN }];
    });
}

/** Which of the two faces from when on: the one that can move the picture. Nothing known: every day's. */
export function watchFaces(now: readonly WatchNow[], to: number): WatchPart['faces'] {
  const all = [...now.map((m) => ({ from: m.from, kind: faceOf(m.n) })), { from: to, kind: '' as const }];
  return all.filter((f, n) => (n === 0 ? now.length > 0 : f.kind !== all[n - 1].kind));
}

/** On a date day or away, open tasks wait. */
const waitsOn = (i: WatchInput, day: string): boolean =>
  i.specialDays.some((d) => !d.deleted_at && d.kind === 'date_day' && d.date === day) || !!dayOff(i.plans, day === i.day ? i.now : dayStart(day, i.rolloverMin).getTime(), i.rolloverMin);

export const BUSY = 'Busy';
/** The events that start on a date. All-day ones have no place on the road. */
const eventsOf = (i: WatchInput, day: string): WatchPlan[] =>
  (i.events ?? [])
    .filter((e) => !e.all_day && dayKey(e.starts_at, i.rolloverMin) === day)
    .map((e) => ({ id: `cal:${e.event_id ?? e.id}@${Date.parse(e.starts_at)}`, title: i.hideTitles ? BUSY : e.title, at: Date.parse(e.starts_at), doneAt: Date.parse(e.ends_at), until: null, route: 'today' }));

/** Everything of one date with a time. */
function plansOf(i: WatchInput, day: string): WatchPlan[] {
  const from = dayStart(day, i.rolloverMin).getTime();
  const my = i.myDay ?? null;
  const out: WatchPlan[] = eventsOf(i, day);
  const special = specials(i).filter((s) => s.day === day);
  for (const s of special) {
    const stops = s.kind === 'date' ? sortPlan(s.d.plan ?? [], lateUntil(my)).filter((p) => p.time) : [];
    const route = s.kind === 'date' ? `us/days/${s.d.id}/plan` : 'us/days';
    if (stops.length) {
      const at = stops.map((p) => thatNight(day, p.time!, my));
      stops.forEach((p, n) => out.push({ id: `${s.d.id}:${p.id}`, title: stopTitle(p.title), at: at[n], doneAt: at[n + 1] ?? s.to, until: at[n + 1] ?? s.to, route }));
    } else if (s.d.time || s.kind !== 'date') out.push({ id: s.d.id, ...(i.onlyMine ? { title: CALLED_PLAIN[s.kind] } : { title: CALLED[s.kind], on: saidOf(s.kind, daysTogether(i.specialDays, day)) }), at: s.d.time ? (s.kind === 'date' ? thatNight(day, s.d.time, my) : atTime(day, s.d.time)) : s.from, doneAt: s.to, until: s.to, route });
  }
  for (const p of plansOfDay(i.plans, day, i.rolloverMin)) {
    const s = planSpan(p, i.rolloverMin);
    const trip = kindOf(p) === 'trip';
    const route = `us/plans?open=${p.id}`;
    // A trip is on its way once it has started; its last day has the way home.
    if (s.first === day && p.time) out.push({ id: p.id, title: trip ? shortName(p) : p.title, at: s.from, doneAt: trip || manyDays(p) ? s.from : s.to, until: null, route });
    else if (trip && s.last === day && s.first < day && p.end_time) out.push({ id: p.id, title: 'Home', at: s.to, doneAt: s.to, until: null, route });
  }
  // As on Today: on a date day or away, open tasks wait, but not in the night before it. What he did stays.
  const waits = waitsOn(i, day);
  for (const t of i.tasks) {
    if (t.deleted_at || t.plan_day !== day || !t.plan_time) continue;
    const done = t.status === 'done';
    if (!done && (t.status !== 'open' || (waits && atTime(day, t.plan_time) >= atTime(day, '00:00') + lateUntil(my) * MIN))) continue;
    out.push({ id: t.id, title: t.title, at: atTime(day, t.plan_time), doneAt: done ? (t.completed_at ? Date.parse(t.completed_at) : from) : null, until: null, route: `tasks?task=${t.id}` });
  }
  return out;
}

/** A day on the road: from when he sleeps to when he sleeps again, so 00:50 is on tonight's last part. */
function roadDay(i: WatchInput, day: string): WatchDay {
  const rule = i.rolloverMin ?? 0;
  const [from, to] = [addDays(day, -1), day].map((d) => settlesAt(d, rule, i.myDay ?? null));
  // What a date day has after midnight is of its own date.
  const plans = [addDays(day, -1), day, addDays(day, 1)].flatMap((d) => plansOf(i, d)).filter((p) => p.at >= from && p.at < to);
  return { from, to, plans: plans.sort((a, b) => a.at - b.at) };
}

/** Today's open tasks, as Today counts them: nothing from before, and none while they wait. */
function countOf(i: WatchInput, day: string): WatchCount {
  return {
    from: dayStart(day, i.rolloverMin).getTime(),
    open: waitsOn(i, day) ? [] : todayTasks(i.tasks, day).map((t) => t.id),
    meets: waitsOn(i, day) ? [] : plansOfDay(i.meetings ?? [], day, i.rolloverMin).filter((p) => planSpan(p, i.rolloverMin).first === day).map((p) => p.id),
    done: i.tasks.some((t) => !t.deleted_at && t.status === 'done' && !!t.completed_at && dayKey(t.completed_at, i.rolloverMin) === day),
  };
}

export function buildWatchPart(i: WatchInput): WatchPart {
  const tonight = eveningOf(i.now, i.rolloverMin ?? 0, i.myDay ?? null);
  return {
    theme: i.theme,
    days: [roadDay(i, tonight), roadDay(i, addDays(tonight, 1))],
    now: [...(i.pictures?.list ?? [])],
    nowTo: i.pictures?.to ?? 0,
    faces: watchFaces(i.pictures?.list ?? [], i.pictures?.to ?? 0),
    road: { ...ROAD, sleep: SCENES.sleep.from, wake: SCENES.sleep.to },
    counts: [0, 1, 2].map((n) => countOf(i, addDays(i.day, n))),
    say: { todo: '{n} to do', left: '{n} left', done: 'All done', free: 'Free day' },
    words: { done: 'All done', free: 'Free day', night: 'Good night' },
    asks: [...(i.asks ?? [])],
    clock: i.clock ?? null,
    round: i.round ?? 20,
    remote: i.remote ?? null,
  };
}
