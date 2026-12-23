// What the watch needs (docs/FEATURE-WATCH-FACE.md): today's and tomorrow's timed plans, and when
// the face changes for a date day or a film. Everything carries its time, so the watch can go on
// by itself for as long as the phone is away. Calendar events don't go on the watch.
import { addDays, dayStart, type DayRule } from './day';
import { occurrences } from './notify';
import { kindOf } from './planKinds';
import { dayOff, manyDays, plansOfDay, planSpan, shortName, type TimedPlan } from './planTime';
import type { RouteTask } from './route';
import { MOVIE_MAX_MIN } from './scene';
import { fillPartner, MOVIE_PAUSE_MIN, sortPlan, type SpecialDayData } from './specialDays';
import { ROAD, SCENES, type WatchKind } from './watchHours';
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
  /** Where a tap goes on the phone. */
  route: string;
}
export interface WatchDay {
  /** When this day starts and ends (ms): nothing of it is shown after that. */
  from: number;
  to: number;
  plans: WatchPlan[];
}
export interface WatchPart {
  theme: ThemeId;
  days: WatchDay[];
  /** Which face, from when on. The first one is now. */
  faces: { from: number; kind: WatchKind }[];
  /** Hours: where the road starts and ends, and when he sleeps. */
  road: { from: number; to: number; angle: number; sweep: number; sleep: number; wake: number };
  words: { done: string; free: string; night: string };
}

/** How far ahead the changes of face are sent. */
export const FACE_DAYS = 30;
const MIN = 60_000;
const atTime = (day: string, hm: string) => Date.parse(`${day}T${hm}:00+05:30`);
/** "HH:MM" on an app day: 00:30 is after its midnight. */
const onDay = (day: string, hm: string, rule?: DayRule) => {
  const t = atTime(day, hm);
  return t < dayStart(day, rule).getTime() ? t + 24 * 60 * MIN : t;
};

export type WatchSpecial = SpecialDayData & { apart?: boolean; plan?: readonly { id: string; time: string | null; title: string }[] | null };
/** A date day or film that was ended by hand, so its planned time doesn't bring it back. */
export interface Ended {
  id: string;
  day: string;
}
export interface WatchInput {
  now: Date;
  day: string;
  rolloverMin?: DayRule;
  theme: ThemeId;
  tasks: readonly (RouteTask & { completed_at?: string | null })[];
  plans: readonly TimedPlan[];
  specialDays: readonly WatchSpecial[];
  ended?: Ended | null;
  partner: string;
}

interface Special {
  d: WatchSpecial;
  day: string;
  kind: Exclude<WatchKind, ''>;
  from: number;
  to: number;
}
/** Date days and films with their times: when he started them, else when they are planned. */
function specials(i: WatchInput): Special[] {
  const last = addDays(i.day, FACE_DAYS);
  return i.specialDays
    .filter((d) => !d.deleted_at && (d.kind === 'date_day' || d.kind === 'movie_night'))
    .flatMap((d) => occurrences(d, i.day, last).map((day) => ({ d, day })))
    .flatMap(({ d, day }): Special[] => {
      if (i.ended?.id === d.id && i.ended.day === day) return [];
      const dayEnd = dayStart(addDays(day, 1), i.rolloverMin).getTime();
      const started = day === i.day && d.started_at ? Date.parse(d.started_at) : null;
      if (d.kind === 'date_day') {
        const first = sortPlan(d.plan ?? []).find((p) => p.time)?.time ?? d.time;
        // Without a time the whole day is theirs, from when the road starts.
        const planned = first ? onDay(day, first, i.rolloverMin) : atTime(day, `${String(ROAD.from).padStart(2, '0')}:00`);
        return [{ d, day, kind: 'date', from: started === null ? planned : Math.min(started, planned), to: dayEnd }];
      }
      const kind = d.apart ? 'apart' : 'movie';
      if (started !== null) return [{ d, day, kind, from: started, to: started + MOVIE_MAX_MIN * MIN }];
      if (!d.time) return [];
      const from = onDay(day, d.time, i.rolloverMin);
      return [{ d, day, kind, from, to: from + MOVIE_PAUSE_MIN * MIN }];
    });
}

