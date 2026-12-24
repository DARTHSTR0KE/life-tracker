// Keeping a plan and its calendar event the same: what to write, what to read back. Pure, and only
// ever about events the app itself made (the phone checks that again before each write).
import { addDays, type DayRule } from './day';
import { USUAL_LENGTH, kindOf } from './planKinds';
import { shift } from './myDay';
import { manyDays, planSpan, type TimedPlan } from './planTime';
import { isFromEvent, whenOf } from './calendar';

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
/** For a plan with a start, no end and no usual length (a wedding). */
const SOME_LENGTH = 240;

/** What is written into the calendar. */
export interface EventFields {
  title: string;
  place: string;
  begin: number;
  end: number;
  allDay: boolean;
  weekly: boolean;
}
export interface LinkedPlan extends TimedPlan {
  calendar?: string | null;
  calendar_event?: string | null;
}
/** The app's own event as it is on the phone now. `plan`: written on it when it was made. */
export interface OwnEvent extends Omit<EventFields, 'weekly'> {
  id: string;
  plan: string;
  /** The app's key of the calendar it is in. */
  calendar: string;
}
/** Kept on this phone only: what both sides said when they last agreed. */
export interface Link {
  event: string;
  calendar: string;
  e: EventFields;
  w: EventFields;
}
export type Links = Record<string, Link>;

/** The event for a plan. India time; whole days are midnight UTC, as Android's calendar wants. */
export function fieldsOf(p: TimedPlan, rule?: DayRule): EventFields {
  const base = { title: p.title.trim(), place: p.place?.trim() ?? '', weekly: !!p.repeat_weekly };
  if (!p.time) return { ...base, allDay: true, begin: Date.parse(`${p.start_date}T00:00:00Z`), end: Date.parse(`${addDays(manyDays(p) ? p.end_date! : p.start_date, 1)}T00:00:00Z`) };
  const s = planSpan({ ...p, leave_at: null, left_at: null }, rule);
  const end = p.end_time ? s.to : manyDays(p) ? Date.parse(`${addDays(p.end_date!, 1)}T00:00:00+05:30`) : s.from + (USUAL_LENGTH[kindOf(p)] ?? SOME_LENGTH) * MIN;
  return { ...base, allDay: false, begin: s.from, end };
}

const timeSame = (a: EventFields, b: EventFields) => a.begin === b.begin && a.end === b.end && a.allDay === b.allDay;
const same = (a: EventFields, b: EventFields) => timeSame(a, b) && a.title === b.title && a.place === b.place && a.weekly === b.weekly;

export type PlanPatch = Partial<Pick<TimedPlan, 'title' | 'place' | 'start_date' | 'end_date' | 'time' | 'end_time' | 'leave_at'>>;
/** The plan's times after its event moved from `was` to `is` in the calendar. */
export function timePatch(p: TimedPlan, is: EventFields, was: EventFields | null): PlanPatch {
  const w = whenOf(is.begin, is.end, is.allDay);
  if (is.allDay) return { start_date: w.start_date, end_date: w.end_date, time: null, end_time: null };
  const moved = was && !was.allDay && was.end - was.begin === is.end - is.begin;
  const long = manyDays(p) || is.end - is.begin >= DAY;
  const last = whenOf(is.end - 1, is.end - 1, false).start_date;
  return {
    start_date: w.start_date,
    end_date: long && last > w.start_date ? last : null,
    time: w.time,
    // Only moved: a plan without an end stays without one.
    end_time: moved && !p.end_time ? null : w.end_time,
    ...(p.leave_at && p.time ? { leave_at: shift(p.leave_at, minutes(w.time!) - minutes(p.time)) } : {}),
  };
}
const minutes = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));

export type Step =
  | { do: 'insert'; plan: string; calendar: string; fields: EventFields }
  | { do: 'update'; plan: string; event: string; fields: EventFields; link: Link }
  | { do: 'remove'; plan: string; event: string }
  /** The plan follows the calendar (or first learns about its event). */
  | { do: 'follow'; plan: string; patch: PlanPatch; link: Link }
  /** He deleted the event there: the plan stays, on its own. */
  | { do: 'unlink'; plan: string }
  /** The switch is off and there is no event any more. */
  | { do: 'forget'; plan: string };