/** Which face from when on; a date day goes before a film. */
export function watchFaces(i: WatchInput): WatchPart['faces'] {
  const list = specials(i);
  const now = i.now.getTime();
  const times = [now, ...new Set(list.flatMap((s) => [s.from, s.to]).filter((t) => t > now))].sort((a, b) => a - b);
  const kindAt = (t: number): WatchKind => {
    const on = list.filter((s) => s.from <= t && t < s.to);
    return (on.find((s) => s.kind === 'date') ?? on[0])?.kind ?? '';
  };
  return times.map((from) => ({ from, kind: kindAt(from) })).filter((f, n, all) => n === 0 || f.kind !== all[n - 1].kind);
}

function plansOn(i: WatchInput, day: string): WatchDay {
  const from = dayStart(day, i.rolloverMin).getTime();
  const to = dayStart(addDays(day, 1), i.rolloverMin).getTime();
  const out: WatchPlan[] = [];
  const special = specials(i).filter((s) => s.day === day);
  const dateDay = i.specialDays.find((d) => !d.deleted_at && d.kind === 'date_day' && d.date === day);
  for (const s of special) {
    const stops = s.kind === 'date' ? sortPlan(s.d.plan ?? []).filter((p) => p.time) : [];
    const route = s.kind === 'date' ? `us/days/${s.d.id}/plan` : 'us/days';
    if (stops.length) {
      const at = stops.map((p) => onDay(day, p.time!, i.rolloverMin));
      stops.forEach((p, n) => out.push({ id: `${s.d.id}:${p.id}`, title: fillPartner(p.title, i.partner), at: at[n], doneAt: at[n + 1] ?? s.to, until: at[n + 1] ?? s.to, route }));
    } else if (s.d.time || s.kind !== 'date') out.push({ id: s.d.id, title: s.d.with_name ?? i.partner, at: s.d.time ? onDay(day, s.d.time, i.rolloverMin) : s.from, doneAt: s.to, until: s.to, route });
  }
  for (const p of plansOfDay(i.plans, day, i.rolloverMin)) {
    const s = planSpan(p, i.rolloverMin);
    const trip = kindOf(p) === 'trip';
    const route = `us/plans?open=${p.id}`;
    // A trip is on its way once it has started; its last day has the way home.
    if (s.first === day && p.time) out.push({ id: p.id, title: trip ? shortName(p) : p.title, at: s.from, doneAt: trip || manyDays(p) ? s.from : s.to, until: null, route });
    else if (trip && s.last === day && s.first < day && p.end_time) out.push({ id: p.id, title: 'Home', at: s.to, doneAt: s.to, until: null, route });
  }
  // As on Today: on a date day or away, open tasks wait. What he did stays.
  const waits = !!dateDay || !!dayOff(i.plans, day === i.day ? i.now : from, i.rolloverMin);
  for (const t of i.tasks) {
    if (t.deleted_at || t.plan_day !== day || !t.plan_time) continue;
    const done = t.status === 'done';
    if (!done && (t.status !== 'open' || waits)) continue;
    out.push({ id: t.id, title: t.title, at: onDay(day, t.plan_time, i.rolloverMin), doneAt: done ? (t.completed_at ? Date.parse(t.completed_at) : from) : null, until: null, route: `tasks?task=${t.id}` });
  }
  return { from, to, plans: out.sort((a, b) => a.at - b.at) };
}

export function buildWatchPart(i: WatchInput): WatchPart {
  return {
    theme: i.theme,
    days: [plansOn(i, i.day), plansOn(i, addDays(i.day, 1))],
    faces: watchFaces(i),
    road: { ...ROAD, sleep: SCENES.sleep.from, wake: SCENES.sleep.to },
    words: { done: 'All done', free: 'Free day', night: 'Goodnight' },
  };
}