/**
 * What to do so that every plan with the switch on has exactly one event. `resolve` gives the
 * calendar a plan goes to, or null when this phone hasn't got it (then nothing happens).
 */
export function reconcile(i: { plans: readonly LinkedPlan[]; own: readonly OwnEvent[]; links: Links; resolve: (key: string) => string | null; now: number; rule?: DayRule }): Step[] {
  const steps: Step[] = [];
  const taken = new Set<string>();
  for (const p of i.plans) {
    const link = i.links[p.id];
    const e = i.own.find((x) => x.plan === p.id && x.id === link?.event) ?? i.own.find((x) => x.plan === p.id);
    if (e) taken.add(e.id);
    // An event it was made from is his own: never touched.
    const wants = !p.deleted_at && !!p.calendar && !isFromEvent(p);
    if (!wants) {
      if (e) steps.push({ do: 'remove', plan: p.id, event: e.id });
      else if (link) steps.push({ do: 'forget', plan: p.id });
      continue;
    }
    const w = fieldsOf(p, i.rule);
    const over = !w.weekly && w.end < i.now - DAY;
    if (!e) {
      if (over) continue;
      if (link) {
        // Gone from a calendar this phone still has: he deleted it there.
        if (i.resolve(link.calendar)) steps.push({ do: 'unlink', plan: p.id });
      } else if (!p.calendar_event) {
        const calendar = i.resolve(p.calendar!);
        if (calendar) steps.push({ do: 'insert', plan: p.id, calendar, fields: w });
      }
      // Else another phone made it.
      continue;
    }
    // He picked another calendar for it.
    const to = i.resolve(p.calendar!);
    if (to && to !== e.calendar && link && link.calendar !== to) {
      steps.push({ do: 'remove', plan: p.id, event: e.id }, { do: 'insert', plan: p.id, calendar: to, fields: w });
      continue;
    }
    const is: EventFields = { title: e.title, place: e.place, begin: e.begin, end: e.end, allDay: e.allDay, weekly: w.weekly };
    const patch: PlanPatch = {};
    if (link) {
      if (!timeSame(is, link.e)) Object.assign(patch, timePatch(p, is, link.e));
      if (is.title !== link.e.title && is.title.trim()) patch.title = is.title.trim();
      if (is.place !== link.e.place) patch.place = is.place.trim() || null;
    }
    const after = fieldsOf({ ...p, ...patch }, i.rule);
    // What he changed there stays as he left it; what changed here is written.
    const next: EventFields = {
      ...('start_date' in patch ? { begin: is.begin, end: is.end, allDay: is.allDay } : link && timeSame(after, link.w) ? { begin: is.begin, end: is.end, allDay: is.allDay } : { begin: after.begin, end: after.end, allDay: after.allDay }),
      title: 'title' in patch || (link && after.title === link.w.title) ? is.title : after.title,
      place: 'place' in patch || (link && after.place === link.w.place) ? is.place : after.place,
      weekly: after.weekly,
    };
    const agreed: Link = { event: e.id, calendar: e.calendar, e: next, w: after };
    const write = !same(next, is) || (!!link && link.w.weekly !== after.weekly);
    if (Object.keys(patch).length) steps.push({ do: 'follow', plan: p.id, patch, link: agreed });
    if (write) steps.push({ do: 'update', plan: p.id, event: e.id, fields: next, link: agreed });
    if (!write && !Object.keys(patch).length && (!link || !same(link.e, next) || !same(link.w, after) || p.calendar_event !== e.id)) steps.push({ do: 'follow', plan: p.id, patch: {}, link: agreed });
  }
  // A second event for one plan (made twice while offline) goes.
  for (const e of i.own) if (!taken.has(e.id) && i.plans.some((p) => p.id === e.plan)) steps.push({ do: 'remove', plan: e.plan, event: e.id });
  return steps;
}
